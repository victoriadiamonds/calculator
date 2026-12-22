const test=require('node:test'),assert=require('node:assert/strict');
const {quote,catalogue}=require('../ever.cjs');
const choice={piece:'ring',weight:'0.3',grade:'N–I / SI-I',size:'N',metal:'18K',paymentPercentage:50,deliveryDestination:'GB',engraving:'Luna'};
test('EVER catalogue, Essential settings, delivery, deposits and input checks',()=>{
 const c=catalogue();
 for(const piece of Object.keys(c.pieces)) for(const weight of c.weights) for(const grade of c.grades) for(const metal of Object.keys(c.metals)){
   const q=quote({...choice,piece,weight,grade,metal,deliveryDestination:'international'}).publicQuote;
   assert.equal(q.total,(c.prices[c.weights.indexOf(weight)][c.grades.indexOf(grade)]+(piece==='loose'?0:c.metals[metal]))*120/100);
   assert.equal(q.due+q.balance,q.total);
   assert.equal(q.vat,0);
 }
 for(const bad of [{size:'Z'},{grade:'x'},{paymentPercentage:10},{piece:'x'},{metal:'x'},{engraving:'x'.repeat(25)}])assert.throws(()=>quote({...choice,...bad}));
});
test('EVER rejects a stale price and emails only a server-priced link through mocked Airwallex',async t=>{
 process.env.AIRWALLEX_CLIENT_ID='test';
 process.env.AIRWALLEX_API_KEY='test';
 process.env.AIRWALLEX_ENV='sandbox';
 const calls=[];
 require('axios');
 const fake=async r=>{calls.push(r);return {data:{id:'mock',url:'https://example.invalid'}}};
 fake.post=async()=>({data:{token:'test'}});
 require.cache[require.resolve('axios')].exports=fake;
 const server=require('../server').listen(0,'127.0.0.1');
 t.after(()=>server.close());
 await require('events').once(server,'listening');
 const post=expectedTotal=>fetch('http://127.0.0.1:'+server.address().port+'/ever/payment-link',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...choice,expectedTotal,customerName:'Test',customerEmail:'test@example.invalid'})});
 assert.equal((await post(1)).status,409);
 assert.equal(calls.length,0);
 const response=await post(2538);
 assert.equal(response.status,200);
 assert.equal(calls[0].data.amount,1269);
 assert.equal(calls[0].data.metadata.engraving,'Luna');
 assert.equal(calls[1].data.shopper_email,'test@example.invalid');
});
