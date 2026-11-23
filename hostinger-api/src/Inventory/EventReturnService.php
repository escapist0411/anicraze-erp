<?php
declare(strict_types=1);
namespace Anicraze\Inventory;

use Anicraze\Database\Connection;
use Anicraze\Database\Uuid;
use Anicraze\Http\ApiException;
use Anicraze\Locations\StoreAvailability;
use Anicraze\Locations\StoreLifecycleService;
use Anicraze\Notifications\NotificationService;
use PDO;
use PDOException;

final class EventReturnService
{
    public function __construct(private readonly PDO $db) {}

    public function preview(array $actor,string $id):array
    {
        StoreLifecycleService::owner($actor);
        $review=(new StoreLifecycleService($this->db))->preview($actor,$id);
        if (!$review['is_event']) throw new ApiException(422,'NOT_EVENT','Stock return is available only for Event 1 and Event 2');
        $review['returnable_products']=array_values(array_filter($review['inventory'],static fn($r)=>$r['available_quantity']>0));
        $review['total_product_types']=count($review['returnable_products']);
        return $review;
    }

    public function create(array $actor,string $id,array $body):array
    {
        StoreLifecycleService::owner($actor);
        $key=$body['idempotency_key'] ?? null;$lines=$body['items'] ?? null;$note=$body['discrepancy_note'] ?? '';
        if (($body['confirm'] ?? false)!==true || !is_string($key) || strlen($key)<8 || strlen($key)>160
            || !is_array($lines) || count($lines)>5000 || !is_string($note) || mb_strlen($note)>2000) {
            throw new ApiException(422,'validation_error','Confirm the event return with a valid reference and counted quantities');
        }
        $items=[];
        foreach($lines as $line){
            $p=$line['product_id'] ?? null;$n=$line['quantity'] ?? null;$expected=$line['expected_available'] ?? null;
            if (!is_string($p) || !is_int($n) || !is_int($expected) || $n<0 || $expected<1 || $n>$expected || isset($items[$p])) {
                throw new ApiException(422,'validation_error','Return quantities must be whole numbers between zero and recorded available stock');
            }
            $items[$p]=['quantity'=>$n,'expected_available'=>$expected];
        }
        ksort($items);$note=trim($note);
        $hash=hash('sha256',json_encode([$actor['id'],$id,$items,$note],JSON_THROW_ON_ERROR));
        for($attempt=0;$attempt<3;$attempt++)try{
            return Connection::transaction($this->db,function()use($actor,$id,$key,$items,$note,$hash):array{
                $q=$this->db->prepare('SELECT * FROM stock_transfers WHERE idempotency_key=? FOR UPDATE');$q->execute([$key]);$prior=$q->fetch();
                if($prior){
                    if($prior['source_store_id']!==$id || !is_string($prior['request_hash']) || !hash_equals($prior['request_hash'],$hash)) throw new ApiException(409,'IDEMPOTENCY_CONFLICT','This reference was used for another transfer');
                    return $this->result($actor,$prior['id'],$id);
                }
                $store=StoreAvailability::requireActive($this->db,$id,true);
                if(!in_array($store['code'],['EVENT1','EVENT2'],true))throw new ApiException(422,'NOT_EVENT','Only Event 1 and Event 2 can return event stock');
                $q=$this->db->query("SELECT id,name FROM warehouses WHERE code='ANICRAZE_CWH' AND status='ACTIVE' FOR UPDATE");$warehouse=$q->fetch();
                if(!$warehouse)throw new ApiException(409,'WAREHOUSE_UNAVAILABLE','Central Warehouse is unavailable');
                $lifecycle=new StoreLifecycleService($this->db);
                foreach($lifecycle->pending($id) as $n)if($n>0)throw new ApiException(409,'UNFINISHED_OPERATIONS','Finish pending event operations before returning stock');
                $q=$this->db->prepare('SELECT i.*,p.selling_price FROM inventory i JOIN products p ON p.id=i.product_id WHERE i.store_id=? ORDER BY i.product_id FOR UPDATE');$q->execute([$id]);$source=$q->fetchAll();
                $current=[];foreach($source as $r)if((int)$r['available_quantity']>0)$current[$r['product_id']]=(int)$r['available_quantity'];
                ksort($current);
                if(array_keys($items)!==array_keys($current))throw new ApiException(409,'STALE_REVIEW','Event stock changed. Reload the inventory and review again.');
                $partial=false;
                foreach($items as $p=>$line){
                    if($current[$p]!==$line['expected_available'])throw new ApiException(409,'STALE_REVIEW','Event stock changed. Reload the inventory and review again.');
                    if($line['quantity']<$current[$p])$partial=true;
                }
                if($partial && mb_strlen($note)<3)throw new ApiException(422,'DISCREPANCY_NOTE_REQUIRED','Explain the counted difference. Unreturned stock will remain at the event; no adjustment will be made.');
                $transfer=Uuid::v4();$ref='EVR-'.gmdate('Ymd').'-'.strtoupper(substr(str_replace('-','',$transfer),0,8));
                $this->db->prepare('INSERT INTO stock_transfers (id,transfer_number,idempotency_key,source_store_id,target_warehouse_id,status,remarks,created_by_id,request_hash) VALUES (?,?,?,?,?,?,?,?,?)')
                    ->execute([$transfer,$ref,$key,$id,$warehouse['id'],'COMPLETED',$note===''?'Event stock return to Central Warehouse':$note,$actor['id'],$hash]);
                $find=$this->db->prepare('SELECT * FROM inventory WHERE product_id=? AND warehouse_id=? FOR UPDATE');
                $movement=$this->db->prepare('INSERT INTO inventory_movements (id,inventory_id,product_id,movement_type,quantity_delta,quantity_before,quantity_after,unit_cost,reference_type,reference_id,idempotency_key,created_by_id) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)');
                $units=0;
                foreach($source as $r){
                    $product=$r['product_id'];$quantity=$items[$product]['quantity'] ?? 0;if($quantity===0)continue;
                    $find->execute([$product,$warehouse['id']]);$target=$find->fetch();
                    if(!$target)throw new ApiException(409,'WAREHOUSE_INVENTORY_MISSING','Central Warehouse inventory row is missing; nothing was transferred');
                    $before=(int)$r['available_quantity'];$targetBefore=(int)$target['available_quantity'];
                    $average=intdiv(self::cents($target['average_cost'])*$targetBefore+self::cents($r['average_cost'])*$quantity+intdiv($targetBefore+$quantity,2),$targetBefore+$quantity);
                    $this->db->prepare('UPDATE inventory SET available_quantity=?,updated_at=UTC_TIMESTAMP(6) WHERE id=?')->execute([$before-$quantity,$r['id']]);
                    $this->db->prepare('UPDATE inventory SET available_quantity=?,average_cost=?,updated_at=UTC_TIMESTAMP(6) WHERE id=?')->execute([$targetBefore+$quantity,self::money($average),$target['id']]);
                    $this->db->prepare('INSERT INTO stock_transfer_items (id,transfer_id,product_id,quantity,unit_cost,retail_unit_price_snapshot) VALUES (?,?,?,?,?,?)')->execute([Uuid::v4(),$transfer,$product,$quantity,$r['average_cost'],$r['selling_price']]);
                    $movement->execute([Uuid::v4(),$r['id'],$product,'TRANSFER_OUT',-$quantity,$before,$before-$quantity,$r['average_cost'],'STOCK_TRANSFER',$transfer,'event-return:'.$transfer.':out:'.$product,$actor['id']]);
                    $movement->execute([Uuid::v4(),$target['id'],$product,'TRANSFER_IN',$quantity,$targetBefore,$targetBefore+$quantity,$r['average_cost'],'STOCK_TRANSFER',$transfer,'event-return:'.$transfer.':in:'.$product,$actor['id']]);
                    $units+=$quantity;
                }
                $q=$this->db->prepare('SELECT COALESCE(SUM(available_quantity+reserved_quantity+damaged_quantity+in_transit_quantity),0) FROM inventory WHERE store_id=?');$q->execute([$id]);$remaining=(int)$q->fetchColumn();
                if($remaining===0){$this->db->prepare("UPDATE stores SET status='CLOSED' WHERE id=?")->execute([$id]);}
                $lifecycle->audit($actor,'EVENT_STOCK_RETURNED','stock_transfer',$transfer,['store_id'=>$id,'warehouse_id'=>$warehouse['id'],'reference'=>$ref,'units'=>$units,'remaining_units'=>$remaining,'event_status'=>$remaining===0?'CLOSED':'ACTIVE','counted_items'=>$items,'discrepancy_note'=>$note]);
                (new NotificationService($this->db))->emitToOperators('event-return:'.$transfer,'TRANSFER','INFO','Event stock returned',$store['name'].': '.$units.' units returned to Central Warehouse. '.$ref,'STOCK_TRANSFER',$transfer,'stores');
                return $this->result($actor,$transfer,$id);
            });
        }catch(PDOException $e){
            if(in_array($e->errorInfo[0] ?? '',['40001','23000'],true)&&$attempt<2){usleep(random_int(10000,40000));continue;}
            throw $e;
        }
        throw new \RuntimeException('Event return retry limit');
    }

    private function result(array $actor,string $transfer,string $store):array
    {
        return ['transfer'=>(new TransferService($this->db))->get($actor,$transfer),'event'=>$this->preview($actor,$store)];
    }
    private static function cents(string $v):int {[$w,$f]=array_pad(explode('.',$v,2),2,'');return (int)$w*100+(int)str_pad($f,2,'0');}
    private static function money(int $v):string{return intdiv($v,100).'.'.str_pad((string)($v%100),2,'0',STR_PAD_LEFT);}
}
