<?php
declare(strict_types=1);
use Anicraze\Database\Connection;
use Anicraze\Database\Uuid;
use Anicraze\Catalog\ProductWriteService;
use Anicraze\Inventory\DirectStockEntryService;
use Anicraze\Inventory\TransferService;
require dirname(__DIR__).'/vendor/autoload.php';
if(getenv('DB_NAME')!=='anicraze_phase5b_operational'||!function_exists('pcntl_fork'))throw new RuntimeException('Isolated operational database and pcntl required');
$db=Connection::open();if($db->query('SELECT DATABASE()')->fetchColumn()!==getenv('DB_NAME'))throw new RuntimeException('DB identity');
$owner=['id'=>$db->query("SELECT id FROM users WHERE email='owner@anicraze.in'")->fetchColumn(),'roles'=>['OWNER']];
$warehouse=$db->query("SELECT id FROM warehouses WHERE code='ANICRAZE_CWH'")->fetchColumn();
$shop=$db->query("SELECT id FROM stores WHERE code='ELPRO'")->fetchColumn();
$category=$db->query("SELECT id FROM categories WHERE code='ACTION_FIGURES'")->fetchColumn();
$passed=0;$check=static function(bool $ok,string $name)use(&$passed){if(!$ok)throw new RuntimeException($name);$passed++;};
$race=static function(callable $work):array{
 $children=[];for($i=0;$i<2;$i++){$pid=pcntl_fork();if($pid===-1)throw new RuntimeException('fork');if($pid===0){try{usleep(15000);$work($i,Connection::open());exit(0);}catch(Throwable $e){fwrite(STDERR,'race_worker_error='.get_class($e).($e instanceof \Anicraze\Http\ApiException?' code='.$e->errorCode:'').PHP_EOL);exit(20);}}$children[]=$pid;}
 $codes=[];foreach($children as $pid){pcntl_waitpid($pid,$status);$codes[]=pcntl_wexitstatus($status);}sort($codes);return $codes;
};
$check($race(static function(int $i,PDO $connection)use($owner,$category){(new ProductWriteService($connection))->create($owner,['name'=>'QA Concurrent Product '.$i,'category_id'=>$category,'selling_price'=>99]);})===[0,0],'Concurrent automatic creation');
$db=Connection::open();$created=$db->query("SELECT id,sku,barcode FROM products WHERE name IN ('QA Concurrent Product 0','QA Concurrent Product 1') ORDER BY name")->fetchAll();
$check(count($created)===2 && $created[0]['sku']!==$created[1]['sku'] && $created[0]['barcode']!==$created[1]['barcode'],'Concurrent identities unique');
$product=$created[0]['id'];
$quantity=static function(PDO $connection)use($product,$warehouse):int{$s=$connection->prepare('SELECT available_quantity FROM inventory WHERE product_id=? AND warehouse_id=?');$s->execute([$product,$warehouse]);return (int)$s->fetchColumn();};
$check($race(static function(int $i,PDO $connection)use($owner,$warehouse,$product){(new DirectStockEntryService($connection))->create($owner,['warehouse_id'=>$warehouse,'idempotency_key'=>'concurrent-distinct-'.$i.'-'.$product,'items'=>[['product_id'=>$product,'quantity'=>$i===0?2:3]]]);})===[0,0],'Concurrent distinct entry requests');
$db=Connection::open();$check($quantity($db)===5,'No lost update on concurrent additions');
$key='concurrent-same-'.$product;
$check($race(static function(int $i,PDO $connection)use($owner,$warehouse,$product,$key){(new DirectStockEntryService($connection))->create($owner,['warehouse_id'=>$warehouse,'idempotency_key'=>$key,'items'=>[['product_id'=>$product,'quantity'=>7,'expected_quantity'=>5]]]);})===[0,0],'Concurrent identical submission safely returns twice');
$db=Connection::open();$check($quantity($db)===12,'Identical request adds seven only once');
$s=$db->prepare('SELECT COUNT(*) FROM stock_adjustments WHERE reference_number=?');$s->execute(['SE-'.$key]);$check((int)$s->fetchColumn()===1,'Exactly one batch for same key');
$check($race(static function(int $i,PDO $connection)use($owner,$warehouse,$shop,$product){if($i===0)(new DirectStockEntryService($connection))->create($owner,['warehouse_id'=>$warehouse,'idempotency_key'=>'entry-with-transfer-'.$product,'items'=>[['product_id'=>$product,'quantity'=>5]]]);else(new TransferService($connection))->create($owner,['idempotency_key'=>'transfer-with-entry-'.$product,'source_warehouse_id'=>$warehouse,'target_store_id'=>$shop,'items'=>[['product_id'=>$product,'quantity'=>2]]]);})===[0,0],'Direct entry and transfer share locking safely');
$db=Connection::open();$check($quantity($db)===15,'Warehouse addition and transfer reconcile');
$s=$db->prepare('SELECT available_quantity FROM inventory WHERE product_id=? AND store_id=?');$s->execute([$product,$shop]);$check((int)$s->fetchColumn()===2,'Concurrent transfer destination correct');
echo 'operational_concurrency_integration_passed='.$passed.PHP_EOL;
