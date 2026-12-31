# Security and deployment

## Render configuration

- Use `npm ci` for builds and `npm start` for the service.
- Set `NODE_ENV=production` on the deployed service. Never deploy with `NODE_ENV=test`.
- Set `AIRWALLEX_CLIENT_ID`, `AIRWALLEX_API_KEY`, `AIRWALLEX_ENV`, and `AIRWALLEX_WEBHOOK_SECRET` through Render's environment settings. Never put credentials in the repository or browser assets.
- The webhook now returns 503 if its signing secret is missing and rejects invalid signatures. Configure the matching Airwallex webhook secret before deployment; do not disable verification to resolve failures.
- Only the calculator HTML, stylesheet, natural-diamond catalog, and selector script are publicly served, and none of them once `SERVE_STAFF_UI=false` (see below). Backend code, archives, dependency manifests, tests, and local output are not public assets.
- CSP permits embedding by the Victoria Diamonds storefront domains. Add any future legitimate embedding origin explicitly in `server-security.js`.

## Private staff calculator (Cloudflare Pages + Access)

**Existing exposure (found 2026-12-31):** a Cloudflare Pages project named `calculator` (`calculator-9do.pages.dev`) is connected to this repository through Git and publishes the whole repository on every push, branch previews included: `server.js`, `pricing.js`, the rule files and the natural diamond data are all readable there. Either delete that project, or reuse it as the staff host: set its build command to `node tools/deploy-staff.cjs --build --api https://calculator-oofl.onrender.com` and its output directory to `dist/staff`, and put Cloudflare Access on `calculator-9do.pages.dev` and `*.calculator-9do.pages.dev` **before** changing the build. Then set `STAFF_UI_ORIGIN=https://calculator-9do.pages.dev`.

The staff page (`index.html`, with its pricing tables, margin and discount controls) and `natural-diamonds-data.js` (supplier-derived prices) are public on Render until this is done. GitHub Pages cannot be private on a personal account, so the page is hosted on Cloudflare Pages behind Cloudflare Access, and Render keeps only the API.

1. `node tools/deploy-staff.cjs --placeholder` (or upload `dist/1-placeholder.zip` from `--zip` in the Cloudflare dashboard) creates the Pages project `victoria-diamonds-staff` with an empty page.
2. In Cloudflare Zero Trust → Access → Applications, add a self-hosted application for `victoria-diamonds-staff.pages.dev` **and** `*.victoria-diamonds-staff.pages.dev` (preview URLs), with an Allow policy listing staff email addresses. Check in a private window that the URL asks for a login.
3. On Render, set `STAFF_UI_ORIGIN=https://victoria-diamonds-staff.pages.dev` (comma-separate several) so the page may call the API.
4. `node tools/deploy-staff.cjs` runs the tests, builds `dist/staff/` with the API origin (`--api`, default the Render URL) in the `calculator-api` meta tag, and deploys. The build adds `noindex` and a CSP that allows only its own inline scripts by hash.
5. Once staff use the new URL, set `SERVE_STAFF_UI=false` on Render: `/`, `/index.html` and every staff asset (including the natural diamond data) then return 404, while the API, receipts and webhooks keep working.
6. Make the GitHub repository private: the page source, pricing tables and supplier notes are readable there too.

`https://victoriadiamonds.github.io` stays in CORS and `frame-ancestors`: the EVER storefront (`victoriadiamonds/evera`) is served from GitHub Pages and calls `/ever/` routes.

## Request protections

- Payment-link requests are limited to 10 per IP per 15 minutes; other public requests to 300 per IP per minute. Webhooks and health probes are excluded from these limits.
- On Render, only the nearest proxy hop is trusted. Recheck proxy topology before using another host.
- Limits use a per-process memory store. Multiple service instances need a shared rate-limit store and/or edge protection for deployment-wide limits.
- Public checkout rejects client-supplied discounts, profit adjustments, and customization fees. These require a future authenticated staff workflow; a browser-supplied amount is not authorization.
- JSON bodies are limited to 32 KB; compressed request bodies are rejected.
- Receipt HTML escapes customer and product text, receipt responses are not cached, and new receipt identifiers use 128 bits of randomness. Receipt links remain bearer links: anyone with the full URL can read them.
- Mock receipt creation is available only with `NODE_ENV=test`.

## Verification and limits

Run `npm test` and `npm run audit:security` after dependency changes. HTTP security tests use loopback networking, no real payment credentials, and do not send email.

The October 29, 2026 patch resolved the nine reported npm dependency warnings. A clean dependency audit is not a guarantee against all vulnerabilities. Live Airwallex operations and Render deployment must be checked separately after release.

Orders are currently held in process memory. A restart loses receipt lookup and order state. Persistent order storage and reconciliation are still needed for durable payment records; this patch does not migrate order storage.
