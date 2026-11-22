<?php
declare(strict_types=1);

namespace Anicraze\Inventory;

use Anicraze\Http\ApiException;
use PDO;

/** Current available stock at current master prices; never changes ledger/COGS snapshots. */
final class ValuationService
{
    public function __construct(private readonly PDO $database) {}

    public function get(array $actor, array $query = []): array
    {
        if (!array_intersect(['OWNER', 'MANAGER'], $actor['roles'] ?? [])) {
            throw new ApiException(403, 'AUTH_FORBIDDEN', 'Inventory valuation is restricted');
        }
        $where = ['1=1']; $params = [];
        foreach (['store_id', 'warehouse_id'] as $field) {
            if (isset($query[$field]) && $query[$field] !== '') {
                if (!is_string($query[$field]) || preg_match('/^[0-9a-fA-F-]{36}$/D', $query[$field]) !== 1) {
                    throw new ApiException(422, 'validation_error', 'Invalid valuation location');
                }
                $where[] = 'i.' . $field . '=?'; $params[] = $query[$field];
            }
        }
        if (count($params) > 1) throw new ApiException(422, 'validation_error', 'Select one location');
        $from = ' FROM inventory i JOIN products p ON p.id=i.product_id WHERE ' . implode(' AND ', $where);
        $s = $this->database->prepare('SELECT COALESCE(SUM(i.available_quantity),0) AS total_units,'
            . 'COALESCE(SUM(i.available_quantity*p.purchase_price),0) AS cost_value,'
            . 'COALESCE(SUM(i.available_quantity*p.selling_price),0) AS selling_value' . $from);
        $s->execute($params); $total = $s->fetch();
        $locations = [];
        foreach (['store' => 'stores', 'warehouse' => 'warehouses'] as $kind => $table) {
            $s = $this->database->prepare('SELECT l.id,l.name,l.code,COALESCE(SUM(i.available_quantity),0) AS total_units,'
                . 'COALESCE(SUM(i.available_quantity*p.purchase_price),0) AS cost_value,'
                . 'COALESCE(SUM(i.available_quantity*p.selling_price),0) AS selling_value '
                . "FROM {$table} l LEFT JOIN inventory i ON i.{$kind}_id=l.id LEFT JOIN products p ON p.id=i.product_id "
                . 'WHERE ' . implode(' AND ', $where) . ' GROUP BY l.id,l.name,l.code ORDER BY l.name');
            $s->execute($params);
            foreach ($s->fetchAll() as $row) $locations[] = ['id' => $row['id'], 'kind' => $kind,
                'name' => $row['name'], 'code' => $row['code'], 'total_units' => (int)$row['total_units'],
                'cost_value' => (string)$row['cost_value'], 'selling_value' => (string)$row['selling_value']];
        }
        return ['total_units' => (int)$total['total_units'], 'cost_value' => (string)$total['cost_value'],
            'selling_value' => (string)$total['selling_value'], 'locations' => $locations,
            'basis' => 'Available units × current Product Master purchase/selling price. Zero purchase price contributes zero cost.'];
    }
}
