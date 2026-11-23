<?php
declare(strict_types=1);
use Anicraze\Database\Connection;
use Anicraze\Database\Uuid;
use Anicraze\Http\ApiException;
use Anicraze\Auth\AuthService;
use Anicraze\Locations\StoreLifecycleService;
use Anicraze\Inventory\EventReturnService;
use Anicraze\Inventory\DirectStockEntryService;
use Anicraze\Inventory\TransferService;
use Anicraze\Inventory\InventoryService;
use Anicraze\Inventory\CorrectionService;
use Anicraze\Inventory\ValuationService;
use Anicraze\Billing\BillingService;
use Anicraze\Reports\OwnerDashboardService;
use Anicraze\Reports\ReportService;
use Anicraze\Documents\PdfService;
require dirname(__DIR__).'/vendor/autoload.php';
if(getenv('DB_NAME')!=='anicraze_phase5b_lifecycle')throw new RuntimeException('Disposable lifecycle DB required');
$db=Connection::open();if($db->query('SELECT DATABASE()')->fetchColumn()!==getenv('DB_NAME'))throw new RuntimeException('DB identity');
$passed=0;$ok=static function(bool $v,string $label)use(&$passed){if(!$v)throw new RuntimeException($label);$passed++;};
$fails=static function(callable $f,int $code,string $label)use($ok){try{$f();}catch(ApiException $e){$ok($e->status===$code,$label.': '.$e->getMessage());return;}throw new RuntimeException('Expected rejection: '.$label);};
$users=[];foreach($db->query('SELECT * FROM users') as $r)$users[$r['email']]=$r;
$shops=[];foreach($db->query('SELECT * FROM stores') as $r)$shops[$r['code']]=$r['id'];
$owner=['id'=>$users['owner@anicraze.in']['id'],'roles'=>['OWNER']];$manager=['id'=>$users['manager@anicraze.in']['id'],'roles'=>['MANAGER']];
$sales=['id'=>$users['shivaji@anicraze.in']['id'],'roles'=>['SALES'],'assigned_store_id'=>$shops['SHIVAJI']];
$wh=$db->query("SELECT id FROM warehouses WHERE code='ANICRAZE_CWH'")->fetchColumn();$products=$db->query('SELECT id,name,sku,barcode,purchase_price,selling_price FROM products ORDER BY id LIMIT 2')->fetchAll();
$identities=$db->query('SELECT * FROM products ORDER BY id')->fetchAll();$first=$products[0];$second=$products[1];
$life=new StoreLifecycleService($db);$events=new EventReturnService($db);$inventory=new InventoryService($db);$billing=new BillingService($db);$transfers=new TransferService($db);$value=new ValuationService($db);$auth=new AuthService($db);
$stockId=static function(string $p,?string $s=null)use($db,$wh):string{$q=$db->prepare('SELECT id FROM inventory WHERE product_id=? AND '.($s?'store_id':'warehouse_id').'=?');$q->execute([$p,$s??$wh]);return $q->fetchColumn();};
$entry=new DirectStockEntryService($db);$entry->create($owner,['warehouse_id'=>$wh,'idempotency_key'=>Uuid::v4(),'items'=>array_map(static fn($p)=>['product_id'=>$p['id'],'quantity'=>40],$products)]);
$transfer=static fn(string $s,array $items)=>$transfers->create($owner,['source_warehouse_id'=>$wh,'target_store_id'=>$s,'idempotency_key'=>Uuid::v4(),'items'=>$items]);
$payload=static function(string $id)use($events,$owner):array{$r=$events->preview($owner,$id);return ['confirm'=>true,'idempotency_key'=>Uuid::v4(),'items'=>array_map(static fn($x)=>['product_id'=>$x['product_id'],'quantity'=>$x['available_quantity'],'expected_available'=>$x['available_quantity']],$r['returnable_products'])];};
foreach([$manager,$sales] as $role){
 foreach(['list'=>fn()=>$life->listing($role),'preview'=>fn()=>$life->preview($role,$shops['SHIVAJI']),'retire'=>fn()=>$life->retire($role,$shops['SHIVAJI'],['confirm'=>true]),'event preview'=>fn()=>$events->preview($role,$shops['EVENT1']),'event return'=>fn()=>$events->create($role,$shops['EVENT1'],[]),'reopen'=>fn()=>$life->reopen($role,$shops['EVENT1'],['confirm'=>true])] as $label=>$f)$fails($f,403,'Owner-only '.$label);
}
$fails(fn()=>$life->retire($owner,$shops['SHIVAJI'],[]),422,'Explicit confirmation required');
$fails(fn()=>$life->retire($owner,$shops['SHIVAJI'],['confirm'=>true]),409,'Active employee blocks removal');
$retire=['confirm'=>true,'employee_actions'=>[['user_id'=>$sales['id'],'action'=>'deactivate']]];
foreach(['available','reserved','damaged','in_transit'] as $field){
 $id=$stockId($first['id'],$shops['SHIVAJI']);$db->prepare('UPDATE inventory SET '.$field.'_quantity=1 WHERE id=?')->execute([$id]);
 $fails(fn()=>$life->retire($owner,$shops['SHIVAJI'],$retire),409,'Blocks '.$field.' stock');
 $ok($db->query("SELECT status FROM users WHERE email='shivaji@anicraze.in'")->fetchColumn()==='ACTIVE','Blocked retirement never changes account');
 $db->prepare('UPDATE inventory SET '.$field.'_quantity=0 WHERE id=?')->execute([$id]);
}
$pendingId=Uuid::v4();$db->prepare('INSERT INTO stock_transfers(id,transfer_number,idempotency_key,source_warehouse_id,target_store_id,status,created_by_id) VALUES (?,?,?,?,?,?,?)')->execute([$pendingId,'LOCAL-PENDING','local-pending-operation',$wh,$shops['SHIVAJI'],'PENDING',$owner['id']]);
$fails(fn()=>$life->retire($owner,$shops['SHIVAJI'],$retire),409,'Pending transfer blocks retirement');$db->prepare("UPDATE stock_transfers SET status='CANCELLED' WHERE id=?")->execute([$pendingId]);
$oldTransfer=$transfer($shops['SHIVAJI'],[['product_id'=>$first['id'],'quantity'=>1]]);
$login=$auth->login('shivaji@anicraze.in',getenv('ANICRAZE_SHIVAJI_PASSWORD'),false);
$invoice=$billing->create($sales,['store_id'=>$shops['SHIVAJI'],'idempotency_key'=>Uuid::v4(),'items'=>[['inventory_id'=>$stockId($first['id'],$shops['SHIVAJI']),'quantity'=>1]],'payments'=>[['method'=>'CASH','amount'=>$first['selling_price']]]]);
$unchangedHistory=$db->query('SELECT * FROM invoices ORDER BY id')->fetchAll();
$result=$life->retire($owner,$shops['SHIVAJI'],$retire);$ok($result['store']['status']==='INACTIVE','SHIVAJI inactive');
$q=$db->prepare('SELECT * FROM users WHERE id=?');$q->execute([$sales['id']]);$afterUser=$q->fetch();
$ok($afterUser['status']==='INACTIVE'&&(int)$afterUser['is_active']===0,'SHIVAJI login disabled');
$ok($afterUser['assigned_store_id']===$shops['SHIVAJI']&&$afterUser['password_hash']===$users['shivaji@anicraze.in']['password_hash'],'Assignment and password hash preserved');
$fails(fn()=>$auth->login('shivaji@anicraze.in',getenv('ANICRAZE_SHIVAJI_PASSWORD'),false),403,'Disabled login rejected');
$fails(fn()=>$auth->authenticate($login['access_token']),401,'Existing token revoked');
$ok(count($inventory->locations($owner,'stores'))===7,'Seven active shops');
$ok(!in_array($shops['SHIVAJI'],array_column($inventory->locations($manager,'stores'),'id'),true),'Retired shop absent for Manager');
$ok($billing->get($owner,$invoice['id'])['id']===$invoice['id'],'Historical retired invoice accessible');
$ok($transfers->get($owner,$oldTransfer['id'])['id']===$oldTransfer['id'],'Historical retired transfer accessible');
$ok($db->query('SELECT * FROM invoices ORDER BY id')->fetchAll()===$unchangedHistory,'Historical invoices untouched');
$fails(fn()=>$billing->products($owner,$shops['SHIVAJI']),409,'Retired POS denied');
$fails(fn()=>$transfer($shops['SHIVAJI'],[['product_id'=>$first['id'],'quantity'=>1]]),422,'Retired inbound allocation denied');
$fails(fn()=>(new CorrectionService($db))->adjust($owner,['reference_number'=>Uuid::v4(),'reason'=>'local check','items'=>[['inventory_id'=>$stockId($first['id'],$shops['SHIVAJI']),'quantity_change'=>1]]]),409,'Retired direct inventory allocation denied');
$audits=(int)$db->query('SELECT COUNT(*) FROM audit_logs')->fetchColumn();$life->retire($owner,$shops['SHIVAJI'],$retire);$ok((int)$db->query('SELECT COUNT(*) FROM audit_logs')->fetchColumn()===$audits,'Retirement retry adds no duplicate audit');
$dashboard=(new OwnerDashboardService($db))->get($owner,[]);$ok(count($dashboard['store_performance'])===7,'Dashboard active cards omit retired shop');
$ok($dashboard['kpis']['orders']===1,'Global financial history retained');
$report=(new ReportService($db))->report($owner,'sales','summary',['preset'=>'TODAY','store_id'=>$shops['SHIVAJI']]);$ok($report['summary']['orders']===1,'Retired historical shop report remains readable');
$fails(fn()=>$events->preview($owner,$shops['ELPRO']),422,'Permanent shop has no event return');
$fails(fn()=>$life->reopen($owner,$shops['SHIVAJI'],['confirm'=>true]),422,'Permanent retired shop cannot reopen');
foreach(['EVENT1','EVENT2'] as $code)$transfer($shops[$code],[['product_id'=>$first['id'],'quantity'=>5],['product_id'=>$second['id'],'quantity'=>3]]);
$globalBefore=$value->get($owner);$review=$events->preview($owner,$shops['EVENT1']);$ok($review['totals']['available']===8&&$review['total_product_types']===2,'Event preview reads actual inventory');
$body=$payload($shops['EVENT1']);$body['items'][0]['quantity']--;
$fails(fn()=>$events->create($owner,$shops['EVENT1'],$body),422,'Count difference requires explanation');$body['discrepancy_note']='Partial physical return; remainder stays at event';
$r=$events->create($owner,$shops['EVENT1'],$body);$ok($r['event']['store']['status']==='ACTIVE'&&$r['event']['totals']['available']===1,'Partial return remains active with remainder');
$ok($r['transfer']['source_store_id']===$shops['EVENT1']&&$r['transfer']['target_warehouse_id']===$wh,'Return has correct transfer direction');
$ok($events->create($owner,$shops['EVENT1'],$body)['transfer']['id']===$r['transfer']['id'],'Duplicate return submits once');
$bad=$body;$bad['discrepancy_note']='Changed body';$fails(fn()=>$events->create($owner,$shops['EVENT1'],$bad),409,'Same key changed body rejected');
$bad=$payload($shops['EVENT1']);$bad['items'][0]['expected_available']++;$fails(fn()=>$events->create($owner,$shops['EVENT1'],$bad),409,'Stale physical review rejected');
foreach([-1,100000,0.5,'1'] as $n){$bad=$payload($shops['EVENT1']);$bad['items'][0]['quantity']=$n;$fails(fn()=>$events->create($owner,$shops['EVENT1'],$bad),422,'Invalid/excess return rejected');}
$r=$events->create($owner,$shops['EVENT1'],$payload($shops['EVENT1']));$ok($r['event']['store']['status']==='CLOSED','Event 1 closes after all stock resolved');
$fails(fn()=>$billing->products($owner,$shops['EVENT1']),409,'Closed-event POS blocked');
$fails(fn()=>$transfer($shops['EVENT1'],[['product_id'=>$first['id'],'quantity'=>1]]),422,'Closed-event inbound transfer blocked');
$closedValue=$value->get($owner);$ok($closedValue['total_units']===$globalBefore['total_units']&&$closedValue['selling_value']===$globalBefore['selling_value'],'Returns conserve global units and selling value');
$pdf=(new PdfService($db))->transfer($owner,$r['transfer']['id']);$text=(new Smalot\PdfParser\Parser())->parseContent($pdf)->getText();$ok(stripos($text,'Event 1')!==false&&str_contains($text,'Central Warehouse'),'Event return transfer PDF names correct locations');
file_put_contents(dirname(__DIR__,2).'/event-return-proof.pdf',$pdf);
$stockBefore=$db->query('SELECT * FROM inventory ORDER BY id')->fetchAll();$transferBefore=(int)$db->query('SELECT COUNT(*) FROM stock_transfers')->fetchColumn();
$triggerInventory=$stockId($second['id']);$db->exec("CREATE TRIGGER lifecycle_rollback BEFORE UPDATE ON inventory FOR EACH ROW BEGIN IF NEW.id='".$triggerInventory."' THEN SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT='Disposable rollback probe'; END IF; END");
$thrown=false;try{$events->create($owner,$shops['EVENT2'],$payload($shops['EVENT2']));}catch(PDOException){$thrown=true;}finally{$db->exec('DROP TRIGGER lifecycle_rollback');}
$ok($thrown&&$db->query('SELECT * FROM inventory ORDER BY id')->fetchAll()===$stockBefore&&(int)$db->query('SELECT COUNT(*) FROM stock_transfers')->fetchColumn()===$transferBefore,'Return failure rolls back all stock and transfer rows');
$flag=$stockId($first['id'],$shops['EVENT2']);$db->prepare('UPDATE inventory SET reserved_quantity=1,damaged_quantity=2,in_transit_quantity=3 WHERE id=?')->execute([$flag]);
$r=$events->create($owner,$shops['EVENT2'],$payload($shops['EVENT2']));$ok($r['event']['totals']===['available'=>0,'reserved'=>1,'damaged'=>2,'in_transit'=>3]&&$r['event']['store']['status']==='ACTIVE','Non-sellable buckets never become sellable or disappear');
$db->prepare('UPDATE inventory SET reserved_quantity=0,damaged_quantity=0,in_transit_quantity=0 WHERE id=?')->execute([$flag]);
$r=$events->create($owner,$shops['EVENT2'],$payload($shops['EVENT2']));$ok($r['event']['store']['status']==='CLOSED','Event 2 can close after non-sellable stock resolved');
foreach(['EVENT1','EVENT2'] as $code){$before=$db->query('SELECT * FROM inventory ORDER BY id')->fetchAll();$life->reopen($owner,$shops[$code],['confirm'=>true]);$ok($db->query('SELECT * FROM inventory ORDER BY id')->fetchAll()===$before,'Reopen '.$code.' moves no stock');$ok($billing->products($owner,$shops[$code])===[],'Reopened '.$code.' empty POS is available');}
$ok($db->query('SELECT * FROM products ORDER BY id')->fetchAll()===$identities,'All product prices names SKUs barcodes and IDs preserved');
$noCosts=$value->get($owner);$ok(!array_key_exists('cost_value',$noCosts),'Cancelled inventory cost-value feature stays absent');
$reassigned=$life->retire($owner,$shops['ELPRO'],['confirm'=>true,'employee_actions'=>[['user_id'=>$users['elpro@anicraze.in']['id'],'action'=>'reassign','target_store_id'=>$shops['WESTEND']]]]);
$q=$db->prepare('SELECT assigned_store_id,password_hash,status FROM users WHERE id=?');$q->execute([$users['elpro@anicraze.in']['id']]);$moved=$q->fetch();$ok($moved['assigned_store_id']===$shops['WESTEND']&&$moved['password_hash']===$users['elpro@anicraze.in']['password_hash']&&$moved['status']==='ACTIVE','Explicit employee reassignment preserves password/account');
// Two simultaneous submissions of the same event return must share one transfer.
if(!function_exists('pcntl_fork'))throw new RuntimeException('Concurrency extension required');
$transfer($shops['EVENT1'],[['product_id'=>$first['id'],'quantity'=>1]]);$raceBody=$payload($shops['EVENT1']);$oldCount=(int)$db->query('SELECT COUNT(*) FROM stock_transfers')->fetchColumn();$children=[];
for($i=0;$i<2;$i++){$pid=pcntl_fork();if($pid===0){try{$c=Connection::open();(new EventReturnService($c))->create($owner,$shops['EVENT1'],$raceBody);exit(0);}catch(Throwable){exit(1);}}$children[]=$pid;}
foreach($children as $pid){pcntl_waitpid($pid,$status);$ok(pcntl_wexitstatus($status)===0,'Concurrent duplicate event return succeeds idempotently');}
$db=Connection::open();$ok((int)$db->query('SELECT COUNT(*) FROM stock_transfers')->fetchColumn()===$oldCount+1,'Concurrent retry creates exactly one transfer');
$ok((int)$db->query('SELECT COUNT(*) FROM inventory WHERE available_quantity<0')->fetchColumn()===0,'No negative inventory after concurrency');
echo 'store_lifecycle_integration_passed='.$passed.PHP_EOL;
