const { PRICING_PACKAGE_MATRIX } = require('./pricing');
const { deliveryPricing } = require('./delivery-pricing');

const pieces = {ring:'The Still',pendant:'The Embrace',drop:'The Dewdrop',bypass:'Together',loose:'Life diamond'};
const weights = ['0.3','0.5','0.7','1.0'];
const grades = ['N–I / SI-I','GH / VS–VVS','D–F / VS–VVS'];
const prices = [[990,1470,2940],[1650,2460,4920],[2310,3450,6900],[3300,4950,9900]];
function catalogue() {
  const metals = Object.fromEntries(['18K','22K','14K','9K','platinum','silver'].map(key => {
    const rate = PRICING_PACKAGE_MATRIX.essential[key];
    if (!Number.isFinite(rate) || rate <= 0) throw Error('Essential rate unavailable.');
    return [key,rate];
  }));
  return {version:1,tier:'essential',currency:'GBP',metals,pieces,weights,grades,prices};
}

function quote(body) {
  const {piece,weight,grade,metal,size,deliveryDestination,paymentPercentage} = body;
  const {metals} = catalogue();
  const stone = prices[weights.indexOf(weight)]?.[grades.indexOf(grade)];
  const ring = piece === 'ring' || piece === 'bypass';
  const loose = piece === 'loose';
  if (!stone || typeof piece !== 'string' || !Object.hasOwn(pieces,piece) ||
      (!loose && (typeof metal !== 'string' || !Object.hasOwn(metals,metal))) ||
      (ring && !['J','L','N','P','R'].includes(size)) ||
      !['GB','international'].includes(deliveryDestination) || ![50,100].includes(paymentPercentage))
    throw Error('Check your piece, diamond, setting and payment choices.');
  const engraving = loose ? '' : body.engraving ?? '';
  if (typeof engraving !== 'string' || engraving.length > 24 || /[<>\p{Cc}]/u.test(engraving))
    throw Error('Use up to 24 characters for the engraving, without angle brackets or line breaks.');
  const setting = loose ? 0 : metals[metal];
  const subtotal = stone + setting;
  const charges = deliveryPricing(subtotal,deliveryDestination);
  const due = Math.round(charges.total * paymentPercentage) / 100;
  const finish = loose ? 'Diamond only' : metal.endsWith('K') ? metal+' yellow gold' : metal;
  const name = ['EVER '+pieces[piece],weight+' ct',grade,finish,ring && 'UK '+size].filter(Boolean).join(' · ');
  const params = {collection:'ever',productId:'ever-'+piece,metal:finish,deliveryDestination,paymentPercentage};
  const result = {prod:{id:params.productId,name},metal:finish,finalTotal:subtotal,
    everSpecs:[['Diamond',weight+' ct · '+grade],['Setting',finish],['UK size',ring && size],['Engraving',engraving.trim()]].filter(([,v])=>v)};
  return {params,result,publicQuote:{...charges,subtotal,stone,setting,due,balance:Math.round((charges.total-due)*100)/100,currency:'GBP'}};
}
module.exports = {catalogue,quote};
