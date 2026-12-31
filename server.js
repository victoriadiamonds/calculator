const express = require('express');
const path = require('path');
const crypto = require('crypto');
const cors = require('cors');
const axios = require('axios');
const PDFDocument = require('pdfkit');
const { installSecurity, escapeHtml } = require('./server-security');
require('dotenv').config();

const pricing = require('./pricing');
const {deliveryPricing}=require('./delivery-pricing');
const { quoteDaily } = require('./daily-checkout');

const app = express();
installSecurity(app, __dirname);

app.use(cors({
  origin: [
    'https://victoriadiamonds.github.io',
    'https://victoria-diamonds.com',
    'https://www.victoria-diamonds.com',
    'http://localhost:3000',
    // The staff calculator when hosted separately (Cloudflare Pages), e.g. https://<project>.pages.dev
    ...String(process.env.STAFF_UI_ORIGIN || '').split(',').map(origin => origin.trim()).filter(Boolean)
  ],
  credentials: true
}));

// Preserve the exact raw body for webhook signature verification.
app.use(express.json({
  limit: '32kb',
  inflate: false,
  verify: (req, res, buffer) => {
    if (req.path === '/airwallex/webhook') {
      req.rawBody = Buffer.from(buffer);
    }
  }
}));

app.use((req, res, next) => {
  if (req.method === 'POST' && (!req.body || typeof req.body !== 'object' || Array.isArray(req.body))) {
    return res.status(400).json({ error: 'A JSON object is required.' });
  }
  next();
});

// Natural diamond integration endpoints. Quotes have no payment side effects.
app.get('/api/v1/natural-diamonds', (req,res) => res.json(require('./natural-diamonds').search(req.query)));
app.get('/api/v1/natural-diamonds/facets', (req,res) => res.json({currency:'GBP',facets:require('./natural-diamonds').facets}));
app.get('/api/v1/collections', (req,res) => res.json(Object.keys(pricing.PRODUCTS_BY_COLLECTION).map(id=>({id,name:pricing.getCollectionName(id)}))));
app.get('/api/v1/pieces', (req,res) => {
 if(!Object.hasOwn(pricing.PRODUCTS_BY_COLLECTION,req.query.collection))return res.status(400).json({error:'Choose a valid collection.'});
 res.json(pricing.getProductsForCollection(req.query.collection,req.query.type||'all'));
});
app.post('/api/v1/quote', (req,res) => {
 try {const {params,...quote}=quoteDaily(req.body,req.body.collection);res.set('Cache-Control','no-store').json(quote);}
 catch(error){res.status(400).json({error:error.message});}
});

// =========================
// AIRWALLEX CONFIGURATION
// =========================

const AIRWALLEX_CLIENT_ID = process.env.AIRWALLEX_CLIENT_ID;
const AIRWALLEX_API_KEY = process.env.AIRWALLEX_API_KEY;
const AIRWALLEX_WEBHOOK_SECRET = process.env.AIRWALLEX_WEBHOOK_SECRET;
const AIRWALLEX_ENV = String(process.env.AIRWALLEX_ENV || 'sandbox').toLowerCase();

const IS_PRODUCTION =
  AIRWALLEX_ENV === 'production' ||
  AIRWALLEX_ENV === 'prod';

const AIRWALLEX_BASE_URL = IS_PRODUCTION
  ? 'https://api.airwallex.com'
  : 'https://api.sandbox.airwallex.com';

// Airwallex access tokens are reusable until expiry.
let cachedAccessToken = null;
let cachedTokenExpiresAt = 0;

function hasAirwallexCredentials() {
  return Boolean(
    AIRWALLEX_CLIENT_ID &&
    AIRWALLEX_API_KEY
  );
}

function safeAirwallexError(error) {
  const status = error.response?.status || null;
  const data = error.response?.data;

  if (data && typeof data === 'object') {
    return {
      status,
      code: data.code || data.error || null,
      message:
        data.message ||
        data.error_description ||
        error.message
    };
  }

  return {
    status,
    code: null,
    message:
      error.message ||
      'Unknown Airwallex error'
  };
}

// =========================
// AIRWALLEX AUTHENTICATION
// =========================

async function getAirwallexAccessToken(forceRefresh = false) {
  if (!hasAirwallexCredentials()) {
    throw new Error(
      'Airwallex credentials are missing on the server'
    );
  }

  const now = Date.now();

  // Refresh one minute before expiry.
  if (
    !forceRefresh &&
    cachedAccessToken &&
    cachedTokenExpiresAt > now + 60 * 1000
  ) {
    return cachedAccessToken;
  }

  const response = await axios.post(
    `${AIRWALLEX_BASE_URL}/api/v1/authentication/login`,
    {},
    {
      timeout: 20000,
      headers: {
        'Content-Type': 'application/json',
        'x-client-id': AIRWALLEX_CLIENT_ID,
        'x-api-key': AIRWALLEX_API_KEY
      }
    }
  );

  const token = response.data?.token;
  const expiresAt = response.data?.expires_at;

  if (!token) {
    throw new Error(
      'Airwallex authentication did not return an access token'
    );
  }

  const parsedExpiry = expiresAt
    ? Date.parse(expiresAt)
    : NaN;

  cachedAccessToken = token;

  cachedTokenExpiresAt = Number.isFinite(parsedExpiry)
    ? parsedExpiry
    : Date.now() + 25 * 60 * 1000;

  console.log(
    '[Airwallex] Access token obtained successfully:',
    {
      environment: IS_PRODUCTION
        ? 'production'
        : 'sandbox',
      expiresAt: expiresAt || 'estimated'
    }
  );

  return cachedAccessToken;
}

// =========================
// AIRWALLEX API REQUEST
// =========================

async function airwallexRequest(
  method,
  endpoint,
  data = undefined,
  retried = false
) {
  const token = await getAirwallexAccessToken(retried);

  try {
    const response = await axios({
      method,
      url: `${AIRWALLEX_BASE_URL}${endpoint}`,
      data,
      timeout: 25000,
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json'
      }
    });

    return response.data;

  } catch (error) {

    // If token expired or became invalid,
    // authenticate once more and retry.
    if (
      error.response?.status === 401 &&
      !retried
    ) {
      console.warn(
        '[Airwallex] Received 401. Refreshing access token and retrying once.'
      );

      cachedAccessToken = null;
      cachedTokenExpiresAt = 0;

      return airwallexRequest(
        method,
        endpoint,
        data,
        true
      );
    }

    throw error;
  }
}

// =========================
// ORDER HELPERS
// =========================

const orders = new Map();

function generateMerchantOrderId() {
  const date = new Date();

  const dateStr = date
    .toISOString()
    .slice(0, 10)
    .replace(/-/g, '');

  const random = crypto
    .randomBytes(16)
    .toString('hex')
    .toUpperCase();

  return `VD-${dateStr}-${random}`;
}

function storeOrder(
  merchantOrderId,
  orderData
) {
  orders.set(merchantOrderId, {
    ...orderData,
    merchantOrderId,
    status: 'PENDING',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  });
}

function updateOrderStatus(
  merchantOrderId,
  status,
  paymentIntentId = null
) {
  const order = orders.get(merchantOrderId);

  if (!order) return;

  order.status = status;

  if (paymentIntentId) {
    order.paymentIntentId = paymentIntentId;
  }

  order.updatedAt = new Date().toISOString();

  orders.set(
    merchantOrderId,
    order
  );
}

// =========================
// WEBHOOK SIGNATURE
// =========================

function verifyWebhookSignature(
  rawPayload,
  timestamp,
  signature
) {
  if (
    !AIRWALLEX_WEBHOOK_SECRET ||
    !rawPayload ||
    !timestamp ||
    !signature
  ) {
    return false;
  }

  const expectedSignature = crypto
    .createHmac(
      'sha256',
      AIRWALLEX_WEBHOOK_SECRET
    )
    .update(
      `${timestamp}${rawPayload.toString('utf8')}`
    )
    .digest('hex');

  const received = Buffer.from(
    String(signature),
    'utf8'
  );

  const expected = Buffer.from(
    expectedSignature,
    'utf8'
  );

  return (
    received.length === expected.length &&
    crypto.timingSafeEqual(
      received,
      expected
    )
  );
}

// =========================
// PRICING PARAMETERS
// =========================

function buildPricingParams(body) {
  return {
    collection: body.collection,
    productId: body.productId,
    initial: body.initial,
    diamondColour: body.diamondColour,
    diamondIntensity: body.diamondIntensity,
    petName: body.petName,
    necklaceLength: body.necklaceLength,
    ringSize: body.ringSize,
    reverseEngraving: body.reverseEngraving,
    diamondOrigin: body.diamondOrigin || 'lab',
    typeFilter: body.typeFilter || 'all',

    braceletMetalTier:
      body.braceletMetalTier ||
      body.braceletTier ||
      body.braceletTierKey ||
      'essential',

    metal: body.metal,

    karat:
      Number(body.karat) || 18,

    purity:
      Number(body.purity) || 999,

    diamonds:
      Array.isArray(body.diamonds)
        ? body.diamonds
        : [],

    quantity:
      Number(body.quantity) || 1,

    discount:
      Number(body.discount) || 0,

    profit:
      Number(body.profit) || 0,

    designFee:
      Number(body.designFee) || 0
  };
}

// =========================
// CHECKOUT VALIDATION
// =========================

function validateCheckoutRequest(body) {
  if (typeof body.customerName !== 'string' || body.customerName.length > 120 ||
      typeof body.customerEmail !== 'string' || body.customerEmail.length > 254) {
    return 'Please provide a valid customer name and email address.';
  }
  for (const field of ['discount', 'profit', 'designFee']) {
    if (body[field] != null && Number(body[field]) !== 0) {
      return 'Custom price adjustments are not available through public checkout.';
    }
  }
  if (!Number.isInteger(Number(body.quantity ?? 1)) || Number(body.quantity ?? 1) < 1 || Number(body.quantity ?? 1) > 10) {
    return 'Quantity must be between 1 and 10.';
  }

  const required = [
    'productId',
    'collection',
    'metal',
    'customerName',
    'customerEmail'
  ];

  for (const key of required) {

    if (
      !body[key] ||
      !String(body[key]).trim()
    ) {
      return `Missing required field: ${key}`;
    }
  }

  if (
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(
      String(body.customerEmail).trim()
    )
  ) {
    return 'Invalid email address';
  }

  const petProduct=pricing.getProductsForCollection('silver','all').find(p=>p.id===body.productId&&p.subcollection==='petLover');
  if(petProduct){if(body.collection!=='silver')return 'Choose Silver Collection for this design.';try{require('./pet-personalisation').read(petProduct,body,true);}catch(error){return error.message;}}
  // Validate payment percentage if provided
  if (body.collection === 'silver' && body.paymentPercentage != null && Number(body.paymentPercentage) !== 100) {
    return 'Silver Collection requires full payment. Deposits are not available.';
  }
  if (body.paymentPercentage !== undefined && body.paymentPercentage !== null) {
    const percentage = Number(body.paymentPercentage);
    if (![50, 100].includes(percentage)) {
      return 'Choose a 50% deposit or full payment.';
    }
  }

  return null;
}

// =========================
// HEALTH CHECK
// =========================

const ever = require('./ever.cjs');
app.get('/api/v1/ever/metals', (_req,res) => res.set('Cache-Control','no-store').json(ever.catalogue()));
app.post('/ever/quote', (req,res) => {
  try { res.json(ever.quote(req.body).publicQuote); }
  catch (error) { res.status(400).json({error:error.message}); }
});

app.get('/health', (req, res) => {

  res.json({
    status: 'ok',
    revision: process.env.RENDER_GIT_COMMIT?.slice(0, 12),

    environment:
      IS_PRODUCTION
        ? 'production'
        : 'sandbox',

    timestamp:
      new Date().toISOString()
  });

});

// =========================
// CREATE + EMAIL PAYMENT LINK
// =========================

// Routes determine the collection; a customer cannot switch it in the request body.
const onlineCollections = { 'daily-sparkle': 'dailySparkle', 'high-note': 'occasionWear', 'forever-bond': 'foreverBond', aura: 'singleLady', mens: 'mens', keepsake: 'keepsake', tennis: 'tennis', halo: 'halo', christmas: 'christmas', prism: 'prism', prism: 'prism' };
const onlineCollection = route => onlineCollections[route.split('/')[1]];
// Quotes never create payment links or send customer emails.
app.post(Object.keys(onlineCollections).map(route => `/${route}/quote`), (req, res) => {
  try {
    const { params, ...quote } = quoteDaily(req.body, onlineCollection(req.path));
    res.set('Cache-Control', 'no-store').json(quote);
  } catch (error) { res.status(400).json({ error: error.message }); }
});

app.post(
  ['/ever/payment-link', '/create-payment-link', '/api/v1/payment-link', ...Object.keys(onlineCollections).map(route => `/${route}/payment-link`)],
  async (req, res) => {

    console.log(
      '[PaymentLink] ===== NEW REQUEST ====='
    );

    try {

      let everOrder;
      if (req.path === '/ever/payment-link') {
        try { everOrder = ever.quote(req.body); }
        catch (error) { return res.status(400).json({error:error.message}); }
        if (req.body.expectedTotal !== everOrder.publicQuote.total) {
          return res.status(409).json({error:'Prices changed. Review the new total before continuing.'});
        }
        req.body = {...everOrder.params,customerName:req.body.customerName,customerEmail:req.body.customerEmail};
      } else if (Boolean(onlineCollection(req.path)) || req.path === '/api/v1/payment-link') {
        let dailyQuote;
        try { dailyQuote = quoteDaily(req.body, req.path === '/api/v1/payment-link' ? req.body.collection : onlineCollection(req.path)); }
        catch (error) { return res.status(400).json({ error: error.message }); }
        if (Number(req.body.expectedTotal) !== dailyQuote.total) {
          return res.status(409).json({ error: 'The price has changed. Please review a fresh quote before continuing.' });
        }
        req.body = { ...dailyQuote.params, paymentPercentage: dailyQuote.paymentPercentage,
          customerName: req.body.customerName, customerEmail: req.body.customerEmail };
      }

      if (!hasAirwallexCredentials()) {

        console.error(
          '[PaymentLink] Airwallex credentials are missing'
        );

        return res.status(503).json({
          error:
            'Payments are temporarily unavailable. Please contact us.'
        });
      }

      const validationError =
        validateCheckoutRequest(req.body);

      if (validationError) {

        return res.status(400).json({
          error: validationError
        });
      }

      const customerName =
        String(
          req.body.customerName
        ).trim();

      const customerEmail =
        String(
          req.body.customerEmail
        )
          .trim()
          .toLowerCase();

      // IMPORTANT:
      // Price is always recalculated on the server.
      const pricingResult = everOrder?.result ??
        pricing.computePricing(
          buildPricingParams(req.body)
        );

      if (req.body.diamondColour && pricingResult?.prod) pricingResult.prod={...pricingResult.prod,name:pricingResult.prod.name+' — Coloured lab diamond: '+req.body.diamondColour};
      if (req.body.necklaceLength && pricingResult?.prod) pricingResult.prod={...pricingResult.prod,name:pricingResult.prod.name+' � '+req.body.necklaceLength+' inch necklace'};
      if (req.body.braceletSize && pricingResult?.prod) {const [width,length]=req.body.braceletSize.split('|');pricingResult.prod={...pricingResult.prod,name:pricingResult.prod.name+' — Bracelet '+width+' mm width × '+length+' inch length'};}
      if (!pricingResult) {

        return res.status(400).json({
          error:
            'Invalid product or configuration'
        });
      }

      if (pricingResult.priceOnRequest) {

        return res.status(400).json({
          error:
            'This item is priced on request and cannot be paid online.'
        });
      }

      // Use the validated payment choice, defaulting to full payment.
      const paymentPercentage = pricingResult.fixedPrice ? 100 : Number(req.body.paymentPercentage ?? 100);
      let charges;
      try { charges=deliveryPricing(Number(pricingResult.finalTotal),req.body.deliveryDestination); }
      catch (error) { return res.status(400).json({error:error.message}); }
      const fullAmount = charges.total;
      if (req.body.deliveryDestination && req.body.collection === 'silver' && Number(req.body.expectedTotal) !== fullAmount) {
        return res.status(409).json({error:'The price has changed. Please review your order total.'});
      }
      const amount = Math.round(fullAmount * (paymentPercentage / 100) * 100) / 100;

      if (
        !Number.isFinite(amount) ||
        amount <= 0
      ) {

        return res.status(400).json({
          error: 'Invalid order amount'
        });
      }

      const merchantOrderId =
        generateMerchantOrderId();

      const isDeposit = paymentPercentage < 100;
      const paymentTypeLabel = isDeposit ? `Deposit (${paymentPercentage}%)` : 'Full Payment';

      const paymentLinkData = {

        amount,

        currency: 'GBP',

        reusable: false,

        title:
          `Victoria Diamonds — ${pricingResult.prod.name} — ${paymentTypeLabel}`,

        description:
          `${paymentTypeLabel} for order ${merchantOrderId}`,

        reference:
          merchantOrderId,

        metadata: {
          ...(everOrder ? {engraving: pricingResult.everSpecs.find(([k]) => k === 'Engraving')?.[1] || ''} : {}),

          merchant_order_id:
            merchantOrderId,

          collection:
            String(req.body.collection),

          diamond_colour: String(req.body.diamondColour || ''),
          diamond_intensity: String(req.body.diamondIntensity || ''),

          product_id:
            String(req.body.productId),

          product_name:
            String(pricingResult.prod.name),

          customer_email:
            customerEmail,

          bracelet_tier:
            String(
              req.body.braceletMetalTier ||
              pricingResult.braceletTierKey ||
              ''
            ),

          payment_percentage:
            String(paymentPercentage),

          is_deposit:
            String(isDeposit),

          delivery_destination: req.body.deliveryDestination || "",
          vat_amount: String(charges.vat),
          full_amount:
            String(fullAmount)
        },

        collectable_shopper_info: {

          message: false,

          phone_number: false,

          reference: false,

          shipping_address: Boolean(req.body.deliveryDestination),

          billing_address: false
        }
      };

      console.log(
        '[PaymentLink] Creating link:',
        {
          environment:
            IS_PRODUCTION
              ? 'production'
              : 'sandbox',

          merchantOrderId,

          amount,

          fullAmount,

          paymentPercentage,

          currency: 'GBP',

          customerEmail,

          product:
            pricingResult.prod.name
        }
      );

      // Create Airwallex Payment Link
      const paymentLink =
        await airwallexRequest(
          'post',
          '/api/v1/pa/payment_links/create',
          paymentLinkData
        );

      const paymentLinkId =
        paymentLink?.id;

      const paymentLinkUrl =
        paymentLink?.url;

      if (
        !paymentLinkId ||
        !paymentLinkUrl
      ) {

        console.error(
          '[PaymentLink] Unexpected create response:',
          paymentLink
        );

        throw new Error(
          'Airwallex did not return a valid payment link'
        );
      }

      console.log(
        '[PaymentLink] Link created successfully:',
        paymentLinkId
      );

      // Ask Airwallex to email
      // the secure payment link directly
      // to the shopper.
      await airwallexRequest(
        'post',

        `/api/v1/pa/payment_links/${encodeURIComponent(
          paymentLinkId
        )}/notify_shopper`,

        {
          shopper_email:
            customerEmail
        }
      );

      console.log(
        '[PaymentLink] Shopper notification sent:',
        customerEmail
      );

      storeOrder(
        merchantOrderId,
        {

          paymentLinkId,

          paymentLinkUrl,
          ringSize: req.body.ringSize,
          diamondOrigin: req.body.diamondOrigin,

          amount,

          fullAmount,

          paymentPercentage,

          isDeposit,

          currency: 'GBP',

          customerName,

          customerEmail,

          product:
            pricingResult.prod,

          collection:
            req.body.collection,

          pricing:
            pricingResult
        }
      );

      return res.status(200).json({

        success: true,

        paymentLinkId,

        merchantOrderId,

        amount,

        fullAmount,

        paymentPercentage,

        isDeposit,

        currency: 'GBP',

        message:
          isDeposit
            ? `Deposit payment link (${paymentPercentage}%) sent successfully.`
            : 'Payment link sent successfully.'
      });

    } catch (error) {

      const details =
        safeAirwallexError(error);

      console.error(
        '[PaymentLink] FAILED:',
        {

          status:
            details.status,

          code:
            details.code,

          message:
            details.message
        }
      );

      // Never expose credentials,
      // access tokens or internal
      // configuration to the browser.

      if (details.status === 401) {

        return res.status(502).json({
          error:
            'Payment provider authentication failed. Please contact Victoria Diamonds.'
        });
      }

      if (details.status === 403) {

        return res.status(502).json({
          error:
            'Payment provider access is not enabled for this API key. Please contact Victoria Diamonds.'
        });
      }

      if (
        details.status &&
        details.status >= 400 &&
        details.status < 500
      ) {

        return res.status(400).json({
          error:
            details.message ||
            'The payment link could not be created.'
        });
      }

      return res.status(500).json({
        error:
          'Unable to create the payment link right now. Please try again.'
      });
    }
  }
);

// =========================
// AIRWALLEX WEBHOOK
// =========================

app.post(
  '/airwallex/webhook',
  async (req, res) => {

    try {

      const signature =
        req.headers['x-signature'];

      const timestamp =
        req.headers['x-timestamp'];

      if (!AIRWALLEX_WEBHOOK_SECRET) {
        return res.status(503).json({ error: 'Webhook verification is not configured.' });
      }
      if (AIRWALLEX_WEBHOOK_SECRET) {

        if (
          !verifyWebhookSignature(
            req.rawBody,
            timestamp,
            signature
          )
        ) {

          console.warn(
            '[Webhook] Invalid Airwallex signature'
          );

          return res.status(401).json({
            error:
              'Invalid signature'
          });
        }
      }

      const event =
        req.body || {};

      const eventType =
        event.type || 'unknown';

      const object =
        event.data?.object ||
        event.data ||
        {};

      const paymentIntentId =
        object.id || null;

      const merchantOrderId =
        object.merchant_order_id ||
        object.reference ||
        null;

      console.log(
        '[Webhook] Received:',
        {

          eventType,

          merchantOrderId,

          paymentIntentId
        }
      );

      if (
        merchantOrderId &&
        orders.has(merchantOrderId)
      ) {

        if (
          eventType ===
          'payment_intent.succeeded'
        ) {

          updateOrderStatus(
            merchantOrderId,
            'PAID',
            paymentIntentId
          );

        } else if (
          eventType ===
          'payment_intent.failed'
        ) {

          updateOrderStatus(
            merchantOrderId,
            'FAILED',
            paymentIntentId
          );

        } else if (
          eventType ===
          'payment_intent.canceled'
        ) {

          updateOrderStatus(
            merchantOrderId,
            'CANCELED',
            paymentIntentId
          );
        }

      } else if (merchantOrderId) {

        // Render can restart/sleep,
        // so in-memory orders may disappear.
        // Still acknowledge webhook.

        console.warn(
          '[Webhook] Order not present in memory:',
          merchantOrderId
        );
      }

      return res.status(200).json({
        received: true
      });

    } catch (error) {

      console.error(
        '[Webhook] Processing failed:',
        error.message
      );

      return res.status(500).json({
        error:
          'Webhook processing failed'
      });
    }
  }
);

// =========================
// RECEIPT HELPERS
// =========================

function formatCurrency(value) {
  const rounded = Math.round((Number(value) || 0) * 100) / 100;
  return '£' + rounded.toLocaleString('en-GB', {
    minimumFractionDigits: Number.isInteger(rounded) ? 0 : 2,
    maximumFractionDigits: 2
  });
}

function formatCurrencyDecimal(value) {
  const rounded = Math.round(Number(value) * 100) / 100;
  return '£' + rounded.toLocaleString(undefined, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  });
}

function getCollectionDisplayName(collection) {
  const names = {
    ever: 'EVER Life Diamonds',
    halo: 'Halo Ring Collection',
    tennis: 'Tennis Collection',
    dailySparkle: 'Daily Sparkle',
    occasionWear: 'High Note',
    foreverBond: 'Forever Bond',
    singleLady: 'Aura',
    mens: "Men's Collection"
  };
  return names[collection] || collection;
}

function getTierDisplayName(tierKey) {
  const tiers = {
    essential: 'Essential',
    signature: 'Signature',
    atelier: 'Atelier',
    premium: 'Premium',
    supreme: 'Supreme',
    essentials: 'Essentials'
  };
  return tiers[tierKey] || tierKey;
}

const saleTerms = [
  [
    "The atelier",
    "Victoria Diamonds Limited, registration 80917544, commissions bespoke jewellery. Contact info@victoria-diamonds.com or +44 7594 442577. Registered office: Unit 1801, 18/F, OfficePlus @ Wan Chai, 303 Hennessy Road, Wan Chai, Hong Kong."
  ],
  [
    "Your commission",
    "Your order is the piece described in the approved design and written quotation. The design may include sketches, CAD drawings, measurements and stone details. The deposit is the initial payment towards the order total."
  ],
  [
    "Appointments",
    "Consultations are by appointment. Any fee is confirmed when booking and credited towards the commission if you proceed."
  ],
  [
    "Design and quotation",
    "Quotes are valid for 30 days. Confirm the initial design, dimensions, ring size, centre stone specifications and quote in writing before paying the deposit. Handmade details may vary slightly. We seek written approval for material changes."
  ],
  [
    "Payment schedule, deposit and methods",
    "For bespoke ring commissions, the 50% deposit is non-refundable once paid. It reserves the selected stone and starts CAD modelling that day. Pay by Visa or Mastercard via our secure payment link. The remaining 50% is payable when the finished ring is physically handed to you. Your statutory rights are unaffected."
  ],
  [
    "Stone and design approval",
    "We share multiple CAD rounds and the official IGI report for the reserved diamond on bespoke IGI commissions. Crafting begins after final written approval. Confirm the report number and stone details before setting. Agree any later change, revised quote and timing in writing."
  ],
  [
    "Delivery and handover",
    "The bespoke quote includes operating costs, delivery and full transit insurance through in-person handover. Nothing further is due on delivery beyond the agreed balance. We arrange the handover with you and advise of changes to the estimated timing."
  ],
  [
    "Design rights",
    "Unless otherwise agreed in writing, atelier sketches and CAD files remain the property of Victoria Diamonds. Tell us before delivery if you would like your commission excluded from portfolio photographs."
  ],
  [
    "Resizing and returns",
    "Bespoke pieces made to your design, ring size and stone specifications cannot be returned for a change of mind. Our Hatton Garden workshop offers repairs and resizing starting at £130. We offer one complimentary resizing within six months of handover and a 12-month workmanship warranty from handover. Rights for faulty or misdescribed goods are unaffected. Eligible in-stock pieces retain our 30-day returns policy."
  ],
  [
    "Faults and aftercare",
    "Contact the atelier if the piece appears faulty or differs from the approved specification. The 12-month workmanship warranty covers manufacturing defects. Wear, accidental damage and elective resizing or alterations are assessed separately. Statutory rights are unaffected."
  ],
  [
    "Liability",
    "Nothing in these terms excludes liability for fraud, death or personal injury caused by negligence, or any liability that cannot lawfully be limited. Your mandatory consumer protections continue to apply."
  ],
  [
    "Privacy",
    "We use contact, order and payment information to fulfil your commission and communicate with you. Marketing requires your consent. See the website privacy policy for details."
  ],
  [
    "Complaints",
    "Email info@victoria-diamonds.com with your order reference, a description and photographs where relevant. We aim to resolve complaints within 14 days."
  ],
  [
    "Governing law",
    "The terms are governed by the laws of England and Wales, subject to any mandatory rights and jurisdiction protections that apply where you live."
  ],
  [
    "Applicable version",
    "The terms agreed when you place your deposit apply to your commission. Keep a copy of your quotation, approved specifications and receipt."
  ]
];
const returnsPolicyUrl = 'https://victoria-diamonds.com/returns-policy.html';

function receiptTermsHTML() {
  return '<section><h2>Sale terms</h2>' + saleTerms.map(([title, text], index) =>
    '<h3>' + (index + 1) + '. ' + title + '</h3><p>' + text + '</p>').join('') +
    '<p><a href="' + returnsPolicyUrl + '">Returns policy and full terms</a></p></section>';
}

function addReceiptTermsPage(doc) {
  doc.addPage();
  doc.fillColor('#786443').font('Helvetica').fontSize(10).text('VICTORIA DIAMONDS', 36, 32);
  doc.fillColor('#302b25').font('Times-Roman').fontSize(26).text('Terms of sale', 36, 55);
  let y = 105;
  saleTerms.forEach(([title, body], index) => {
    if (index === 8) y = 105;
    const x = index < 8 ? 36 : 307;
    doc.font('Helvetica-Bold').fontSize(10).text((index + 1) + '. ' + title, x, y, { width: 251 });
    doc.font('Helvetica').fontSize(9.4).text(body, x, doc.y + 2, { width: 251, lineGap: 1 });
    y = doc.y + 9;
  });
  doc.fontSize(9).text('Returns policy', 36, 775, {link: returnsPolicyUrl, underline: true});
}

function receiptSpecifications(order) {
  const pricing = order.pricing || {};
  if (order.collection === "ever") return pricing.everSpecs;
  const metal = pricing.metal || order.product.metal;
  const metals = { gold: 'Yellow gold', 'white-gold': 'White gold', 'rose-gold': 'Rose gold', platinum: 'Platinum', silver: 'Silver' };
  const purity = metal === 'silver' ? pricing.purity : null;
  const prefix = metal?.includes('gold') && pricing.karat ? pricing.karat + 'K ' : purity ? purity + ' ' : '';
  const entries = (pricing.entries || []).filter(e => Number(e.caratNum || e.carat) > 0);
  const stones = entries.length && entries.every(e => Number(e.caratNum || e.carat) < 1)
    ? [entries.reduce((sum,e)=>sum+Number(e.caratNum || e.carat)*e.qty,0).toFixed(2)+' ct total']
    : entries.map(e => [e.qty + ' × ' + (e.caratNum || e.carat) + ' ct', e.quality].filter(Boolean).join(' · '));
  return [['Metal', metal && prefix + (metals[metal] || metal)], ['Ring size', order.ringSize],
    ['Diamond origin', order.diamondOrigin], ['Stone specifications', stones.join('; ')]].filter(([, value]) => value);
}

function generateOrderReceiptHTML(order) {
  const { merchantOrderId, amount, fullAmount, paymentPercentage, isDeposit, currency, customerName, customerEmail, product, collection, pricing, createdAt } = order;
  const amountDue = amount;
  const depositLabel = isDeposit ? `Deposit (${paymentPercentage}%)` : 'Full Payment';
  
  const date = new Date(createdAt).toLocaleDateString('en-GB', {
    day: '2-digit', month: 'long', year: 'numeric'
  });

  return `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Order Receipt - ${merchantOrderId}</title>
  <style>
    * { box-sizing: border-box; }
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; margin: 0; padding: 20px; background: #f5f5f5; color: #333; }
    .receipt { max-width: 800px; margin: 0 auto; background: white; padding: 40px; border-radius: 8px; box-shadow: 0 2px 10px rgba(0,0,0,0.1); }
    .header { text-align: center; border-bottom: 2px solid #b8860b; padding-bottom: 20px; margin-bottom: 30px; }
    .logo { font-size: 28px; font-weight: 300; letter-spacing: 4px; color: #2c2c2c; margin-bottom: 8px; }
    .tagline { font-size: 14px; color: #888; letter-spacing: 2px; text-transform: uppercase; }
    .receipt-type { display: inline-block; background: ${isDeposit ? '#fff3e0' : '#e8f5e9'}; color: ${isDeposit ? '#e65100' : '#2e7d32'}; padding: 6px 16px; border-radius: 4px; font-size: 14px; font-weight: 600; margin-top: 16px; }
    .details-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 16px; margin-bottom: 30px; }
    .detail-item { background: #fafafa; padding: 16px; border-radius: 6px; border: 1px solid #eee; }
    .detail-label { font-size: 12px; color: #888; text-transform: uppercase; letter-spacing: 1px; margin-bottom: 4px; }
    .detail-value { font-size: 15px; color: #333; }
    .section-title { font-size: 16px; font-weight: 600; color: #2c2c2c; margin: 30px 0 16px; padding-bottom: 8px; border-bottom: 1px solid #eee; }
    table { width: 100%; border-collapse: collapse; margin-bottom: 20px; }
    th, td { padding: 12px; text-align: left; border-bottom: 1px solid #eee; font-size: 14px; }
    th { background: #fafafa; color: #888; font-weight: 600; font-size: 12px; text-transform: uppercase; letter-spacing: 1px; }
    .totals { background: #fafafa; padding: 20px; border-radius: 6px; border: 1px solid #eee; margin-top: 20px; }
    .total-row { display: flex; justify-content: space-between; padding: 8px 0; font-size: 15px; }
    .total-row.final { border-top: 2px solid #b8860b; margin-top: 12px; padding-top: 16px; font-size: 18px; font-weight: 600; color: #2c2c2c; }
    .total-row.deposit { color: #e65100; }
    .actions { text-align: center; margin-top: 30px; padding-top: 20px; border-top: 1px solid #eee; }
    .btn { display: inline-block; padding: 12px 24px; background: #b8860b; color: white; text-decoration: none; border-radius: 4px; font-weight: 500; margin: 0 8px; transition: background 0.2s; }
    .btn:hover { background: #9a7209; }
    .btn-secondary { background: #666; }
    .btn-secondary:hover { background: #555; }
    @media print { .actions { display: none; } body { background: white; } .receipt { box-shadow: none; padding: 0; } }
  </style>
</head>
<body>
  <div class="receipt">
    <div class="header">
      <div class="logo">VICTORIA DIAMONDS</div>
      <div class="tagline">Luxury Jewellery</div>
      <div class="receipt-type">ORDER RECEIPT — ${depositLabel}</div>
    </div>

    <div class="details-grid">
      <div class="detail-item">
        <div class="detail-label">Order Reference</div>
        <div class="detail-value">${merchantOrderId}</div>
      </div>
      <div class="detail-item">
        <div class="detail-label">Date</div>
        <div class="detail-value">${date}</div>
      </div>
      <div class="detail-item">
        <div class="detail-label">Customer</div>
        <div class="detail-value">${escapeHtml(customerName)}</div>
      </div>
      <div class="detail-item">
        <div class="detail-label">Email</div>
        <div class="detail-value">${escapeHtml(customerEmail)}</div>
      </div>
      <div class="detail-item">
        <div class="detail-label">Collection</div>
        <div class="detail-value">${escapeHtml(getCollectionDisplayName(collection))}</div>
      </div>
      <div class="detail-item">
        <div class="detail-label">Product</div>
        <div class="detail-value">${escapeHtml(product.name)}</div>
      </div>

    </div>

    <section><h2>Jewellery specifications</h2>${receiptSpecifications(order).map(([label,value]) => "<p><strong>" + label + "</strong> " + escapeHtml(String(value)) + "</p>").join("")}</section>
    <div class="totals">
      <h3 class="section-title" style="margin-top:0">Price Summary</h3>
      <div class="total-row final"><span>Order total</span><span>${formatCurrency(fullAmount)}</span></div>
      ${isDeposit ? `
      <div class="total-row"><span>Deposit due</span><span>${formatCurrency(amountDue)}</span></div>
      <div class="total-row"><span>Remaining balance</span><span>${formatCurrency(fullAmount - amountDue)}</span></div>
      ` : ''}
    </div>

    <div class="actions">
      <a href="?format=pdf" class="btn">Download PDF</a>
      <a href="/payment-receipt/${merchantOrderId}" class="btn btn-secondary">View Payment Receipt</a>
    </div>
  </div>
${receiptTermsHTML()}
</body>
</html>
  `;
}

function generatePaymentReceiptHTML(order) {
  const { merchantOrderId, amount, fullAmount, paymentPercentage, isDeposit, currency, customerName, customerEmail, product, collection, pricing, paymentIntentId, updatedAt, status, createdAt } = order;
  const isPaid = status === 'PAID';
  const depositLabel = isDeposit ? `Deposit (${paymentPercentage}%)` : 'Full Payment';
  
  const date = new Date(updatedAt || createdAt).toLocaleDateString('en-GB', {
    day: '2-digit', month: 'long', year: 'numeric'
  });

  return `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Payment Receipt - ${merchantOrderId}</title>
  <style>
    * { box-sizing: border-box; }
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; margin: 0; padding: 20px; background: #f5f5f5; color: #333; }
    .receipt { max-width: 800px; margin: 0 auto; background: white; padding: 40px; border-radius: 8px; box-shadow: 0 2px 10px rgba(0,0,0,0.1); }
    .header { text-align: center; border-bottom: 2px solid #b8860b; padding-bottom: 20px; margin-bottom: 30px; }
    .logo { font-size: 28px; font-weight: 300; letter-spacing: 4px; color: #2c2c2c; margin-bottom: 8px; }
    .tagline { font-size: 14px; color: #888; letter-spacing: 2px; text-transform: uppercase; }
    .status-badge { display: inline-block; background: ${isPaid ? '#e8f5e9' : '#fff3e0'}; color: ${isPaid ? '#2e7d32' : '#e65100'}; padding: 8px 20px; border-radius: 4px; font-size: 14px; font-weight: 600; margin-top: 16px; }
    .details-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 16px; margin-bottom: 30px; }
    .detail-item { background: #fafafa; padding: 16px; border-radius: 6px; border: 1px solid #eee; }
    .detail-label { font-size: 12px; color: #888; text-transform: uppercase; letter-spacing: 1px; margin-bottom: 4px; }
    .detail-value { font-size: 15px; color: #333; }
    .payment-details { background: ${isPaid ? '#e8f5e9' : '#fff8e1'}; border: 1px solid ${isPaid ? '#c8e6c9' : '#ffecb3'}; border-radius: 6px; padding: 24px; margin: 20px 0; }
    .payment-details h3 { margin-top: 0; color: ${isPaid ? '#2e7d32' : '#f57f17'}; }
    .payment-row { display: flex; justify-content: space-between; padding: 10px 0; border-bottom: 1px solid ${isPaid ? '#c8e6c9' : '#ffecb3'}; }
    .payment-row:last-child { border-bottom: none; }
    .payment-row.final { font-weight: 700; font-size: 18px; color: ${isPaid ? '#2e7d32' : '#e65100'}; }
    .actions { text-align: center; margin-top: 30px; padding-top: 20px; border-top: 1px solid #eee; }
    .btn { display: inline-block; padding: 12px 24px; background: #b8860b; color: white; text-decoration: none; border-radius: 4px; font-weight: 500; margin: 0 8px; }
    .btn:hover { background: #9a7209; }
    .btn-secondary { background: #666; }
    @media print { .actions { display: none; } body { background: white; } .receipt { box-shadow: none; padding: 0; } }
  </style>
</head>
<body>
  <div class="receipt">
    <div class="header">
      <div class="logo">VICTORIA DIAMONDS</div>
      <div class="tagline">Luxury Jewellery</div>
      <div class="status-badge">${isPaid ? 'PAYMENT CONFIRMED' : 'PAYMENT PENDING'}</div>
    </div>

    <div class="details-grid">
      <div class="detail-item">
        <div class="detail-label">Order Reference</div>
        <div class="detail-value">${merchantOrderId}</div>
      </div>
      <div class="detail-item">
        <div class="detail-label">Date</div>
        <div class="detail-value">${date}</div>
      </div>
      <div class="detail-item">
        <div class="detail-label">Customer</div>
        <div class="detail-value">${escapeHtml(customerName)}</div>
      </div>
      <div class="detail-item">
        <div class="detail-label">Email</div>
        <div class="detail-value">${escapeHtml(customerEmail)}</div>
      </div>
      <div class="detail-item">
        <div class="detail-label">Payment Type</div>
        <div class="detail-value">${depositLabel}</div>
      </div>
      <div class="detail-item">
        <div class="detail-label">Payment Intent</div>
        <div class="detail-value">${escapeHtml(paymentIntentId || 'N/A')}</div>
      </div>
      <div class="detail-item">
        <div class="detail-label">Collection</div>
        <div class="detail-value">${escapeHtml(getCollectionDisplayName(collection))}</div>
      </div>
      <div class="detail-item">
        <div class="detail-label">Product</div>
        <div class="detail-value">${escapeHtml(product.name)}</div>
      </div>
    </div>

    <section><h2>Jewellery specifications</h2>${receiptSpecifications(order).map(([label,value]) => "<p><strong>" + label + "</strong> " + escapeHtml(String(value)) + "</p>").join("")}</section>
    ${isPaid && !isDeposit ? "<p><strong>Warranty start date (handover)</strong>　" + escapeHtml(order.handoverDate || "________________") + " · 12 months from handover</p>" : ""}
    <div class="payment-details">
      <h3>Payment Summary</h3>
      <div class="payment-row">
        <span>Order Total</span>
        <span>${formatCurrency(fullAmount)}</span>
      </div>
      ${isDeposit ? `
      <div class="payment-row">
        <span>Remaining balance</span>
        <span>${formatCurrency(fullAmount - (isPaid ? amount : 0))}</span>
      </div>
      ` : ''}
      <div class="payment-row final">
        <span>${isPaid ? (isDeposit ? 'Deposit paid' : 'Amount paid') : (isDeposit ? 'Deposit due' : 'Amount due')}</span>
        <span>${formatCurrency(amount)}</span>
      </div>
    </div>

    <div class="actions">
      <a href="?format=pdf" class="btn">Download PDF</a>
      <a href="/order-receipt/${merchantOrderId}" class="btn btn-secondary">View Order Receipt</a>
    </div>
  </div>
${receiptTermsHTML()}
</body>
</html>
  `;
}

function generateReceiptPDF(order, res, payment) {
  const { merchantOrderId, fullAmount, amount, isDeposit, paymentPercentage, product } = order;
  const paid = payment && order.status === 'PAID';
  const doc = new PDFDocument({ margin: 42, size: 'A4' });
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', 'attachment; filename="' + (payment ? 'payment' : 'order') + '-receipt-' + merchantOrderId + '.pdf"');
  doc.pipe(res);
  doc.image(path.join(__dirname,'receipt-logo.png'), 467, 35, {width: 66});
  doc.fillColor('#786443').font('Helvetica').fontSize(11).text('VICTORIA DIAMONDS', 42, 46);
  doc.moveDown(1.2).fillColor('#302b25').font('Times-Roman').fontSize(30)
    .text(paid ? (isDeposit ? 'Deposit receipt' : 'Payment receipt') : 'Order summary');
  doc.font('Helvetica').fontSize(11).text(paid ? 'Payment received' : 'Awaiting payment');
  function row(label, value) {
    doc.font('Helvetica-Bold').fontSize(11).text(label + '   ', {continued: true});
    doc.font('Helvetica').text(String(value || '—')).moveDown(0.85);
  }
  function heading(text) {
    doc.moveDown(1.5).font('Times-Roman').fontSize(22).text(text).moveDown(0.4);
  }
  doc.moveTo(42,123).lineTo(552,123).strokeColor('#c6b391').stroke();
  doc.x = 42;
  doc.y = 151;
  row('Order reference', merchantOrderId);
  row('Date', new Date((payment && order.updatedAt) || order.createdAt).toLocaleDateString('en-GB'));
  row('Customer', order.customerName);
  if (order.customerEmail) row('Email', order.customerEmail);
  heading('Your jewellery');
  row('Product', product.name);
  if (order.collection) row('Collection', getCollectionDisplayName(order.collection));
  receiptSpecifications(order).forEach(([label, value]) => row(label, value));
  doc.moveDown();
  doc.moveTo(42,doc.y).lineTo(552,doc.y).strokeColor('#c6b391').stroke();
  heading('Payment breakdown');
  row('Order total', formatCurrency(fullAmount));
  row(isDeposit ? 'Deposit ' + (paid ? 'paid' : 'due') + ' (' + paymentPercentage + '%)' : (paid ? 'Amount paid' : 'Amount due'), formatCurrency(amount));
  if (isDeposit) row(paid ? 'Remaining balance' : 'Balance after deposit', formatCurrency(fullAmount - amount));
  if (paid && order.settlementPayments) {
    for (const entry of order.settlementPayments) row(entry.label, formatCurrency(entry.amount));
  }
  if (paid && !isDeposit) {
    heading('Workmanship warranty');
    row('Warranty start date (handover)', order.handoverDate || '________________');
    doc.fontSize(9).text('12 months from physical handover. Record the date when the piece is delivered.');
  }
  if (doc.y < 730) {
    doc.moveTo(42,749).lineTo(552,749).strokeColor('#c6b391').stroke();
    doc.font('Helvetica').fontSize(10).fillColor('#786443')
      .text('Victoria Diamonds Limited  |  info@victoria-diamonds.com', 42, 764);
  }
  addReceiptTermsPage(doc);
  doc.end();
}

// RECEIPT ROUTES
// =========================

// Order Receipt (before payment)
app.get('/order-receipt/:merchantOrderId', (req, res) => {
  const order = orders.get(req.params.merchantOrderId);
  
  if (!order) {
    return res.status(404).send('Order not found');
  }

  const format = req.query.format || 'html';
  
  if (format === 'pdf') {
    return generateReceiptPDF(order, res, false);
  }

  res.send(generateOrderReceiptHTML(order));
});

// Payment Receipt (after payment)
app.get('/payment-receipt/:merchantOrderId', (req, res) => {
  const order = orders.get(req.params.merchantOrderId);
  
  if (!order) {
    return res.status(404).send('Order not found');
  }

  const format = req.query.format || 'html';
  
  if (format === 'pdf') {
    return generateReceiptPDF(order, res, true);
  }

  res.send(generatePaymentReceiptHTML(order));
});

// Test endpoint: Create mock order for receipt testing
app.post('/test/create-mock-order', (req, res) => {
  if (process.env.NODE_ENV !== 'test') return res.sendStatus(404);
  const {
    customerName = 'John Smith',
    customerEmail = 'john@example.com',
    productName = 'Solenne Ring',
    collection = 'dailySparkle',
    metal = 'gold',
    karat = 18,
    fullAmount = 3000,
    paymentPercentage = 50,
    status = 'PAID'
  } = req.body;

  const merchantOrderId = generateMerchantOrderId();
  const isDeposit = paymentPercentage < 100;
  const amount = Math.round(fullAmount * (paymentPercentage / 100));
  const depositLabel = isDeposit ? `Deposit (${paymentPercentage}%)` : 'Full Payment';
  
  const mockOrder = {
    merchantOrderId,
    amount,
    fullAmount,
    paymentPercentage,
    isDeposit,
    currency: 'GBP',
    customerName,
    customerEmail,
    product: {
      name: productName,
      type: 'ring',
      metal
    },
    collection,
    pricing: {
      designComplexityFee: 1125,
      diamondPrice: 1500,
      designFee: 0,
      subtotal: 2625,
      profitPct: 0,
      profitAmount: 0,
      discount: 0,
      discountAmount: 0,
      finalTotal: fullAmount,
      entries: [
        { quality: 'luxe', carat: '1.00', caratNum: 1, qty: 1, price: 594, unpriced: false, total: 594 },
        { quality: 'select', carat: '0.50', caratNum: 0.5, qty: 2, price: 150, unpriced: false, total: 300 },
        { quality: 'luxe', carat: '0.25', caratNum: 0.25, qty: 4, price: 149, unpriced: false, total: 596 },
        { quality: 'select', carat: '0', caratNum: 0, qty: 1, price: 0, unpriced: false, total: 0 }
      ],
      karat,
      braceletTier: null
    },
    paymentIntentId: status === 'PAID' ? 'pi_test_12345' : null,
    status,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };
  
  orders.set(merchantOrderId, mockOrder);
  
  res.json({
    success: true,
    merchantOrderId,
    orderReceiptUrl: `/order-receipt/${merchantOrderId}`,
    paymentReceiptUrl: `/payment-receipt/${merchantOrderId}`
  });
});

app.use((error, req, res, next) => {
  if (res.headersSent) return next(error);
  const status = [400, 413, 415].includes(error.status) ? error.status : 500;
  res.status(status).json({ error: status === 413 ? 'Request is too large.' : status === 415 ? 'Unsupported request encoding.' : status === 400 ? 'Invalid request body.' : 'The request could not be completed.' });
});

// =========================
// START SERVER
// =========================

const port =
  process.env.PORT || 3000;

if (typeof module !== 'undefined' && require.main === module) app.listen(
  port,
  '0.0.0.0',
  () => {

    console.log(
      `Victoria Diamonds calculator server running on port ${port}`
    );

    console.log(
      `[Airwallex] Environment: ${
        IS_PRODUCTION
          ? 'production'
          : 'sandbox'
      }`
    );
  }
);

if (typeof module !== 'undefined') {
  module.exports = app;
  module.exports.generateReceiptPDF = generateReceiptPDF;
}
