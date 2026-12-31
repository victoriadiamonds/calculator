// Private staff hosting: the API can stop serving the staff page, and the Cloudflare build talks to it cross-origin.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const crypto = require('node:crypto');
const { once } = require('node:events');
const { execFileSync } = require('node:child_process');
process.env.NODE_ENV = 'test';
process.env.AIRWALLEX_CLIENT_ID = process.env.AIRWALLEX_API_KEY = process.env.AIRWALLEX_WEBHOOK_SECRET = '';
process.env.SERVE_STAFF_UI = 'false';
process.env.STAFF_UI_ORIGIN = 'https://staff.example.pages.dev';
const app = require('../server');
const root = path.resolve(__dirname, '..');
let server, base;
test.before(async () => {
  server = app.listen(0, '127.0.0.1');
  await once(server, 'listening');
  base = `http://127.0.0.1:${server.address().port}`;
});
test.after(() => new Promise(resolve => server.close(resolve)));

test('with SERVE_STAFF_UI=false the API serves neither the staff page nor the natural diamond source data', async () => {
  for (const name of ['', 'index.html', 'natural-diamonds-data.js', 'natural-selector.js', 'style.css', 'ever-shop.js', 'prism-controls.js']) {
    assert.equal((await fetch(`${base}/${name}`)).status, 404, name || '/');
  }
  assert.equal((await fetch(`${base}/health`)).status, 200);
});

test('the hosted staff origin may call the API; other origins may not', async () => {
  const allowed = await fetch(`${base}/api/v1/ever/metals`, { headers: { Origin: 'https://staff.example.pages.dev' } });
  assert.equal(allowed.headers.get('access-control-allow-origin'), 'https://staff.example.pages.dev');
  const other = await fetch(`${base}/api/v1/ever/metals`, { headers: { Origin: 'https://unknown.example' } });
  assert.equal(other.headers.get('access-control-allow-origin'), null);
});

test('the staff build points every request at the API and allows only its own inline scripts', () => {
  execFileSync(process.execPath, ['tools/deploy-staff.cjs', '--build', '--api', 'https://api.example.com'], { cwd: root, stdio: 'ignore' });
  const out = path.join(root, 'dist', 'staff');
  const html = fs.readFileSync(path.join(out, 'index.html'), 'utf8');
  assert.match(html, /<meta name="calculator-api" content="https:\/\/api\.example\.com" \/>/);
  assert.match(html, /<meta name="robots" content="noindex, nofollow" \/>/);
  // No absolute-path requests that would go to Cloudflare instead of the API.
  assert.doesNotMatch(html, /fetch\('\/(?!\/)/);
  assert.doesNotMatch(fs.readFileSync(path.join(out, 'ever-shop.js'), 'utf8'), /fetch\('\/(?!\/)/);
  for (const [, src] of html.matchAll(/<script[^>]*\bsrc="([^"]+)"/g)) if (!/^https:/.test(src)) assert.ok(fs.existsSync(path.join(out, src.split('?')[0])), src);
  const headers = fs.readFileSync(path.join(out, '_headers'), 'utf8');
  for (const [, script] of html.matchAll(/<script>([\s\S]*?)<\/script>/g)) assert.ok(headers.includes(crypto.createHash('sha256').update(script).digest('base64')));
  assert.doesNotMatch(headers, /unsafe-inline'[^;]*;?\s*$|script-src[^;]*unsafe-inline/);
  assert.match(headers, /connect-src 'self' https:\/\/api\.example\.com/);
  assert.match(headers, /X-Robots-Tag: noindex/);
});

test('the staff calculator lists every product the server sells', { todo: 'Ten Forever Bond bands (874be58) and five tennis necklaces (278c38c) were added to the server only; their staff pricing (blue accent, necklace lengths) needs porting first' }, () => {
  const ctx = vm.createContext({ document: { addEventListener() {}, getElementById: () => ({ value: '' }) }, window: {}, console });
  for (const [, script] of fs.readFileSync(path.join(root, 'index.html'), 'utf8').matchAll(/<script>([\s\S]*?)<\/script>/g)) if (script.includes('function computePricing(')) vm.runInContext(script, ctx);
  const staff = JSON.parse(vm.runInContext('JSON.stringify(Object.fromEntries(Object.entries(PRODUCTS_BY_COLLECTION).map(([c,t])=>[c,Object.values(t).flat().map(p=>p.id)])))', ctx));
  const pricing = require('../pricing');
  const missing = Object.keys(pricing.PRODUCTS_BY_COLLECTION).flatMap(c => pricing.getProductsForCollection(c, 'all').map(p => p.id).filter(id => !(staff[c] || []).includes(id)));
  assert.deepEqual(missing, []);
});
