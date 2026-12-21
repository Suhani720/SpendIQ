import {DatabaseSync} from 'node:sqlite';
import {readFileSync,mkdirSync} from 'node:fs';
import {dirname} from 'node:path';
import {categories} from './engine.js';
export const period={start:'2026-07-01',end:'2026-12-31',months:6};
const merchants={Groceries:['Maple Market','Fresh Basket','Green Grocer'],Dining:['Juniper Café','Bay Street Bistro','City Kitchen'],Shopping:['Northline Retail','Urban Goods','Style Studio'],Transport:['Metro Transit','City Ride','Park & Go'],Travel:['Northern Rail','Harbour Hotel','Sky Route'],Entertainment:['Cinema House','Music Plus','City Museum'],Bills:['Home Internet','Mobile Plan','Utility Services']};
const profiles=[['Groceries','Bills'],['Dining','Entertainment'],['Travel','Transport'],['Shopping','Dining'],['Groceries','Transport'],['Shopping','Entertainment'],['Travel','Dining'],['Bills','Groceries'],['Dining','Shopping'],['Transport','Groceries'],['Entertainment','Shopping'],['Travel','Shopping']];
export function openDatabase(path='data/spendiq.sqlite') {
 if(path!==':memory:')mkdirSync(dirname(path),{recursive:true});
 const db=new DatabaseSync(path);
 db.exec(readFileSync(new URL('./schema.sql',import.meta.url),'utf8'));
 if(!db.prepare('SELECT COUNT(*) n FROM customers').get().n)seed(db);
 return db;
}
function seed(db){
 let rng=2027;const random=()=>((rng=(rng*1664525+1013904223)>>>0)/4294967296);
 const addCustomer=db.prepare('INSERT INTO customers(id,alias,consent,segment_seed) VALUES (?,?,?,?)');
 const addTx=db.prepare('INSERT INTO transactions(customer_id,date,merchant,category,cents) VALUES (?,?,?,?,?)');
 const addCard=db.prepare('INSERT INTO cards VALUES (?,?,?,?,?,?,?)');
 db.exec('BEGIN');
 try{
 profiles.forEach((p,i)=>{
  addCustomer.run(i+1,'Demo customer '+String(i+1).padStart(2,'0'),i===11?0:1,p[0]);
  for(let month=7;month<=12;month++){
   categories.forEach(category=>{
    const preferred=p.includes(category),count=preferred?7:2;
    for(let j=0;j<count;j++){
     let base=category==='Travel'?140:category==='Bills'?75:category==='Groceries'?65:category==='Shopping'?85:category==='Transport'?22:35;
     const amount=Math.round((base*(0.6+random()*1.2)+(preferred?20:0))*100);
     const day=String(1+Math.floor(random()*28)).padStart(2,'0');
     addTx.run(i+1,'2026-'+String(month).padStart(2,'0')+'-'+day,merchants[category][Math.floor(random()*merchants[category].length)],category,amount);
    }
   });
  }
 });
 [
 [1,'Everyday Cash',0,0.01,{Groceries:0.03,Bills:0.02},'#205d50','Higher rewards for groceries and recurring bills.'],
 [2,'City Lifestyle',8900,0.01,{Dining:0.05,Entertainment:0.04,Shopping:0.02},'#78456c','Enhanced rewards for dining and entertainment.'],
 [3,'Travel Miles',12000,0.01,{Travel:0.05,Transport:0.03},'#21538b','Travel and transit rewards expressed as cash-equivalent value.'],
 [4,'Retail Rewards',4900,0.015,{Shopping:0.04,Dining:0.02},'#a15b35','Higher rewards on retail spending.'],
 [5,'Simply Cash',0,0.02,{},'#334155','Flat cashback across all modeled categories.']
 ].forEach(([id,name,fee,base,rates,color,desc])=>addCard.run(id,name,fee,base,JSON.stringify(rates),color,desc));
 db.exec('COMMIT');
 }catch(e){db.exec('ROLLBACK');throw e;}
}
