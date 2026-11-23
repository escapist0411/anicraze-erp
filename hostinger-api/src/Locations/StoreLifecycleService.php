<?php
declare(strict_types=1);
namespace Anicraze\Locations;

use Anicraze\Database\Connection;
use Anicraze\Database\Uuid;
use Anicraze\Http\ApiException;
use PDO;

final class StoreLifecycleService
{
    public function __construct(private readonly PDO $db) {}

    public static function owner(array $actor): void
    {
        if (!in_array('OWNER', $actor['roles'] ?? [], true)) {
            throw new ApiException(403, 'AUTH_FORBIDDEN', 'Store Management requires Owner access');
        }
    }

    public function listing(array $actor): array
    {
        self::owner($actor);
        return $this->db->query('SELECT s.id,s.name,s.code,s.location_type,s.status,'
            . 'COALESCE(SUM(i.available_quantity),0) AS available_quantity,COALESCE(SUM(i.available_quantity*p.selling_price),0) AS selling_value,'
            . 'COALESCE(SUM(i.reserved_quantity),0) AS reserved_quantity,'
            . 'COALESCE(SUM(i.damaged_quantity),0) AS damaged_quantity,'
            . 'COALESCE(SUM(i.in_transit_quantity),0) AS in_transit_quantity '
            . 'FROM stores s LEFT JOIN inventory i ON i.store_id=s.id LEFT JOIN products p ON p.id=i.product_id GROUP BY s.id,s.name,s.code,s.location_type,s.status ORDER BY s.name')->fetchAll();
    }

    public function preview(array $actor, string $id): array
    {
        self::owner($actor);
        $s = $this->db->prepare('SELECT id,name,code,status,location_type FROM stores WHERE id=?');
        $s->execute([$id]); $store = $s->fetch();
        if (!$store) throw new ApiException(404, 'STORE_NOT_FOUND', 'Store not found');
        $s = $this->db->prepare('SELECT p.id AS product_id,p.name AS product_name,p.sku,p.barcode,i.available_quantity,i.reserved_quantity,i.damaged_quantity,i.in_transit_quantity '
            . 'FROM inventory i JOIN products p ON p.id=i.product_id WHERE i.store_id=? ORDER BY p.name,p.id');
        $s->execute([$id]); $rows = $s->fetchAll();
        $totals = ['available'=>0,'reserved'=>0,'damaged'=>0,'in_transit'=>0];
        foreach ($rows as &$row) foreach (array_keys($totals) as $key) {
            $row[$key.'_quantity'] = (int)$row[$key.'_quantity']; $totals[$key] += $row[$key.'_quantity'];
        }
        unset($row);
        $s = $this->db->prepare("SELECT id,full_name,email,status,is_active,assigned_store_id FROM users WHERE assigned_store_id=? AND status='ACTIVE' AND is_active=1 ORDER BY id");
        $s->execute([$id]); $users = $s->fetchAll();
        $pending = $this->pending($id);
        $blockers = [];
        foreach ($totals as $key=>$quantity) if ($quantity !== 0) $blockers[] = ucfirst(str_replace('_',' ',$key)).' stock remains: '.$quantity;
        foreach ($pending as $key=>$quantity) if ($quantity > 0) $blockers[] = $quantity.' unfinished '.str_replace('_',' ',$key);
        return ['store'=>$store,'totals'=>$totals,'inventory'=>$rows,'active_employees'=>$users,'pending_operations'=>$pending,
            'blockers'=>$blockers,'is_event'=>in_array($store['code'],['EVENT1','EVENT2'],true)];
    }

    public function pending(string $id): array
    {
        $queries = [
            'transfers'=>["SELECT COUNT(*) FROM stock_transfers WHERE (target_store_id=? OR source_store_id=?) AND status NOT IN ('COMPLETED','CANCELLED')",[$id,$id]],
            'invoices'=>["SELECT COUNT(*) FROM invoices WHERE store_id=? AND invoice_status IN ('DRAFT','PENDING','PROCESSING')",[$id]],
            'returns'=>["SELECT COUNT(*) FROM sales_returns WHERE store_id=? AND status IN ('DRAFT','PENDING','PROCESSING','APPROVED')",[$id]],
        ];
        $result=[];
        foreach ($queries as $key=>[$sql,$params]) {$s=$this->db->prepare($sql);$s->execute($params);$result[$key]=(int)$s->fetchColumn();}
        return $result;
    }

    public function retire(array $actor, string $id, array $body): array
    {
        self::owner($actor);
        if (($body['confirm'] ?? false) !== true || !is_array($body['employee_actions'] ?? [])) {
            throw new ApiException(422,'CONFIRMATION_REQUIRED','Confirm retirement and each employee action explicitly');
        }
        return Connection::transaction($this->db, function() use($actor,$id,$body): array {
            $q=$this->db->prepare('SELECT id FROM stores WHERE id=? FOR UPDATE');$q->execute([$id]);
            if (!$q->fetchColumn()) throw new ApiException(404,'STORE_NOT_FOUND','Store not found');
            $review=$this->preview($actor,$id);
            if ($review['store']['status']==='INACTIVE') return $review;
            if ($review['blockers']) throw new ApiException(409,'STORE_RETIREMENT_BLOCKED',implode('. ',$review['blockers']));
            $actions=[];
            foreach (($body['employee_actions'] ?? []) as $action) {
                if (!is_array($action) || !is_string($action['user_id'] ?? null) || isset($actions[$action['user_id']])
                    || !in_array($action['action'] ?? '',['deactivate','reassign'],true)) throw new ApiException(422,'validation_error','Invalid employee decision');
                $actions[$action['user_id']]=$action;
            }
            $expected=array_column($review['active_employees'],'id');
            $actual=array_keys($actions);sort($expected);sort($actual);
            if ($actual!==$expected) throw new ApiException(409,'ACTIVE_EMPLOYEES','Explicitly deactivate or reassign every active assigned employee');
            foreach ($review['active_employees'] as $user) {
                $action=$actions[$user['id']];
                $q=$this->db->prepare('SELECT assigned_store_id,status,is_active FROM users WHERE id=? FOR UPDATE');$q->execute([$user['id']]);$locked=$q->fetch();
                if (!$locked || $locked['assigned_store_id']!==$id || $locked['status']!=='ACTIVE' || !(int)$locked['is_active']) throw new ApiException(409,'EMPLOYEE_CHANGED','Employee assignment changed; review again');
                if ($action['action']==='deactivate') {
                    $this->db->prepare("UPDATE users SET status='INACTIVE',is_active=0,token_version=token_version+1,updated_at=UTC_TIMESTAMP(6) WHERE id=?")->execute([$user['id']]);
                } else {
                    $target=$action['target_store_id'] ?? null;
                    if (!is_string($target) || $target===$id) throw new ApiException(422,'validation_error','Choose another active destination shop');
                    StoreAvailability::requireActive($this->db,$target,true);
                    $this->db->prepare('UPDATE users SET assigned_store_id=?,token_version=token_version+1,updated_at=UTC_TIMESTAMP(6) WHERE id=?')->execute([$target,$user['id']]);
                }
                $this->db->prepare('UPDATE refresh_sessions SET revoked_at=COALESCE(revoked_at,UTC_TIMESTAMP(6)) WHERE user_id=?')->execute([$user['id']]);
                $this->audit($actor,'STORE_EMPLOYEE_'.strtoupper($action['action']),'user',$user['id'],
                    ['store_id'=>$id,'previous_assignment'=>$id,'target_store_id'=>$action['target_store_id'] ?? $id]);
            }
            $this->db->prepare("UPDATE stores SET status='INACTIVE' WHERE id=?")->execute([$id]);
            $this->audit($actor,'STORE_RETIRED','store',$id,['old_status'=>$review['store']['status'],'new_status'=>'INACTIVE','stock'=>$review['totals']]);
            return $this->preview($actor,$id);
        });
    }

    public function reopen(array $actor, string $id, array $body): array
    {
        self::owner($actor);
        if (($body['confirm'] ?? false)!==true) throw new ApiException(422,'CONFIRMATION_REQUIRED','Confirm reopening explicitly');
        return Connection::transaction($this->db,function()use($actor,$id):array{
            $q=$this->db->prepare('SELECT * FROM stores WHERE id=? FOR UPDATE');$q->execute([$id]);$s=$q->fetch();
            if (!$s || !in_array($s['code'],['EVENT1','EVENT2'],true)) throw new ApiException(422,'NOT_EVENT','Only Event 1 and Event 2 can be reopened');
            if ($s['status']==='ACTIVE') return $this->preview($actor,$id);
            if ($s['status']!=='CLOSED') throw new ApiException(409,'EVENT_RETIRED','A permanently retired event cannot be reopened');
            $this->db->prepare("UPDATE stores SET status='ACTIVE' WHERE id=?")->execute([$id]);
            $this->audit($actor,'EVENT_REOPENED','store',$id,['old_status'=>'CLOSED','new_status'=>'ACTIVE','stock_transferred'=>false]);
            return $this->preview($actor,$id);
        });
    }

    public function audit(array $actor,string $action,string $entity,string $id,array $context):void
    {
        $this->db->prepare('INSERT INTO audit_logs (id,actor_user_id,action,entity_type,entity_id,context_json) VALUES (?,?,?,?,?,?)')
            ->execute([Uuid::v4(),$actor['id'],$action,$entity,$id,json_encode($context,JSON_THROW_ON_ERROR)]);
    }
}
