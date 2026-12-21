import test from 'node:test';
import assert from 'node:assert/strict';
import {openDatabase} from '../db.js';
import {createApp} from '../server.js';
test('customer data, persistence, input validation, consent, bank analytics and CRUD',async()=>{
 const db=openDatabase(':memory:');const server=createApp(db);await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const base='http://127.0.0.1:'+server.address().port;
 const get=async(path,method='GET',data)=>{const r=await fetch(base+path,{method,headers:{'Content-Type':'application/json'},...(data?{body:JSON.stringify(data)}:{})});return {status:r.status,value:await r.json()}};
 try{
 const customers=await get('/api/customers');assert.equal(customers.value.length,12);
 const a=(await get('/api/customers/1')).value;assert.ok(a.transactions.length);assert.equal(a.matches.length,5);
 const before=(await get('/api/bank')).value;assert.equal(before.customers,11);
 assert.equal(before.totalCustomers,12);assert.equal(before.interests,0);assert.ok(before.portfolio.length);
 assert.equal((await get('/api/customers/1/interest/1','PATCH',{interested:true})).status,200);
 assert.equal((await get('/api/customers/1/interest/1','PATCH',{interested:true})).status,200);
 assert.deepEqual((await get('/api/customers/1')).value.interested,[1]);
 assert.equal((await get('/api/bank')).value.interests,1);
 assert.equal((await get('/api/customers/12/interest/1','PATCH',{interested:true})).status,400);

 const products=await get('/api/products');assert.equal(products.value.length,5);
 const scenario={cardId:1,category:'Groceries',rate:.05,fee:0};
 const sim=await get('/api/simulator','POST',scenario);assert.equal(sim.status,200);assert.equal(sim.value.customers,11);assert.ok(sim.value.scenario.gross>sim.value.baseline.gross);
 assert.equal((await get('/api/simulator','POST',{...scenario,rate:1})).status,400);

 const payload={date:'2026-12-20',merchant:'Test merchant',category:'Groceries',cents:5000};
 const invalid=await get('/api/customers/1/transactions','POST',{...payload,cents:-1});assert.equal(invalid.status,400);
 const added=await get('/api/customers/1/transactions','POST',payload);assert.equal(added.status,201);
 const id=added.value.id;assert.equal((await get('/api/customers/1')).value.summary.total,a.summary.total+5000);
 assert.equal((await get('/api/customers/2/transactions/'+id,'DELETE')).status,404);
 assert.equal((await get('/api/customers/1/transactions/'+id,'PUT',{...payload,cents:9000})).status,200);
 assert.equal((await get('/api/customers/1')).value.summary.total,a.summary.total+9000);
 await get('/api/customers/1/transactions/'+id,'DELETE');assert.equal((await get('/api/customers/1')).value.summary.total,a.summary.total);
 assert.equal((await get('/api/customers/1/consent','PATCH',{consent:false})).status,200);
 const after=(await get('/api/bank')).value;assert.equal(after.customers,10);assert.equal(after.summary.total,before.summary.total-a.summary.total);assert.equal(after.interests,0);assert.equal((await get('/api/customers/1/interest/1','PATCH',{interested:false})).status,200);assert.deepEqual((await get('/api/customers/1')).value.interested,[]);assert.equal((await get('/api/simulator','POST',scenario)).value.customers,10);
 const home=await fetch(base);assert.equal(home.status,200);const html=await home.text();assert.match(html,/SpendIQ/);assert.match(html,/Executive overview/);assert.equal((await fetch(base+'/app.js')).status,200);assert.equal((await fetch(base+'/style.css')).status,200);
 }finally{await new Promise(r=>server.close(r));db.close()}
});
