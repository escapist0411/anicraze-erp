import {useState} from 'react';
import {useMutation,useQuery,useQueryClient} from '@tanstack/react-query';
import {X,ArrowLeft} from 'lucide-react';
import {api,getData} from '@/services/api';
import {formatCurrency} from '@/lib/format';
import {getApiErrorMessage} from '@/lib/api-error';
import {useAuth} from '@/hooks/useAuth';

type Store={id:string;name:string;code:string;location_type:string;status:string;available_quantity:number|string;selling_value:string};
type Employee={id:string;full_name:string;email:string};
type Stock={product_id:string;product_name:string;sku:string;barcode:string;available_quantity:number};
type Review={store:Store;totals:{available:number;reserved:number;damaged:number;in_transit:number};active_employees:Employee[];blockers:string[];is_event:boolean;returnable_products?:Stock[];pending_operations:Record<string,number>};
type Decision={action:string;target_store_id?:string};
const control='min-h-11 rounded-lg border bg-background px-3 text-sm';

export function StoreManagement(){
 const {user}=useAuth();const owner=user?.role==='owner';const client=useQueryClient();
 const stores=useQuery({queryKey:['store-management'],queryFn:()=>getData<Store[]>('/store-management'),enabled:owner});
 const [selected,setSelected]=useState<{store:Store;action:'retire'|'return'|'reopen';key:string}|null>(null);
 const [quantities,setQuantities]=useState<Record<string,number>>({});const [decisions,setDecisions]=useState<Record<string,Decision>>({});
 const [note,setNote]=useState('');const [confirmed,setConfirmed]=useState(false);const [step,setStep]=useState(1);const [message,setMessage]=useState('');
 const [loaded,setLoaded]=useState<Review|null>(null);const [loadError,setLoadError]=useState('');const [loading,setLoading]=useState(false);
 const refresh=async()=>{await Promise.all(['stores','store-management','inventory','dashboard','stock-transfers','reports','report','shop-products','employees','notifications','billing','pos'].map(key=>client.invalidateQueries({queryKey:[key]})));};
 const open=async(store:Store,action:'retire'|'return'|'reopen')=>{
  setSelected({store,action,key:crypto.randomUUID()});setStep(1);setConfirmed(false);setNote('');setDecisions({});setLoaded(null);setLoadError('');setLoading(true);post.reset();
  try{const r=action==='return'?await getData<Review>(`/store-management/${store.id}/event-return-preview`):await getData<Review>(`/store-management/${store.id}/retirement-preview`);setLoaded(r);setQuantities(Object.fromEntries((r.returnable_products??[]).map(x=>[x.product_id,x.available_quantity])));}
  catch(error){setLoadError(getApiErrorMessage(error));}finally{setLoading(false);}
 };
 const items=loaded?.returnable_products??[];
 const partial=items.some(x=>quantities[x.product_id]<x.available_quantity);
 const invalid=items.some(x=>!Number.isInteger(quantities[x.product_id])||quantities[x.product_id]<0||quantities[x.product_id]>x.available_quantity);
 const units=items.reduce((n,x)=>n+(quantities[x.product_id]||0),0);
 const employeesReady=(loaded?.active_employees??[]).every(x=>decisions[x.id]?.action==='deactivate'||(decisions[x.id]?.action==='reassign'&&decisions[x.id]?.target_store_id));
 const pending=Object.values(loaded?.pending_operations??{}).some(x=>x>0);
 const blocked=selected?.action==='retire'?Boolean(loaded?.blockers.length)||!employeesReady:selected?.action==='return'?invalid||pending||(partial&&note.trim().length<3):false;
 const post=useMutation({mutationFn:async()=>{
  if(!selected||!loaded||!confirmed||blocked)throw new Error('Review and confirm all decisions before posting');
  if(selected.action==='retire')return (await api.post(`/store-management/${selected.store.id}/retire`,{confirm:true,employee_actions:loaded.active_employees.map(x=>({user_id:x.id,...decisions[x.id]}))})).data.data as Review;
  if(selected.action==='reopen')return (await api.post(`/store-management/${selected.store.id}/reopen`,{confirm:true})).data.data as Review;
  return (await api.post(`/store-management/${selected.store.id}/event-return`,{confirm:true,idempotency_key:selected.key,discrepancy_note:note,items:items.map(x=>({product_id:x.product_id,quantity:quantities[x.product_id],expected_available:x.available_quantity}))})).data.data as {event:Review;transfer:{id:string;reference_number:string}};
 },onSuccess:async data=>{
  const event='event'in data?data.event:data;
  setMessage('transfer'in data?`${data.transfer.reference_number}: stock returned. Event ${event.store.status==='CLOSED'?'closed':'remains active; unreturned or non-sellable stock still needs resolution'}.`:selected?.action==='reopen'?'Event reopened. No stock was transferred.':'Store retired. History is preserved.');
  setSelected(null);await refresh();
 }});
 if(!owner)return null;
 return <section className="space-y-4 rounded-xl border bg-card p-4 sm:p-5"><div><h3 className="text-lg font-semibold">Store Management</h3><p className="mt-1 text-sm text-muted-foreground">Owner only. {stores.data?.filter(s=>s.status==='ACTIVE').length??0} active locations. Retired and closed locations remain here for history; operational selectors show active shops.</p></div>
  {message&&<p role="status" className="rounded-lg border p-3 text-sm">{message}</p>}
  {stores.error?<p role="alert" className="text-destructive">{getApiErrorMessage(stores.error)}</p>:stores.isPending?<p>Loading stores…</p>:<div className="grid gap-3 md:grid-cols-2">{stores.data?.map(store=><article key={store.id} className="min-w-0 rounded-xl border p-4"><div className="flex items-start justify-between gap-2"><h4 className="font-semibold">{store.name}</h4><span className="rounded-full bg-muted px-2 py-1 text-xs">{store.status}</span></div><p className="mt-2 text-sm text-muted-foreground">{store.code} · {store.location_type==='EVENT_LOCATION'?'Event location':'Permanent store'}</p><p className="mt-3 text-sm">Available stock: <strong>{store.available_quantity}</strong></p><p className="mt-1 text-sm">Inventory Selling Value: <strong>{formatCurrency(store.selling_value)}</strong></p><div className="mt-4 flex flex-wrap gap-2">{store.status!=='INACTIVE'&&<button className={control+' text-destructive'} onClick={()=>open(store,'retire')}>Remove Store</button>}{['EVENT1','EVENT2'].includes(store.code)&&store.status==='ACTIVE'&&<button className={control} onClick={()=>open(store,'return')}>Close Event &amp; Return Stock</button>}{['EVENT1','EVENT2'].includes(store.code)&&store.status==='CLOSED'&&<button className={control} onClick={()=>open(store,'reopen')}>Reopen Event</button>}</div>{store.status!=='ACTIVE'&&<p className="mt-3 text-xs text-muted-foreground">Historical invoices, reports and transfer PDFs remain accessible.</p>}</article>)}</div>}
  {selected&&<div role="dialog" aria-modal="true" aria-labelledby="lifecycle-title" className="fixed inset-0 z-[95] flex items-end justify-center bg-black/60 sm:items-center sm:p-4"><div className="flex max-h-[94dvh] w-full max-w-4xl flex-col rounded-t-2xl bg-background sm:rounded-2xl"><header className="flex items-start justify-between gap-3 border-b p-5"><div><h3 id="lifecycle-title" className="text-xl font-semibold">{selected.action==='retire'?'Remove Store':selected.action==='reopen'?'Reopen Event':step===1?'Close Event & Return Stock':'Confirm Event Stock Return'}</h3><p className="mt-1 text-sm text-muted-foreground">{selected.store.name}</p></div><button disabled={post.isPending} aria-label="Close dialog" onClick={()=>setSelected(null)}><X className="size-5"/></button></header>
   <div className="space-y-4 overflow-y-auto p-5">{loading?<p>Checking current stock and operations…</p>:loadError?<p role="alert" className="text-destructive">{loadError}</p>:loaded&&<>
    {selected.action==='retire'?<><p>Retire this store from active operations. Its account records, assignments and financial history are preserved.</p>{loaded.blockers.length>0&&<div role="alert" className="rounded-lg border border-destructive p-3 text-sm text-destructive"><strong>Retirement blocked</strong>{loaded.blockers.map(b=><p key={b}>{b}</p>)}</div>}
     <div className="grid grid-cols-2 gap-2 rounded-lg bg-muted p-3 text-sm">{Object.entries(loaded.totals).map(([k,v])=><p key={k}>{k.replace('_',' ')}: {v}</p>)}</div>
     {loaded.active_employees.length>0&&<section className="space-y-3"><h4 className="font-semibold">Explicit employee decisions required</h4>{loaded.active_employees.map(e=><div key={e.id} className="space-y-2 rounded-lg border p-3"><p className="text-sm">{e.full_name} · {e.email}</p><select aria-label={`Action for ${e.email}`} className={control+' w-full'} value={decisions[e.id]?.action??''} onChange={v=>setDecisions(d=>({...d,[e.id]:{action:v.target.value}}))}><option value="">Choose action — retirement stays blocked</option><option value="deactivate">Deactivate login; preserve account and assignment</option><option value="reassign">Reassign to another active shop</option></select>{decisions[e.id]?.action==='reassign'&&<select aria-label={`Destination for ${e.email}`} className={control+' w-full'} value={decisions[e.id]?.target_store_id??''} onChange={v=>setDecisions(d=>({...d,[e.id]:{action:'reassign',target_store_id:v.target.value}}))}><option value="">Choose active destination</option>{stores.data?.filter(s=>s.status==='ACTIVE'&&s.id!==selected.store.id).map(s=><option key={s.id} value={s.id}>{s.name}</option>)}</select>}</div>)}</section>}</>:
     selected.action==='reopen'?<p>Reopen this reusable event location for future billing and allocation. This does not move any stock or reactivate disabled logins.</p>:<>
      <p className="text-sm">{items.length} product types · {loaded.totals.available} available units. Destination: Central Warehouse.</p>
      {(loaded.totals.reserved+loaded.totals.damaged+loaded.totals.in_transit)>0&&<p className="rounded-lg border p-3 text-sm">Reserved {loaded.totals.reserved}, damaged {loaded.totals.damaged}, in transit {loaded.totals.in_transit}: these are excluded from sellable returns and will keep the event open until resolved.</p>}
      {pending&&<p role="alert" className="text-destructive">Finish pending event operations before returning stock.</p>}
      <div className="space-y-2">{items.map(x=><div key={x.product_id} className="grid grid-cols-[1fr_7rem] items-center gap-3 rounded-lg border p-3"><div className="min-w-0"><p className="text-sm font-semibold">{x.product_name}</p><p className="text-xs text-muted-foreground">Available: {x.available_quantity}{step===2?` · Remains: ${x.available_quantity-quantities[x.product_id]}`:''}</p></div>{step===1?<label className="text-xs">Return quantity<input aria-label={`Return ${x.product_name}`} className={control+' mt-1 w-full'} type="number" min={0} max={x.available_quantity} step={1} value={Number.isNaN(quantities[x.product_id])?'':quantities[x.product_id]} onChange={e=>setQuantities(q=>({...q,[x.product_id]:e.target.value===''?NaN:Number(e.target.value)}))}/></label>:<p className="text-right text-sm font-semibold">Return {quantities[x.product_id]}</p>}</div>)}</div>
      {invalid&&<p role="alert" className="text-destructive">Use whole quantities from zero to the available stock.</p>}
      {partial&&<label className="block text-sm font-semibold">Counted difference / partial-return reason<textarea aria-label="Counted difference reason" disabled={step===2} value={note} onChange={e=>setNote(e.target.value)} className="mt-2 min-h-20 w-full rounded-lg border bg-background p-3"/><span className="mt-1 block text-xs font-normal text-muted-foreground">Unreturned quantities stay at the event. No stock will be discarded or silently adjusted.</span></label>}
      <p className="font-semibold">Returning {units} units to Central Warehouse</p>
     </>}
    {(selected.action!=='return'||step===2)&&<label className="flex items-start gap-3 rounded-lg border p-3 text-sm"><input className="mt-1" type="checkbox" checked={confirmed} onChange={e=>setConfirmed(e.target.checked)}/>I explicitly confirm this {selected.action==='return'?'stock return and event closure only if all stock is resolved':selected.action==='retire'?'store retirement and the employee actions selected above':'event reopening'}.</label>}
    {post.isError&&<p role="alert" className="text-sm text-destructive">{getApiErrorMessage(post.error)}</p>}
   </>}</div>
   <footer className="flex flex-wrap justify-end gap-2 border-t p-5">{selected.action==='return'&&step===2&&<button className={control} disabled={post.isPending} onClick={()=>{setStep(1);setConfirmed(false);}}><ArrowLeft className="mr-1 inline size-4"/>Back</button>}<button className={control} disabled={post.isPending} onClick={()=>setSelected(null)}>Cancel</button>{selected.action==='return'&&step===1?<button className={control+' bg-primary text-primary-foreground'} disabled={!loaded||blocked||loading} onClick={()=>setStep(2)}>Review Return</button>:<button className={control+' bg-primary text-primary-foreground disabled:opacity-50'} disabled={!loaded||blocked||!confirmed||post.isPending||loading} onClick={()=>post.mutate()}>{post.isPending?'Posting…':selected.action==='return'?'Confirm Return':selected.action==='retire'?'Confirm Remove Store':'Confirm Reopen'}</button>}</footer>
  </div></div>}
 </section>;
}
