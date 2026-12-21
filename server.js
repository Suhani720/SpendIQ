import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {openDatabase,period} from './db.js';
import {categories,summarize,matchCards,segment,simulateProduct} from './engine.js';
const files={'/':'index.html','/app.js':'app.js','/style.css':'style.css'};
const types={'index.html':'text/html; charset=utf-8','app.js':'text/javascript; charset=utf-8','style.css':'text/css; charset=utf-8'};
const json=(res,status,data)=>{res.writeHead(status,{'Content-Type':'application/json','Cache-Control':'no-store'});res.end(JSON.stringify(data));};
async function body(req){let s='';for await(const chunk of req){s+=chunk;if(s.length>16384)throw new Error('Request too large');}return JSON.parse(s||'{}');}
function input(data) {
 const {merchant,category,date,cents}=data;
 if(typeof merchant!=='string'||!merchant.trim()||merchant.length>100||!categories.includes(category)||typeof date!=='string'||!/^2026-(0[7-9]|1[0-2])-(0[1-9]|[12][0-9]|3[01])$/.test(date)||Number.isNaN(Date.parse(date))||new Date(date).toISOString().slice(0,10)!==date||!Number.isSafeInteger(cents)||cents<1||cents>100000000)throw new Error('Use a valid date within the demo period, merchant, category and positive amount.');
 return [date,merchant.trim(),category,cents];
}
export function createApp(db=openDatabase()){
 const list=id=>db.prepare('SELECT id,customer_id,date,merchant,category,cents FROM transactions WHERE customer_id=? AND date BETWEEN ? AND ? ORDER BY date DESC,id DESC').all(id,period.start,period.end);
 const cards=()=>db.prepare('SELECT * FROM cards').all();
 const customer=id=>db.prepare('SELECT id,alias,consent FROM customers WHERE id=?').get(id);
 return createServer(async(req,res)=>{
 try {
  const url=new URL(req.url,'http://localhost'),p=url.pathname;
  if(req.method==='GET'&&files[p]){const f=files[p];res.writeHead(200,{'Content-Type':types[f],'X-Content-Type-Options':'nosniff'});return res.end(await readFile(new URL('./public/'+f,import.meta.url)));}
  if(req.method==='GET'&&p==='/api/customers')return json(res,200,db.prepare('SELECT id,alias,consent FROM customers ORDER BY id').all());
  if(req.method==='GET'&&p==='/api/products')return json(res,200,cards().map(c=>({...c,rates:JSON.parse(c.rates)})));
  if(req.method==='POST'&&p==='/api/simulator'){
   const d=await body(req);
   const members=db.prepare('SELECT id FROM customers WHERE consent=1 ORDER BY id').all();
   return json(res,200,simulateProduct(members.map(m=>list(m.id)),cards(),d.cardId,d.category,d.rate,d.fee,period.months));
  }
  if(req.method==='GET'&&p==='/api/bank'){
   const members=db.prepare('SELECT id FROM customers WHERE consent=1').all();
   const transactions=db.prepare('SELECT t.* FROM transactions t JOIN customers c ON t.customer_id=c.id WHERE c.consent=1 AND t.date BETWEEN ? AND ?').all(period.start,period.end);
   const segments={},opportunities={},portfolio={};
   const catalogue=cards();
   let profilesWithPurchases=0;
   for(const m of members){const ts=list(m.id);const s=segment(ts);segments[s]=(segments[s]||0)+1;if(ts.length)profilesWithPurchases++;const best=matchCards(ts,catalogue,period.months)[0];if(ts.length&&best.net>0){opportunities[best.name]=(opportunities[best.name]||0)+1;const stat=portfolio[best.name]??={name:best.name,profiles:0,gross:0,fees:0,net:0};stat.profiles++;stat.gross+=best.gross;stat.fees+=best.annual_fee_cents;stat.net+=best.net;}}
   // Hide small segments and card-opportunity counts rather than exposing individual-level outcomes.
   const suppress=obj=>Object.fromEntries(Object.entries(obj).filter(([,n])=>n>=2));
   const merchantTotals={};for(const t of transactions)merchantTotals[t.merchant]=(merchantTotals[t.merchant]||0)+t.cents;
   const totalCustomers=db.prepare('SELECT COUNT(*) n FROM customers').get().n;
   const interests=db.prepare('SELECT COUNT(*) n FROM product_interest p JOIN customers c ON p.customer_id=c.id WHERE c.consent=1').get().n;
   const topProducts=Object.values(portfolio).filter(p=>p.profiles>=2).sort((a,b)=>b.profiles-a.profiles||b.net-a.net);
   return json(res,200,{period,customers:members.length,totalCustomers,profilesWithPurchases,interests,portfolio:topProducts,summary:summarize(transactions),segments:suppress(segments),opportunities:suppress(opportunities),merchants:Object.entries(merchantTotals).sort((a,b)=>b[1]-a[1]).slice(0,8),months:monthly(transactions)});
  }
  const interest=p.match(/^\/api\/customers\/(\d+)\/interest\/(\d+)$/);
  if(interest&&req.method==='PATCH'){
   const id=Number(interest[1]),cardId=Number(interest[2]),c=customer(id),d=await body(req);
   if(!c||!cards().some(x=>x.id===cardId))return json(res,404,{error:'Profile or card not found'});
   if(typeof d.interested!=='boolean')throw new Error('Interest must be boolean.');
   if(d.interested&&!c.consent)return json(res,400,{error:'Opt in to analytics before sharing demo product interest.'});
   if(d.interested)db.prepare('INSERT OR IGNORE INTO product_interest(customer_id,card_id) VALUES (?,?)').run(id,cardId);
   else db.prepare('DELETE FROM product_interest WHERE customer_id=? AND card_id=?').run(id,cardId);
   return json(res,200,{ok:true});
  }
  const m=p.match(/^\/api\/customers\/(\d+)(?:\/(consent|transactions)(?:\/(\d+))?)?$/);
  if(m){const id=Number(m[1]),c=customer(id);if(!c)return json(res,404,{error:'Customer not found'});
   if(req.method==='GET'&&!m[2]){const ts=list(id);return json(res,200,{customer:c,period,interested:db.prepare('SELECT card_id FROM product_interest WHERE customer_id=?').all(id).map(r=>r.card_id),transactions:ts,summary:summarize(ts),segment:segment(ts),months:monthly(ts),matches:ts.length?matchCards(ts,cards(),period.months):[]});}
   if(req.method==='PATCH'&&m[2]==='consent'){const data=await body(req);if(typeof data.consent!=='boolean')throw new Error('Consent must be boolean');db.prepare('UPDATE customers SET consent=? WHERE id=?').run(+data.consent,id);return json(res,200,{ok:true});}
   if(m[2]==='transactions'){
    if(req.method==='POST'&&!m[3]){const values=input(await body(req));const r=db.prepare('INSERT INTO transactions(customer_id,date,merchant,category,cents) VALUES (?,?,?,?,?)').run(id,...values);return json(res,201,{id:Number(r.lastInsertRowid)});}
    if(m[3]&&req.method==='PUT'){const r=db.prepare('UPDATE transactions SET date=?,merchant=?,category=?,cents=? WHERE customer_id=? AND id=?').run(...input(await body(req)),id,Number(m[3]));return json(res,r.changes?200:404,{ok:!!r.changes});}
    if(m[3]&&req.method==='DELETE'){const r=db.prepare('DELETE FROM transactions WHERE customer_id=? AND id=?').run(id,Number(m[3]));return json(res,r.changes?200:404,{ok:!!r.changes});}
   }
  }
  return json(res,404,{error:'Not found'});
 }catch(e){return json(res,400,{error:e.message==='Unexpected end of JSON input'?'Invalid JSON':e.message});}
 });
}
function monthly(ts){return ['07','08','09','10','11','12'].map(m=>({month:'2026-'+m,cents:ts.filter(t=>t.date.slice(5,7)===m).reduce((s,t)=>s+t.cents,0)}));}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const port = Number(process.env.PORT || 3000);
  const host = process.env.RENDER ? '0.0.0.0' : '127.0.0.1';

  createApp().listen(port, host, () => {
    console.log(`SpendIQ is running on port ${port}`);
  });
}
