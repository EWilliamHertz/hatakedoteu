require("dotenv").config();
const crypto = require("crypto");
const path = require("path");
const fs = require("fs");
const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const compression = require("compression");
const Database = require("better-sqlite3");
const Stripe = require("stripe");

const PORT = Number(process.env.PORT || 8090);
const stripe = process.env.STRIPE_SECRET_KEY
  ? new Stripe(process.env.STRIPE_SECRET_KEY)
  : null;
const STRIPE_WEBHOOK_SECRET = process.env.STRIPE_WEBHOOK_SECRET || "";
const DB_PATH =
  process.env.TCGCSV_DB_PATH ||
  path.join(__dirname, "..", "data", "tcgcsv.db");
const KEYS_DB_PATH =
  process.env.KEYS_DB_PATH ||
  path.join(__dirname, "..", "data", "keys.db");
const DIST_DIR = path.join(__dirname, "..", "dist");

const MULTIVERSE_PORTALS = [
  {
    id: "b2b-shop",
    name: "Hatake B2B Wholesale",
    domain: "www.b2b.hatake.shop",
    url: "https://www.b2b.hatake.shop",
    universe: "Hatake",
    badge: "B2B Wholesale",
    description:
      "Bulk distribution, sealed case allocations, and trade pricing for collectibles retailers.",
  },
  {
    id: "hatake-shop",
    name: "Hatake Retail Shop",
    domain: "www.hatake.shop",
    url: "https://www.hatake.shop",
    universe: "Hatake",
    badge: "D2C Storefront",
    description:
      "Direct-to-collector TCG singles, sealed boxes, and curated hobby merchandise.",
  },
  {
    id: "hatake-social",
    name: "Hatake Social",
    domain: "www.hatake.social",
    url: "https://www.hatake.social",
    universe: "Hatake",
    badge: "Community",
    description:
      "Collector profiles, decklists, trade binders, and community discussions.",
  },
  {
    id: "glimmerfall-tcg",
    name: "GlimmerFall TCG",
    domain: "www.GlimmerFallTCG.com",
    url: "https://www.GlimmerFallTCG.com",
    universe: "Glimmerfall",
    badge: "Official TCG",
    description:
      "Official GlimmerFall Trading Card Game portal, card database, lore, and set releases.",
  },
  {
    id: "glimmerfall-online",
    name: "GlimmerFall Online",
    domain: "www.GlimmerFall.online",
    url: "https://www.GlimmerFall.online",
    universe: "Glimmerfall",
    badge: "MMORPG",
    description:
      "Play GlimmerFall online, build competitive decks, and join live tournaments.",
  },
  {
    id: "glimmerfall-manga",
    name: "GlimmerFall Manga",
    domain: "www.manga.GlimmerFall.online",
    url: "https://www.manga.GlimmerFall.online",
    universe: "Glimmerfall",
    badge: "Manga & Lore",
    description:
      "Read the serialized GlimmerFall manga chapters and explore the story universe.",
  },
];

const CONTACTS = [
  {
    name: "Stefan",
    email: "stefan@hatake.eu",
    role: "Platform & B2B Partnerships",
  },
  {
    name: "Patricia",
    email: "patricia@hatake.eu",
    role: "Operations & Retailer Onboarding",
  },
];

let db = null;
function getDb() {
  if (!db && fs.existsSync(DB_PATH)) {
    db = new Database(DB_PATH, { readonly: true, fileMustExist: true });
    db.pragma("busy_timeout = 5000");
  }
  return db;
}

fs.mkdirSync(path.dirname(KEYS_DB_PATH), { recursive: true });
const keysDb = new Database(KEYS_DB_PATH);
keysDb.pragma("journal_mode = WAL");
keysDb.exec(`
  CREATE TABLE IF NOT EXISTS api_keys (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    api_key TEXT UNIQUE NOT NULL,
    shop_name TEXT NOT NULL,
    uid TEXT,
    email TEXT,
    tier TEXT NOT NULL DEFAULT 'pro',
    status TEXT NOT NULL DEFAULT 'active',
    stripe_customer_id TEXT,
    stripe_subscription_id TEXT,
    requests_count INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL,
    last_used_at TEXT
  );

  CREATE TABLE IF NOT EXISTS b2b_plans (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    share_id TEXT UNIQUE NOT NULL,
    uid TEXT NOT NULL,
    email TEXT,
    plan_name TEXT NOT NULL,
    payload_json TEXT NOT NULL,
    result_json TEXT NOT NULL,
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS b2b_ledger (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    uid TEXT NOT NULL,
    email TEXT,
    entry_date TEXT NOT NULL,
    reference TEXT NOT NULL,
    category TEXT NOT NULL DEFAULT 'TCG & Merchandise',
    merchandise_value REAL NOT NULL DEFAULT 0,
    freight_duty REAL NOT NULL DEFAULT 0,
    vat_amount REAL NOT NULL DEFAULT 0,
    expected_revenue REAL NOT NULL DEFAULT 0,
    brutto_profit REAL NOT NULL DEFAULT 0,
    net_profit REAL NOT NULL DEFAULT 0,
    status TEXT NOT NULL DEFAULT 'In Transit',
    created_at TEXT NOT NULL
  );
`);

// Ensure new columns exist if upgrading an existing keys.db
for (const col of [
  "ALTER TABLE api_keys ADD COLUMN uid TEXT",
  "ALTER TABLE api_keys ADD COLUMN email TEXT",
  "ALTER TABLE api_keys ADD COLUMN status TEXT NOT NULL DEFAULT 'active'",
  "ALTER TABLE api_keys ADD COLUMN stripe_customer_id TEXT",
  "ALTER TABLE api_keys ADD COLUMN stripe_subscription_id TEXT",
]) {
  try {
    keysDb.exec(col);
  } catch {
    // column already exists
  }
}

function provisionProKey({ uid, email, shopName, stripeCustomerId, stripeSubscriptionId }) {
  if (stripeSubscriptionId) {
    const existing = keysDb
      .prepare("SELECT * FROM api_keys WHERE stripe_subscription_id = ?")
      .get(stripeSubscriptionId);
    if (existing) return existing;
  }
  const randomHex = crypto.randomBytes(14).toString("hex");
  const apiKey = `hk_live_${randomHex}`;
  const createdAt = new Date().toISOString();
  keysDb
    .prepare(
      `INSERT INTO api_keys (api_key, shop_name, uid, email, tier, status, stripe_customer_id, stripe_subscription_id, requests_count, created_at)
       VALUES (?, ?, ?, ?, 'pro', 'active', ?, ?, 0, ?)`
    )
    .run(
      apiKey,
      shopName || email || "Hatake Pro Shop",
      uid || null,
      email || null,
      stripeCustomerId || null,
      stripeSubscriptionId || null,
      createdAt
    );
  return keysDb.prepare("SELECT * FROM api_keys WHERE api_key = ?").get(apiKey);
}

const existingKeyCount = keysDb.prepare("SELECT COUNT(*) AS c FROM api_keys").get().c;
if (existingKeyCount === 0) {
  keysDb
    .prepare(
      "INSERT INTO api_keys (api_key, shop_name, tier, status, requests_count, created_at) VALUES (?, ?, 'sandbox', 'active', 0, ?)"
    )
    .run("hk_live_hatake_demo_2026", "Hatake Demo Shop", new Date().toISOString());
}

const app = express();
app.use(
  helmet({
    contentSecurityPolicy: false,
  })
);
app.use(cors());
app.use(compression());

// Stripe Webhook MUST receive raw body before express.json()
app.post(
  "/api/v1/billing/webhook",
  express.raw({ type: "application/json" }),
  (req, res) => {
    if (!stripe) return res.status(500).json({ error: "Stripe not configured" });
    let event;
    try {
      const sig = req.headers["stripe-signature"];
      event = STRIPE_WEBHOOK_SECRET
        ? stripe.webhooks.constructEvent(req.body, sig, STRIPE_WEBHOOK_SECRET)
        : JSON.parse(req.body.toString("utf8"));
    } catch (err) {
      return res.status(400).send(`Webhook Error: ${err.message}`);
    }

    if (event.type === "checkout.session.completed") {
      const session = event.data.object;
      const meta = session.metadata || {};
      provisionProKey({
        uid: meta.uid,
        email: meta.email || session.customer_details?.email,
        shopName: meta.shopName || "Hatake Pro Shop",
        stripeCustomerId: session.customer,
        stripeSubscriptionId: session.subscription,
      });
    } else if (event.type === "customer.subscription.deleted") {
      const sub = event.data.object;
      keysDb
        .prepare("UPDATE api_keys SET status = 'canceled' WHERE stripe_subscription_id = ?")
        .run(sub.id);
    }

    res.json({ received: true });
  }
);

app.use(express.json({ limit: "2mb" }));

// API key tracking middleware for /api/v1
app.use("/api/v1", (req, res, next) => {
  const apiKey = req.header("X-API-Key") || "";
  res.setHeader("X-Hatake-Platform", "https://hatake.eu");
  if (apiKey) {
    const row = keysDb
      .prepare("SELECT id, tier, requests_count FROM api_keys WHERE api_key = ?")
      .get(apiKey);
    if (row) {
      keysDb
        .prepare(
          "UPDATE api_keys SET requests_count = requests_count + 1, last_used_at = ? WHERE id = ?"
        )
        .run(new Date().toISOString(), row.id);
      res.setHeader("X-Hatake-Key-Tier", row.tier);
      res.setHeader("X-Hatake-Requests-Used", String(row.requests_count + 1));
    } else {
      res.setHeader("X-Hatake-Key-Tier", "public");
    }
  } else {
    res.setHeader("X-Hatake-Key-Tier", "public");
  }
  next();
});

app.get("/api/v1/keys", (req, res) => {
  const uid = (req.query.uid || "").trim();
  const rows = uid
    ? keysDb
        .prepare(
          "SELECT id, api_key AS apiKey, shop_name AS shopName, uid, email, tier, status, requests_count AS requestsCount, created_at AS createdAt, last_used_at AS lastUsedAt FROM api_keys WHERE uid = ? OR tier = 'sandbox' ORDER BY id DESC LIMIT 20"
        )
        .all(uid)
    : keysDb
        .prepare(
          "SELECT id, api_key AS apiKey, shop_name AS shopName, uid, email, tier, status, requests_count AS requestsCount, created_at AS createdAt, last_used_at AS lastUsedAt FROM api_keys ORDER BY id DESC LIMIT 20"
        )
        .all();
  res.json({ results: rows });
});

app.post("/api/v1/billing/checkout", async (req, res) => {
  if (!stripe) {
    return res.status(500).json({ error: "Stripe is not configured on the server" });
  }
  try {
    const { uid, email, shopName, returnUrl } = req.body || {};
    if (!uid || !email) {
      return res.status(400).json({ error: "Sign in first before subscribing." });
    }
    const origin =
      returnUrl ||
      `${req.protocol}://${req.get("host")}`;

    const session = await stripe.checkout.sessions.create({
      mode: "subscription",
      allowed_payment_method_types: ["card"],
      customer_email: email,
      line_items: [
        {
          price_data: {
            currency: "usd",
            unit_amount: 690, // $6.90 / month
            recurring: { interval: "month" },
            product_data: {
              name: "Hatake.eu Catalog & Market-Pricing API (Pro)",
              description:
                "Full access to 336,000+ TCG SKUs, daily market pricing, bulk SKU matching & webhook sync.",
            },
          },
          quantity: 1,
        },
      ],
      metadata: {
        uid: String(uid),
        email: String(email),
        shopName: String(shopName || "Hatake Pro Shop"),
      },
      success_url: `${origin}/?checkout=success&session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${origin}/?checkout=canceled`,
    });

    res.json({ url: session.url, sessionId: session.id });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post("/api/v1/billing/verify-session", async (req, res) => {
  if (!stripe) {
    return res.status(500).json({ error: "Stripe is not configured" });
  }
  try {
    const { sessionId } = req.body || {};
    if (!sessionId) {
      return res.status(400).json({ error: "Missing sessionId" });
    }
    const session = await stripe.checkout.sessions.retrieve(sessionId);
    if (session.payment_status !== "paid" && session.status !== "complete") {
      return res.status(402).json({ error: "Payment not completed yet." });
    }
    const meta = session.metadata || {};
    const record = provisionProKey({
      uid: meta.uid,
      email: meta.email || session.customer_details?.email,
      shopName: meta.shopName || "Hatake Pro Shop",
      stripeCustomerId: session.customer,
      stripeSubscriptionId: session.subscription,
    });
    res.json({
      ok: true,
      apiKey: record.api_key,
      shopName: record.shop_name,
      tier: record.tier,
      status: record.status,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post("/api/v1/keys", (req, res) => {
  const shopName = String(req.body?.shopName || "").trim() || "Collectibles Shop";
  const randomHex = crypto.randomBytes(12).toString("hex");
  const apiKey = `hk_live_${randomHex}`;
  const createdAt = new Date().toISOString();
  keysDb
    .prepare(
      "INSERT INTO api_keys (api_key, shop_name, tier, requests_count, created_at) VALUES (?, ?, 'pro', 0, ?)"
    )
    .run(apiKey, shopName, createdAt);
  res.status(201).json({
    apiKey,
    shopName,
    tier: "pro",
    requestsCount: 0,
    createdAt,
  });
});

app.get("/api/v1/health", (_req, res) => {
  const conn = getDb();
  if (!conn) {
    return res.json({
      ok: true,
      dbReady: false,
      message: "Database not yet initialized. Run sync/sync_tcgcsv.py.",
    });
  }
  const counts = {
    categories: conn.prepare("SELECT COUNT(*) AS c FROM categories").get().c,
    groups: conn.prepare("SELECT COUNT(*) AS c FROM groups").get().c,
    products: conn.prepare("SELECT COUNT(*) AS c FROM products").get().c,
    prices: conn.prepare("SELECT COUNT(*) AS c FROM prices").get().c,
  };
  const lastSync = conn
    .prepare(
      "SELECT id, started_at, finished_at, status, categories_synced, groups_synced, products_synced, prices_synced FROM sync_logs ORDER BY id DESC LIMIT 1"
    )
    .get();
  return res.json({
    ok: true,
    dbReady: true,
    platform: "https://hatake.eu",
    counts,
    lastSync: lastSync || null,
  });
});

app.get("/api/v1/portal", (_req, res) => {
  res.json({
    platform: "https://hatake.eu",
    title: "Hatake & Glimmerfall Multiverse Portal",
    portals: MULTIVERSE_PORTALS,
    contacts: CONTACTS,
  });
});

app.get("/api/v1/catalog/categories", (req, res) => {
  const conn = getDb();
  if (!conn) return res.status(503).json({ error: "Catalog database not ready" });
  const onlySynced = req.query.synced === "true";
  const rows = conn
    .prepare(
      `
      SELECT
        c.category_id AS categoryId,
        c.name,
        c.display_name AS displayName,
        c.popularity,
        c.modified_on AS modifiedOn,
        (SELECT COUNT(*) FROM groups g WHERE g.category_id = c.category_id) AS groupCount,
        (SELECT COUNT(*) FROM products p WHERE p.category_id = c.category_id) AS productCount
      FROM categories c
      ${onlySynced ? "WHERE EXISTS (SELECT 1 FROM products p WHERE p.category_id = c.category_id)" : ""}
      ORDER BY productCount DESC, c.popularity DESC
    `
    )
    .all();
  res.json({ total: rows.length, results: rows });
});

app.get("/api/v1/catalog/groups", (req, res) => {
  const conn = getDb();
  if (!conn) return res.status(503).json({ error: "Catalog database not ready" });
  const categoryId = req.query.categoryId ? Number(req.query.categoryId) : null;
  const q = (req.query.q || "").trim();
  const limit = Math.min(Number(req.query.limit || 100), 500);

  const conditions = [];
  const params = [];
  if (categoryId) {
    conditions.push("g.category_id = ?");
    params.push(categoryId);
  }
  if (q) {
    conditions.push("(g.name LIKE ? OR g.abbreviation LIKE ?)");
    params.push(`%${q}%`, `%${q}%`);
  }
  const where = conditions.length ? `WHERE ${conditions.join(" AND ")}` : "";
  const rows = conn
    .prepare(
      `
      SELECT
        g.group_id AS groupId,
        g.category_id AS categoryId,
        g.name,
        g.abbreviation,
        g.published_on AS publishedOn,
        (SELECT COUNT(*) FROM products p WHERE p.group_id = g.group_id) AS productCount
      FROM groups g
      ${where}
      ORDER BY g.published_on DESC, g.group_id DESC
      LIMIT ?
    `
    )
    .all(...params, limit);
  res.json({ total: rows.length, results: rows });
});

function extractExtendedAttr(extendedJson, attrName) {
  if (!extendedJson) return null;
  try {
    const arr = JSON.parse(extendedJson);
    const found = arr.find((item) => item && item.name === attrName);
    return found && found.value != null && String(found.value).trim() !== ""
      ? String(found.value).trim()
      : null;
  } catch {
    return null;
  }
}

app.get("/api/v1/catalog/products", (req, res) => {
  const conn = getDb();
  if (!conn) return res.status(503).json({ error: "Catalog database not ready" });

  const q = (req.query.q || "").trim();
  const categoryId = req.query.categoryId ? Number(req.query.categoryId) : null;
  const groupId = req.query.groupId ? Number(req.query.groupId) : null;
  const expansion = (req.query.expansion || "").trim();
  const collectorNumber = (req.query.collectorNumber || "").trim();
  const productKind = (req.query.productKind || "").trim().toLowerCase();
  const sealedType = (req.query.sealedType || "").trim();
  const cardType = (req.query.cardType || "").trim();
  const color = (req.query.color || "").trim();
  const rarity = (req.query.rarity || "").trim();
  const sort = req.query.sort || "market_desc";
  const limit = Math.min(Math.max(Number(req.query.limit || 24), 1), 100);
  const page = req.query.page ? Math.max(Number(req.query.page), 1) : null;
  const offset = page ? (page - 1) * limit : Math.max(Number(req.query.offset || 0), 0);

  const sealedExpr = `((p.name LIKE '%Booster%' OR p.name LIKE '%Box%' OR p.name LIKE '%Pack%' OR p.name LIKE '%Deck%' OR p.name LIKE '%Bundle%' OR p.name LIKE '%Case%' OR p.name LIKE '%Display%' OR p.name LIKE '%Tin%' OR p.name LIKE '%Collection%' OR p.name LIKE '%Kit%' OR p.name LIKE '%Prerelease%' OR p.name LIKE '%Pre-Release%') AND p.extended_json NOT LIKE '%"Rarity"%')`;

  const conditions = [];
  const params = [];
  if (categoryId) {
    conditions.push("p.category_id = ?");
    params.push(categoryId);
  }
  if (groupId) {
    conditions.push("p.group_id = ?");
    params.push(groupId);
  }
  if (productKind === "sealed") {
    conditions.push(sealedExpr);
  } else if (productKind === "singles") {
    conditions.push(`NOT ${sealedExpr}`);
  }
  if (sealedType) {
    conditions.push("p.name LIKE ?");
    params.push(`%${sealedType}%`);
  }
  if (q) {
    conditions.push(
      "(p.name LIKE ? OR p.clean_name LIKE ? OR CAST(p.product_id AS TEXT) = ? OR p.extended_json LIKE ?)"
    );
    params.push(`%${q}%`, `%${q}%`, q, `%${q}%`);
  }
  if (collectorNumber) {
    conditions.push("p.extended_json LIKE ?");
    params.push(`%${collectorNumber}%`);
  }
  if (expansion) {
    conditions.push(
      "(UPPER(COALESCE(g.abbreviation, '')) = UPPER(?) OR g.name LIKE ?)"
    );
    params.push(expansion, `%${expansion}%`);
  }
  if (cardType) {
    conditions.push("(p.extended_json LIKE ? OR p.name LIKE ?)");
    params.push(`%${cardType}%`, `%${cardType}%`);
  }
  if (color) {
    const magicColorMap = {
      white: ["{W}", "Plains", "White"],
      blue: ["{U}", "Island", "Blue"],
      black: ["{B}", "Swamp", "Black"],
      red: ["{R}", "Mountain", "Red"],
      green: ["{G}", "Forest", "Green"],
      colorless: ["Artifact", "{C}", "Wastes", "Colorless"],
    };
    const key = color.toLowerCase();
    if (categoryId === 1 && magicColorMap[key]) {
      const terms = magicColorMap[key];
      const sub = terms.map(() => "(p.extended_json LIKE ? OR p.name LIKE ?)").join(" OR ");
      conditions.push(`(${sub})`);
      for (const t of terms) {
        params.push(`%${t}%`, `%${t}%`);
      }
    } else {
      conditions.push("p.extended_json LIKE ?");
      params.push(`%${color}%`);
    }
  }
  if (rarity) {
    conditions.push("p.extended_json LIKE ?");
    params.push(`%"value": "${rarity}"%`);
  }
  const where = conditions.length ? `WHERE ${conditions.join(" AND ")}` : "";

  let orderBy = "COALESCE(pr.market_price, pr.mid_price, 0) DESC";
  if (sort === "market_asc") {
    orderBy = "CASE WHEN pr.market_price IS NULL THEN 1 ELSE 0 END, pr.market_price ASC";
  } else if (sort === "name_asc") {
    orderBy = "p.name ASC";
  }

  const rows = conn
    .prepare(
      `
      SELECT
        p.product_id AS productId,
        p.category_id AS categoryId,
        p.group_id AS groupId,
        p.name,
        p.clean_name AS cleanName,
        p.image_url AS imageUrl,
        p.url,
        p.extended_json AS extendedJson,
        c.display_name AS categoryName,
        g.name AS groupName,
        g.abbreviation AS setCode,
        pr.sub_type_name AS subTypeName,
        pr.market_price AS marketPrice,
        pr.low_price AS lowPrice,
        pr.mid_price AS midPrice,
        pr.high_price AS highPrice,
        pr.direct_low_price AS directLowPrice,
        pr.updated_at AS priceUpdatedAt
      FROM products p
      LEFT JOIN categories c ON c.category_id = p.category_id
      LEFT JOIN groups g ON g.group_id = p.group_id
      LEFT JOIN prices pr ON pr.product_id = p.product_id
        AND pr.rowid = (
          SELECT p2.rowid FROM prices p2
          WHERE p2.product_id = p.product_id
          ORDER BY COALESCE(p2.market_price, p2.mid_price, 0) DESC
          LIMIT 1
        )
      ${where}
      ORDER BY ${orderBy}
      LIMIT ? OFFSET ?
    `
    )
    .all(...params, limit, offset);

  const formattedRows = rows.map(({ extendedJson, ...rest }) => ({
    ...rest,
    collectorNumber: extractExtendedAttr(extendedJson, "Number"),
    rarity: extractExtendedAttr(extendedJson, "Rarity"),
  }));

  const countRow = conn
    .prepare(
      `SELECT COUNT(*) AS total FROM products p LEFT JOIN groups g ON g.group_id = p.group_id ${where}`
    )
    .get(...params);

  const currentPage = Math.floor(offset / limit) + 1;
  const totalPages = Math.max(Math.ceil(countRow.total / limit), 1);

  res.json({
    total: countRow.total,
    limit,
    offset,
    page: currentPage,
    totalPages,
    hasMore: currentPage < totalPages,
    results: formattedRows,
  });
});

app.get("/api/v1/catalog/products/:productId", (req, res) => {
  const conn = getDb();
  if (!conn) return res.status(503).json({ error: "Catalog database not ready" });
  const productId = Number(req.params.productId);
  const product = conn
    .prepare(
      `
      SELECT
        p.product_id AS productId,
        p.category_id AS categoryId,
        p.group_id AS groupId,
        p.name,
        p.clean_name AS cleanName,
        p.image_url AS imageUrl,
        p.url,
        p.extended_json AS extendedJson,
        p.modified_on AS modifiedOn,
        c.display_name AS categoryName,
        g.name AS groupName,
        g.abbreviation AS setCode
      FROM products p
      LEFT JOIN categories c ON c.category_id = p.category_id
      LEFT JOIN groups g ON g.group_id = p.group_id
      WHERE p.product_id = ?
    `
    )
    .get(productId);

  if (!product) {
    return res.status(404).json({ error: "Product not found" });
  }

  const prices = conn
    .prepare(
      `
      SELECT
        sub_type_name AS subTypeName,
        low_price AS lowPrice,
        mid_price AS midPrice,
        high_price AS highPrice,
        market_price AS marketPrice,
        direct_low_price AS directLowPrice,
        updated_at AS updatedAt
      FROM prices
      WHERE product_id = ?
      ORDER BY COALESCE(market_price, 0) DESC
    `
    )
    .all(productId);

  const history = conn
    .prepare(
      `
      SELECT sub_type_name AS subTypeName, market_price AS marketPrice, low_price AS lowPrice, recorded_date AS recordedDate
      FROM price_history
      WHERE product_id = ?
      ORDER BY recorded_date ASC
      LIMIT 90
    `
    )
    .all(productId);

  let extendedData = [];
  try {
    extendedData = JSON.parse(product.extendedJson || "[]");
  } catch {
    extendedData = [];
  }

  res.json({
    ...product,
    collectorNumber: extractExtendedAttr(product.extendedJson, "Number"),
    rarity: extractExtendedAttr(product.extendedJson, "Rarity"),
    extendedData,
    prices,
    history,
  });
});

// Automated Catalog & SKU Matching API for niche collectibles shops
app.post("/api/v1/catalog/match", (req, res) => {
  const conn = getDb();
  if (!conn) return res.status(503).json({ error: "Catalog database not ready" });

  const items = Array.isArray(req.body?.items) ? req.body.items.slice(0, 100) : [];
  if (items.length === 0) {
    return res.status(400).json({ error: "Provide items: [{ sku, query, setCode?, quantity? }]" });
  }

  const stmtBySet = conn.prepare(`
    SELECT
      p.product_id AS productId,
      p.name,
      p.image_url AS imageUrl,
      g.name AS groupName,
      g.abbreviation AS setCode,
      c.display_name AS categoryName,
      pr.sub_type_name AS subTypeName,
      pr.market_price AS marketPrice,
      pr.low_price AS lowPrice
    FROM products p
    LEFT JOIN groups g ON g.group_id = p.group_id
    LEFT JOIN categories c ON c.category_id = p.category_id
    LEFT JOIN prices pr ON pr.product_id = p.product_id
    WHERE (p.name LIKE ? OR p.clean_name LIKE ?)
      AND (? = '' OR UPPER(COALESCE(g.abbreviation, '')) = UPPER(?) OR g.name LIKE ?)
    ORDER BY
      CASE WHEN LOWER(p.name) = LOWER(?) THEN 0 ELSE 1 END,
      COALESCE(pr.market_price, 0) DESC
    LIMIT 1
  `);

  let totalMarketValue = 0;
  let matchedCount = 0;

  const results = items.map((item) => {
    const query = String(item.query || item.name || "").trim();
    const setCode = String(item.setCode || "").trim();
    const quantity = Math.max(Number(item.quantity || 1), 1);

    if (!query) {
      return { sku: item.sku || null, query, matched: false, reason: "Empty query" };
    }

    const row = stmtBySet.get(
      `%${query}%`,
      `%${query}%`,
      setCode,
      setCode,
      `%${setCode}%`,
      query
    );

    if (!row) {
      return {
        sku: item.sku || null,
        query,
        setCode: setCode || null,
        quantity,
        matched: false,
      };
    }

    matchedCount += 1;
    const unitMarket = Number(row.marketPrice ?? row.lowPrice ?? 0);
    const lineValue = Number((unitMarket * quantity).toFixed(2));
    totalMarketValue += lineValue;

    const exact = row.name.toLowerCase() === query.toLowerCase();
    return {
      sku: item.sku || null,
      query,
      quantity,
      matched: true,
      confidence: exact ? 0.99 : 0.84,
      match: row,
      lineMarketValue: lineValue,
    };
  });

  res.json({
    totalItems: items.length,
    matchedCount,
    totalMarketValue: Number(totalMarketValue.toFixed(2)),
    results,
  });
});

app.get("/api/v1/catalog/sync-status", (_req, res) => {
  const conn = getDb();
  if (!conn) return res.status(503).json({ error: "Catalog database not ready" });
  const logs = conn
    .prepare(
      `
      SELECT id, started_at AS startedAt, finished_at AS finishedAt, status,
             categories_synced AS categoriesSynced, groups_synced AS groupsSynced,
             products_synced AS productsSynced, prices_synced AS pricesSynced, notes
      FROM sync_logs
      ORDER BY id DESC
      LIMIT 10
    `
    )
    .all();
  res.json({
    schedule: "Daily at 04:00 UTC (1x/day)",
    engine: "Hatake Automated Catalog Engine",
    logs,
  });
});

// B2B Margin & Landed-Cost Intelligence SaaS API
app.post("/api/v1/landed-cost/calculate", (req, res) => {
  const body = req.body || {};
  const items = Array.isArray(body.items) ? body.items : [];
  if (items.length === 0) {
    return res.status(400).json({ error: "Provide at least one line item." });
  }

  const freightCost = Math.max(Number(body.freightCost || 0), 0);
  const customsDutyPct = Math.max(Number(body.customsDutyPct || 0), 0);
  const vatPct = Math.max(Number(body.vatPct ?? 25), 0);
  const marketplaceFeePct = Math.max(Number(body.marketplaceFeePct ?? 12), 0);
  const targetMarginPct = Math.min(Math.max(Number(body.targetMarginPct ?? 30), 1), 85);
  const allocationMethod = body.allocationMethod === "quantity" ? "quantity" : "value";

  const normalizedItems = items.map((it) => {
    const inventoryQty = Math.max(Number(it.inventoryQty ?? it.quantity ?? 0), 0);
    const futureShipmentQty = Math.max(Number(it.futureShipmentQty ?? 0), 0);
    const totalQty = Math.max(inventoryQty + futureShipmentQty, 1);
    const expectedSellPct = Math.min(Math.max(Number(it.expectedSellPct ?? 100), 1), 100);
    return {
      ...it,
      inventoryQty,
      futureShipmentQty,
      totalQty,
      expectedSellPct,
      unitCost: Math.max(Number(it.unitCost || 0), 0),
    };
  });

  const totalUnits = normalizedItems.reduce((acc, it) => acc + it.totalQty, 0);
  const totalInventoryUnits = normalizedItems.reduce((acc, it) => acc + it.inventoryQty, 0);
  const totalFutureUnits = normalizedItems.reduce((acc, it) => acc + it.futureShipmentQty, 0);
  const totalGoodsCost = normalizedItems.reduce(
    (acc, it) => acc + it.unitCost * it.totalQty,
    0
  );

  const conn = getDb();
  const lookupStmt = conn
    ? conn.prepare(`
        SELECT p.product_id AS productId, p.name, pr.market_price AS marketPrice
        FROM products p
        LEFT JOIN prices pr ON pr.product_id = p.product_id
        WHERE p.name LIKE ?
        ORDER BY COALESCE(pr.market_price, 0) DESC
        LIMIT 1
      `)
    : null;

  let totalLandedExVat = 0;
  let totalLandedInclVat = 0;
  let totalExpectedRevenueExVat = 0;
  let totalBruttoProfit = 0;
  let totalNetProfit = 0;

  const calculatedItems = normalizedItems.map((item) => {
    const qty = item.totalQty;
    const lineGoods = item.unitCost * qty;

    const share =
      allocationMethod === "quantity"
        ? qty / Math.max(totalUnits, 1)
        : totalGoodsCost > 0
        ? lineGoods / totalGoodsCost
        : qty / Math.max(totalUnits, 1);

    const allocatedFreight = freightCost * share;
    const dutyAmount = (lineGoods + allocatedFreight) * (customsDutyPct / 100);
    const lineLandedExVat = lineGoods + allocatedFreight + dutyAmount;
    const lineLandedInclVat = lineLandedExVat * (1 + vatPct / 100);
    const unitLandedExVat = lineLandedExVat / qty;
    const unitLandedInclVat = lineLandedInclVat / qty;

    const denom = 1 - marketplaceFeePct / 100 - targetMarginPct / 100;
    const recommendedRetailExVat = denom > 0.05 ? unitLandedExVat / denom : unitLandedExVat * 2;
    const recommendedRetailInclVat = recommendedRetailExVat * (1 + vatPct / 100);

    const customSellInclVat =
      item.sellPrice !== undefined && item.sellPrice !== "" && Number(item.sellPrice) > 0
        ? Number(item.sellPrice)
        : null;
    const activeSellInclVat = customSellInclVat ?? recommendedRetailInclVat;
    const activeSellExVat = activeSellInclVat / (1 + vatPct / 100);

    const expectedSoldUnits = qty * (item.expectedSellPct / 100);
    const expectedRevenueExVat = activeSellExVat * expectedSoldUnits;
    const channelFees = expectedRevenueExVat * (marketplaceFeePct / 100);
    // Brutto profit: expected revenue minus total expected outlay (landed ex-VAT for all purchased units)
    const bruttoProfit = expectedRevenueExVat - lineLandedExVat;
    // Net profit: brutto profit minus marketplace/channel fees
    const netProfit = bruttoProfit - channelFees;

    let marketMatch = null;
    if (lookupStmt && item.name) {
      marketMatch = lookupStmt.get(`%${String(item.name).trim()}%`) || null;
    }

    const liveMarket = marketMatch?.marketPrice ? Number(marketMatch.marketPrice) : null;
    const marketNetMarginPct =
      liveMarket && liveMarket > 0
        ? Number(
            (
              ((liveMarket / (1 + vatPct / 100) * (1 - marketplaceFeePct / 100) - unitLandedExVat) /
                (liveMarket / (1 + vatPct / 100))) *
              100
            ).toFixed(1)
          )
        : null;

    totalLandedExVat += lineLandedExVat;
    totalLandedInclVat += lineLandedInclVat;
    totalExpectedRevenueExVat += expectedRevenueExVat;
    totalBruttoProfit += bruttoProfit;
    totalNetProfit += netProfit;

    return {
      sku: item.sku || "",
      name: item.name || "Unnamed Item",
      inventoryQty: item.inventoryQty,
      futureShipmentQty: item.futureShipmentQty,
      shipmentEta: item.shipmentEta || "",
      quantity: qty,
      expectedSellPct: item.expectedSellPct,
      expectedSoldUnits: Number(expectedSoldUnits.toFixed(1)),
      unitCost: Number(item.unitCost.toFixed(2)),
      allocatedFreight: Number(allocatedFreight.toFixed(2)),
      dutyAmount: Number(dutyAmount.toFixed(2)),
      unitLandedExVat: Number(unitLandedExVat.toFixed(2)),
      unitLandedInclVat: Number(unitLandedInclVat.toFixed(2)),
      recommendedRetailExVat: Number(recommendedRetailExVat.toFixed(2)),
      recommendedRetailInclVat: Number(recommendedRetailInclVat.toFixed(2)),
      sellPrice: customSellInclVat,
      activeSellInclVat: Number(activeSellInclVat.toFixed(2)),
      expectedRevenueExVat: Number(expectedRevenueExVat.toFixed(2)),
      bruttoProfit: Number(bruttoProfit.toFixed(2)),
      netProfit: Number(netProfit.toFixed(2)),
      liveMarketPrice: liveMarket,
      matchedProduct: marketMatch ? marketMatch.name : null,
      marketNetMarginPct,
    };
  });

  res.json({
    currency: body.currency || "EUR",
    summary: {
      totalUnits,
      totalInventoryUnits,
      totalFutureUnits,
      totalGoodsCost: Number(totalGoodsCost.toFixed(2)),
      freightCost: Number(freightCost.toFixed(2)),
      totalLandedExVat: Number(totalLandedExVat.toFixed(2)),
      totalLandedInclVat: Number(totalLandedInclVat.toFixed(2)),
      totalExpectedRevenueExVat: Number(totalExpectedRevenueExVat.toFixed(2)),
      bruttoProfit: Number(totalBruttoProfit.toFixed(2)),
      netProfit: Number(totalNetProfit.toFixed(2)),
    },
    items: calculatedItems,
  });
});

// Save B2B Margin Plan to user's account
app.post("/api/v1/b2b/plans", (req, res) => {
  const { uid, email, planName, payload, result } = req.body || {};
  if (!uid) {
    return res.status(401).json({ error: "Sign in to save B2B plans to your account." });
  }
  const shareId = crypto.randomBytes(6).toString("hex");
  const createdAt = new Date().toISOString();
  const cleanName = String(planName || "").trim() || `B2B Plan ${createdAt.slice(0, 10)}`;
  keysDb
    .prepare(
      `INSERT INTO b2b_plans (share_id, uid, email, plan_name, payload_json, result_json, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)`
    )
    .run(
      shareId,
      String(uid),
      email ? String(email) : null,
      cleanName,
      JSON.stringify(payload || {}),
      JSON.stringify(result || {}),
      createdAt
    );
  res.status(201).json({ shareId, planName: cleanName, createdAt });
});

app.get("/api/v1/b2b/plans", (req, res) => {
  const uid = (req.query.uid || "").trim();
  if (!uid) return res.json({ results: [] });
  const rows = keysDb
    .prepare(
      "SELECT id, share_id AS shareId, plan_name AS planName, payload_json AS payloadJson, result_json AS resultJson, created_at AS createdAt FROM b2b_plans WHERE uid = ? ORDER BY id DESC LIMIT 30"
    )
    .all(uid)
    .map((r) => ({
      id: r.id,
      shareId: r.shareId,
      planName: r.planName,
      payload: JSON.parse(r.payloadJson),
      result: JSON.parse(r.resultJson),
      createdAt: r.createdAt,
    }));
  res.json({ results: rows });
});

app.get("/api/v1/b2b/plans/share/:shareId", (req, res) => {
  const row = keysDb
    .prepare(
      "SELECT share_id AS shareId, plan_name AS planName, email, payload_json AS payloadJson, result_json AS resultJson, created_at AS createdAt FROM b2b_plans WHERE share_id = ?"
    )
    .get(req.params.shareId);
  if (!row) return res.status(404).json({ error: "Shared B2B plan not found" });
  res.json({
    shareId: row.shareId,
    planName: row.planName,
    ownerEmail: row.email,
    payload: JSON.parse(row.payloadJson),
    result: JSON.parse(row.resultJson),
    createdAt: row.createdAt,
  });
});

// Import Google Sheets / Google Docs public link into B2B line items
app.post("/api/v1/b2b/import-google-doc", async (req, res) => {
  try {
    const rawUrl = String(req.body?.url || "").trim();
    if (!rawUrl.startsWith("https://docs.google.com/")) {
      return res.status(400).json({ error: "Provide a valid https://docs.google.com/... URL" });
    }
    let exportUrl = rawUrl;
    const sheetMatch = rawUrl.match(/\/spreadsheets\/d\/([a-zA-Z0-9-_]+)/);
    const docMatch = rawUrl.match(/\/document\/d\/([a-zA-Z0-9-_]+)/);
    if (sheetMatch) {
      exportUrl = `https://docs.google.com/spreadsheets/d/${sheetMatch[1]}/export?format=csv`;
    } else if (docMatch) {
      exportUrl = `https://docs.google.com/document/d/${docMatch[1]}/export?format=txt`;
    }
    const resp = await fetch(exportUrl);
    if (!resp.ok) {
      return res.status(400).json({
        error: `Could not fetch Google Doc/Sheet (HTTP ${resp.status}). Make sure link sharing is set to "Anyone with the link can view".`,
      });
    }
    const text = await resp.text();
    res.json({ text });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// TCG & Merchandise Bookkeeping Ledger
app.get("/api/v1/b2b/ledger", (req, res) => {
  const uid = (req.query.uid || "").trim();
  if (!uid) return res.json({ results: [] });
  const rows = keysDb
    .prepare(
      `SELECT id, entry_date AS entryDate, reference, category,
              merchandise_value AS merchandiseValue, freight_duty AS freightDuty,
              vat_amount AS vatAmount, expected_revenue AS expectedRevenue,
              brutto_profit AS bruttoProfit, net_profit AS netProfit,
              status, created_at AS createdAt
       FROM b2b_ledger WHERE uid = ? ORDER BY id DESC LIMIT 100`
    )
    .all(uid);
  res.json({ results: rows });
});

app.post("/api/v1/b2b/ledger", (req, res) => {
  const b = req.body || {};
  if (!b.uid) {
    return res.status(401).json({ error: "Sign in to record bookkeeping entries." });
  }
  const createdAt = new Date().toISOString();
  const entryDate = String(b.entryDate || createdAt.slice(0, 10));
  const info = keysDb
    .prepare(
      `INSERT INTO b2b_ledger (
        uid, email, entry_date, reference, category,
        merchandise_value, freight_duty, vat_amount,
        expected_revenue, brutto_profit, net_profit, status, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .run(
      String(b.uid),
      b.email ? String(b.email) : null,
      entryDate,
      String(b.reference || "TCG Purchase"),
      String(b.category || "TCG & Merchandise"),
      Number(b.merchandiseValue || 0),
      Number(b.freightDuty || 0),
      Number(b.vatAmount || 0),
      Number(b.expectedRevenue || 0),
      Number(b.bruttoProfit || 0),
      Number(b.netProfit || 0),
      String(b.status || "In Transit"),
      createdAt
    );
  res.status(201).json({ id: info.lastInsertRowid, entryDate, createdAt });
});

app.delete("/api/v1/b2b/ledger/:id", (req, res) => {
  const uid = (req.query.uid || "").trim();
  if (!uid) return res.status(401).json({ error: "Unauthorized" });
  keysDb
    .prepare("DELETE FROM b2b_ledger WHERE id = ? AND uid = ?")
    .run(Number(req.params.id), uid);
  res.json({ ok: true });
});

// Serve built frontend in production
if (fs.existsSync(DIST_DIR)) {
  app.use(express.static(DIST_DIR));
  app.get("*", (_req, res) => {
    res.sendFile(path.join(DIST_DIR, "index.html"));
  });
}

app.listen(PORT, () => {
  console.log(`Hatake.eu server listening on http://0.0.0.0:${PORT}`);
});
