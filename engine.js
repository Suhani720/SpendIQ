export const categories = ['Groceries','Dining','Shopping','Transport','Travel','Entertainment','Bills'];
export const round = n => Math.round(n);
export function summarize(transactions) {
  const byCategory = Object.fromEntries(categories.map(c=>[c,0]));
  for(const t of transactions) byCategory[t.category] += t.cents;
  const total = Object.values(byCategory).reduce((a,b)=>a+b,0);
  const top = Object.entries(byCategory).sort((a,b)=>b[1]-a[1]);
  return {total,count:transactions.length,average:transactions.length ? round(total/transactions.length):0,byCategory,top};
}
export function matchCards(transactions,cards,months=6) {
  if(!Number.isFinite(months)||months<=0) throw new Error('Invalid observation period');
  const {byCategory,total} = summarize(transactions);
  return cards.map(c=>{
    const rates = typeof c.rates==='string'?JSON.parse(c.rates):c.rates;
    const breakdown=categories.map(category=>({category,spend:round(byCategory[category]*12/months),rate:rates[category]??c.base_rate,rewards:round(byCategory[category]*12/months*(rates[category]??c.base_rate))}));
    const gross=breakdown.reduce((s,b)=>s+b.rewards,0);
    return {...c,rates,gross,net:gross-c.annual_fee_cents,annualSpend:round(total*12/months),breakdown};
  }).sort((a,b)=>b.net-a.net);
}
export function segment(transactions) {
  const {total,top}=summarize(transactions);
  if(!total)return 'Insufficient data';
  const [category,amount]=top[0];
  if(amount/total<0.30)return 'Balanced spender';
  return ({Groceries:'Everyday essentials',Bills:'Everyday essentials',Dining:'Dining focused',Shopping:'Retail focused',Transport:'Mobility focused',Travel:'Travel focused',Entertainment:'Lifestyle focused'})[category];
}

// Compare an existing product with a proposed rate and fee, using only eligible demo profiles.
export function simulateProduct(profiles,cards,cardId,category,newRate,newFee,months=6){
 if(!categories.includes(category)||!Number.isInteger(cardId)||!Number.isFinite(newRate)||newRate<0||newRate>0.20||!Number.isSafeInteger(newFee)||newFee<0||newFee>100000)throw new Error('Invalid card, category, rate or annual fee.');
 const original=cards.find(c=>c.id===cardId);
 if(!original)throw new Error('Unknown card.');
 const rates=typeof original.rates==='string'?JSON.parse(original.rates):original.rates;
 const proposed={...original,rates:{...rates,[category]:newRate},annual_fee_cents:newFee};
 const alternative=cards.map(c=>c.id===cardId?proposed:c);
 const result={customers:0,baseline:{topMatches:0,gross:0,net:0,topMatchGross:0},scenario:{topMatches:0,gross:0,net:0,topMatchGross:0},improved:0,worsened:0,unchanged:0,
 card:original.name,category,baselineRate:rates[category]??original.base_rate,scenarioRate:newRate,baselineFee:original.annual_fee_cents,scenarioFee:newFee};
 for(const transactions of profiles){
  if(!transactions.length)continue;
  const baseline=matchCards(transactions,cards,months), scenario=matchCards(transactions,alternative,months);
  const a=baseline.find(c=>c.id===cardId),b=scenario.find(c=>c.id===cardId);
  result.customers++;
  for(const [key,all,product] of [['baseline',baseline,a],['scenario',scenario,b]]){
   const target=result[key];target.gross+=product.gross;target.net+=product.net;
   if(all[0].id===cardId&&product.net>0){target.topMatches++;target.topMatchGross+=product.gross}
  }
  if(b.net>a.net)result.improved++;else if(b.net<a.net)result.worsened++;else result.unchanged++;
 }
 return result;
}
