<?php
declare(strict_types=1);

namespace Anicraze\Inventory;

use Anicraze\Database\Connection;
use Anicraze\Http\ApiException;
use PDO;
use PDOException;

/** Barcode-free receipt of warehouse stock, using the existing adjustment batch and ledger. */
final class DirectStockEntryService
{
    public function __construct(private readonly PDO $database) {}

    public function preview(array $actor, array $body): array
    {
        $this->operator($actor);
        [$warehouse, $items, $notes, $key] = $this->validate($body);
        return $this->review($warehouse, $items, false) + ['notes' => $notes, 'idempotency_key' => $key];
    }

    public function create(array $actor, array $body): array
    {
        $this->operator($actor);
        [$warehouse, $items, $notes, $key] = $this->validate($body);
        for ($attempt = 0; $attempt < 3; $attempt++) {
            try {
                return Connection::transaction($this->database, function () use ($actor, $warehouse, $items, $notes, $key): array {
                    $review = $this->review($warehouse, $items, true);
                    $reference = 'SE-' . $key;
                    $prior = $this->database->prepare('SELECT id FROM stock_adjustments WHERE reference_number=? FOR UPDATE');
                    $prior->execute([$reference]); $existing = $prior->fetchColumn();
                    if (!$existing) {
                        foreach ($review['items'] as $row) {
                            $expected = $items[$row['product_id']]['expected_quantity'];
                            if ($expected !== null && $expected !== $row['current_quantity']) {
                                throw new ApiException(409, 'STOCK_REVIEW_CHANGED', 'Stock changed since review. Review the batch again before confirming.');
                            }
                        }
                    }
                    $inventoryIds = array_column($review['items'], 'inventory_id');
                    $costs = $this->database->prepare('SELECT i.id,p.purchase_price FROM inventory i JOIN products p ON p.id=i.product_id WHERE i.id IN (' . implode(',', array_fill(0, count($inventoryIds), '?')) . ') ORDER BY i.id FOR UPDATE');
                    $costs->execute($inventoryIds);
                    $incomingCosts = array_column($costs->fetchAll(), 'purchase_price', 'id');
                    $batch = (new CorrectionService($this->database))->adjust($actor, [
                        'reference_number' => $reference, 'reason' => 'DIRECT_STOCK_ENTRY' . ($notes === '' ? '' : ': ' . $notes),
                        'items' => array_map(static fn(array $row): array => ['inventory_id' => $row['inventory_id'],
                            'quantity_change' => $row['added_quantity'], 'remarks' => 'Direct Stock Entry; no barcode scan required.'], $review['items']),
                    ], $incomingCosts);
                    return $this->get($actor, $batch['id']);
                });
            } catch (PDOException $error) {
                if (in_array((int)($error->errorInfo[1] ?? 0), [1205, 1213], true) && $attempt < 2) {
                    usleep(20000 * ($attempt + 1)); continue;
                }
                throw $error;
            }
        }
        throw new \RuntimeException('Stock entry retry limit exceeded');
    }

    public function list(array $actor): array
    {
        $this->operator($actor);
        $ids = $this->database->query("SELECT id FROM stock_adjustments WHERE reference_number LIKE 'SE-%' AND reason LIKE 'DIRECT_STOCK_ENTRY%' ORDER BY created_at DESC,id DESC LIMIT 100")->fetchAll(PDO::FETCH_COLUMN);
        return array_map(fn(string $id): array => $this->get($actor, $id), $ids);
    }

    public function get(array $actor, string $id): array
    {
        $this->operator($actor);
        $s = $this->database->prepare("SELECT a.*,u.full_name AS actor_name FROM stock_adjustments a JOIN users u ON u.id=a.created_by_id WHERE a.id=? AND a.reference_number LIKE 'SE-%' AND a.reason LIKE 'DIRECT_STOCK_ENTRY%'" . ($this->database->inTransaction() ? ' FOR UPDATE' : ''));
        $s->execute([$id]); $batch = $s->fetch();
        if (!$batch) throw new ApiException(404, 'STOCK_ENTRY_NOT_FOUND', 'Stock entry not found');
        $s = $this->database->prepare('SELECT x.inventory_id,i.product_id,p.name AS product_name,p.sku,p.barcode,'
            . 'i.warehouse_id,w.name AS warehouse_name,x.quantity_before,x.quantity_change,x.quantity_after '
            . 'FROM stock_adjustment_items x JOIN inventory i ON i.id=x.inventory_id JOIN products p ON p.id=i.product_id '
            . 'JOIN warehouses w ON w.id=i.warehouse_id WHERE x.adjustment_id=? ORDER BY p.name,p.id' . ($this->database->inTransaction() ? ' FOR UPDATE' : ''));
        $s->execute([$id]); $rows = $s->fetchAll();
        return ['id' => $id, 'reference_number' => $batch['reference_number'], 'status' => $batch['status'],
            'warehouse_id' => $rows[0]['warehouse_id'] ?? null, 'warehouse_name' => $rows[0]['warehouse_name'] ?? '',
            'created_by_id' => $batch['created_by_id'], 'actor_name' => $batch['actor_name'],
            'created_at' => str_replace(' ', 'T', $batch['created_at']) . 'Z',
            'notes' => $batch['reason'], 'total_products' => count($rows),
            'total_units' => array_sum(array_column($rows, 'quantity_change')),
            'items' => array_map(static fn(array $r): array => ['inventory_id' => $r['inventory_id'],
                'product_id' => $r['product_id'], 'product_name' => $r['product_name'], 'sku' => $r['sku'], 'barcode' => $r['barcode'],
                'current_quantity' => (int)$r['quantity_before'], 'added_quantity' => (int)$r['quantity_change'],
                'final_quantity' => (int)$r['quantity_after']], $rows)];
    }

    private function validate(array $body): array
    {
        $warehouse = $body['warehouse_id'] ?? null; $key = $body['idempotency_key'] ?? null;
        $lines = $body['items'] ?? null; $notes = $body['notes'] ?? '';
        if (!is_string($warehouse) || preg_match('/^[0-9a-fA-F-]{36}$/D', $warehouse) !== 1
            || !is_string($key) || preg_match('/^[A-Za-z0-9_-]{8,64}$/D', $key) !== 1
            || !is_string($notes) || mb_strlen($notes) > 220 || !is_array($lines) || count($lines) < 1 || count($lines) > 500) {
            throw new ApiException(422, 'validation_error', 'Provide a warehouse, request ID and 1–500 product rows.');
        }
        $items = [];
        foreach ($lines as $line) {
            $id = $line['product_id'] ?? null; $quantity = $line['quantity'] ?? null; $expected = $line['expected_quantity'] ?? null;
            if (!is_string($id) || preg_match('/^[0-9a-fA-F-]{36}$/D', $id) !== 1
                || !is_int($quantity) || $quantity < 1 || $quantity > 1000000 || isset($items[$id])
                || ($expected !== null && (!is_int($expected) || $expected < 0))) {
                throw new ApiException(422, 'validation_error', 'Use unique products and positive whole-number quantities (maximum 1,000,000 per row).');
            }
            $items[$id] = ['quantity' => $quantity, 'expected_quantity' => $expected];
        }
        ksort($items);
        return [$warehouse, $items, trim($notes), $key];
    }

    private function review(string $warehouse, array $items, bool $lock): array
    {
        $s = $this->database->prepare("SELECT name FROM warehouses WHERE id=? AND code='ANICRAZE_CWH' AND status='ACTIVE'");
        $s->execute([$warehouse]); $name = $s->fetchColumn();
        if (!$name) throw new ApiException(422, 'WAREHOUSE_NOT_FOUND', 'Central Warehouse is unavailable.');
        $ids = array_keys($items);
        $s = $this->database->prepare('SELECT i.id AS inventory_id,i.product_id,i.available_quantity,p.name AS product_name,p.sku,p.barcode '
            . 'FROM inventory i JOIN products p ON p.id=i.product_id WHERE i.warehouse_id=? AND i.store_id IS NULL '
            . "AND p.status='ACTIVE' AND p.deleted_at IS NULL AND i.product_id IN (" . implode(',', array_fill(0, count($ids), '?'))
            . ') ORDER BY i.id' . ($lock ? ' FOR UPDATE' : ''));
        $s->execute([$warehouse, ...$ids]); $rows = $s->fetchAll();
        if (count($rows) !== count($ids)) throw new ApiException(422, 'PRODUCT_UNAVAILABLE', 'An active product or its warehouse inventory row is unavailable.');
        return ['warehouse_id' => $warehouse, 'warehouse_name' => $name, 'total_products' => count($rows),
            'total_units' => array_sum(array_column($items, 'quantity')),
            'items' => array_map(static fn(array $r): array => ['inventory_id' => $r['inventory_id'],
                'product_id' => $r['product_id'], 'product_name' => $r['product_name'], 'sku' => $r['sku'], 'barcode' => $r['barcode'],
                'current_quantity' => (int)$r['available_quantity'], 'added_quantity' => $items[$r['product_id']]['quantity'],
                'final_quantity' => (int)$r['available_quantity'] + $items[$r['product_id']]['quantity']], $rows)];
    }

    private function operator(array $actor): void
    {
        if (!array_intersect(['OWNER', 'MANAGER'], $actor['roles'] ?? [])) {
            throw new ApiException(403, 'AUTH_FORBIDDEN', 'Direct Stock Entry is restricted to warehouse operators.');
        }
    }
}
