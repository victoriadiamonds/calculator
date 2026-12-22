const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const pricing = require('../pricing');

// Published prices verified on 2026-09-21; owner split Link Charm into two versions on 2026-09-22.
// Everyday Silver Anklet updated to £179 by owner on 2026-09-23.
const expected = [79, 142, 79, 87, 97, 79, 129, 134, 98, 87, 87, 87, 113, 159, 134, 134, 179];
const html = fs.readFileSync(path.join(__dirname, '../index.html'), 'utf8');
const scripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(match => match[1]);
const controls = {};
const context = vm.createContext({
  document: { addEventListener() {}, getElementById(id) { return controls[id] || (controls[id] = { value: '' }); } },
  window: {}, console
});
const pricingScript = scripts.find(script => script.includes('function computePricing('));
vm.runInContext(pricingScript, context);
const frontend = vm.runInContext('PRODUCTS_BY_COLLECTION.silver.essentials', context);
const backend = pricing.PRODUCTS_BY_COLLECTION.silver.essentials;

test('piece search handles case, multiple terms, type filters and no matches', () => {
  controls.collection = { value: 'silver' };
  controls.typeFilter = { value: 'all' };
  controls.pieceSearch = { value: '  CHARM link  ' };
  assert.equal(vm.runInContext('getProductsForCurrentSelections().length', context), 2);
  controls.typeFilter.value = 'ring';
  assert.equal(vm.runInContext('getProductsForCurrentSelections().length', context), 0);
  controls.typeFilter.value = 'all';
  controls.pieceSearch.value = 'no such jewelry';
  assert.equal(vm.runInContext('computePricing()', context), null);
  controls.pieceSearch.value = '';
  assert.equal(vm.runInContext('getProductsForCurrentSelections().length', context), backend.length);
});

test('current Silver catalogue preserves original prices and matches checkout', () => {
  assert.equal(backend.length, 67);
  assert.deepEqual(backend.slice(0,17).map(product => product.fixedPrice), expected);
  assert.deepEqual(JSON.parse(JSON.stringify(frontend.map(({ id, name, type, fixedPrice, diamondPreset }) => ({ id, name, type, fixedPrice, diamondPreset })))),
    backend.map(({ id, name, type, fixedPrice, diamondPreset }) => ({ id, name, type, fixedPrice, diamondPreset })));
  for (const product of backend) {
    controls.collection = { value: 'silver' };
    controls.typeFilter = { value: product.type };
    controls.product = { value: product.id };
    controls.initial = { value: 'A' };
    const front = vm.runInContext('computePricing()', context);
    const back = pricing.computePricing({ collection: 'silver', productId: product.id, typeFilter: product.type, metal: 'silver', initial: 'A' });
    assert.equal(front.finalTotal, product.fixedPrice, product.name);
    assert.equal(back.finalTotal, front.finalTotal, product.name);
    const summary = vm.runInContext('buildResultMarkup(getCurrentProduct(), computePricing())', context);
    assert.match(summary, /Fixed price:/);
    assert.doesNotMatch(summary, /Base price|Specification:|Profit/);
  }
});

test('server enforces Silver specifications despite altered checkout input', () => {
  for (const product of backend) {
    const result = pricing.computePricing({ collection: 'silver', productId: product.id, typeFilter: 'all', metal: 'gold', karat: 22,
      initial: 'A',
      purity: 999, quantity: 100, discount: 100, profit: 500, designFee: 1000,
      diamonds: [{ quality: 'luxe', carat: '5.00', qty: 20 }] });
    assert.equal(result.finalTotal, product.fixedPrice);
    assert.equal(result.qty, 1);
    assert.equal(result.metal, 'silver');
    assert.equal(result.prod.metal, 'silver');
    assert.equal(result.purity, 925);
    assert.equal(result.discount, 0);
    assert.equal(result.profitPct, 0);
    assert.equal(result.designFee, 0);
  }
  assert.equal(pricing.computePricing({ collection: 'silver', productId: 'missing', typeFilter: 'all' }), null);
});

test('Link Charm versions have distinct identities and fixed prices', () => {
  const original = backend.find(product => product.id === 'silver_link_charm');
  const newer = backend.find(product => product.id === 'silver_link_charm_ii');
  assert.equal(original.name, 'Link Charm Bracelet');
  assert.equal(original.fixedPrice, 113);
  assert.equal(newer.name, 'Link Charm Bracelet II');
  assert.equal(newer.fixedPrice, 159);
  assert.equal(new Set(backend.map(product => product.id)).size, backend.length);
});

test('ordinary collection pricing remains configurable', () => {
  const params = { collection: 'dailySparkle', productId: 'ds_s_solenne', typeFilter: 'ring', metal: 'gold', karat: 18,
    diamonds: [], quantity: 1, discount: 0, profit: 0, designFee: 0 };
  const base = pricing.computePricing(params);
  const adjusted = pricing.computePricing({ ...params, quantity: 2, discount: 10 });
  assert.equal(adjusted.finalTotal, base.finalTotal * 2 * 0.9);
  assert.notEqual(base.fixedPrice, true);
});

test('deposit display retains pence for fixed prices', () => {
  controls.collection = { value: 'dailySparkle' };
  controls.paymentPercentage = { value: '50' };
  vm.runInContext('currentOrderTotal = 131; updateDepositHint()', context);
  assert.match(controls.depositAmountHint.textContent, /£65\.50/);
  controls.paymentPercentage.value = '30';
  vm.runInContext('currentOrderTotal = 79; updateDepositHint()', context);
  assert.match(controls.depositAmountHint.textContent, /£23\.70/);
});

test('Silver checkout requires full payment on frontend and server', () => {
  controls.collection = { value: 'silver' };
  controls.typeFilter = { value: 'all' };
  controls.product = { value: 'silver_everyday_ring' };
  controls.paymentPercentage = { value: '30' };
  vm.runInContext('currentOrderTotal = 79; updateDepositHint()', context);
  assert.match(controls.depositAmountHint.textContent, /£79 \(100%/);
  assert.equal(vm.runInContext('getOrderDataForPayment().paymentPercentage', context), 100);
  const server = fs.readFileSync(path.join(__dirname, '../server.js'), 'utf8');
  const validation = server.slice(server.indexOf('function validateCheckoutRequest(body)'), server.indexOf('// HEALTH CHECK'));
  const serverContext = vm.createContext({pricing});
  vm.runInContext(validation, serverContext);
  const request = { productId: 'silver_everyday_ring', collection: 'silver', metal: 'silver', customerName: 'Test', customerEmail: 'test@example.com' };
  for (const paymentPercentage of [30, 50, 90]) {
    assert.match(serverContext.validateCheckoutRequest({ ...request, paymentPercentage }), /requires full payment/);
  }
  assert.equal(serverContext.validateCheckoutRequest({ ...request, paymentPercentage: 100 }), null);
  assert.equal(serverContext.validateCheckoutRequest(request), null);
  assert.equal(serverContext.validateCheckoutRequest({ ...request, collection: 'dailySparkle', paymentPercentage: 50 }), null);
});
