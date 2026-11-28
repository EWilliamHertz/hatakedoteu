import React, { useEffect, useState } from "react";
import { motion } from "framer-motion";
import {
  Play,
  Copy,
  Check,
  Server,
  Terminal,
  Sparkles,
  KeyRound,
  CreditCard,
  ShieldCheck,
  LogIn,
} from "lucide-react";

const SAMPLE_SKU_INPUT = `SHOP-PKM-001 | Charizard | | 2
SHOP-OP-014 | Monkey.D.Luffy | | 3
SHOP-MTG-009 | Booster Box | | 1`;

export default function ApiSyncView({ user, onOpenAuth, checkoutBanner }) {
  const [rawInput, setRawInput] = useState(SAMPLE_SKU_INPUT);
  const [matchResult, setMatchResult] = useState(null);
  const [matching, setMatching] = useState(false);
  const [syncStatus, setSyncStatus] = useState(null);
  const [copied, setCopied] = useState("");
  const [apiKeys, setApiKeys] = useState([]);
  const [activeKey, setActiveKey] = useState("hk_live_hatake_demo_2026");
  const [newShopName, setNewShopName] = useState("");
  const [creatingKey, setCreatingKey] = useState(false);
  const [apiProductKind, setApiProductKind] = useState("singles");
  const [apiQuery, setApiQuery] = useState("Charizard");
  const [apiPage, setApiPage] = useState(1);
  const [apiTestResult, setApiTestResult] = useState(null);
  const [testingApi, setTestingApi] = useState(false);

  const [subscribing, setSubscribing] = useState(false);
  const [billingError, setBillingError] = useState("");

  function loadKeys() {
    const qs = user?.uid ? `?uid=${encodeURIComponent(user.uid)}` : "";
    fetch(`/api/v1/keys${qs}`)
      .then((r) => r.json())
      .then((d) => {
        const list = d.results || [];
        setApiKeys(list);
        if (list.length > 0) setActiveKey(list[0].apiKey);
      })
      .catch(() => {});
  }

  useEffect(() => {
    loadKeys();
  }, [user?.uid]);

  useEffect(() => {
    fetch("/api/v1/catalog/sync-status")
      .then((r) => r.json())
      .then((d) => setSyncStatus(d))
      .catch(() => {});
  }, []);

  async function startStripeCheckout(e) {
    e.preventDefault();
    if (!user) {
      onOpenAuth?.();
      return;
    }
    setBillingError("");
    setSubscribing(true);
    try {
      const resp = await fetch("/api/v1/billing/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          uid: user.uid,
          email: user.email,
          shopName: newShopName.trim() || user.displayName || "My Card Shop",
          returnUrl: window.location.origin,
        }),
      });
      const data = await resp.json();
      if (!resp.ok || !data.url) {
        throw new Error(data.error || "Unable to start Stripe Checkout");
      }
      window.location.href = data.url;
    } catch (err) {
      setBillingError(err.message);
      setSubscribing(false);
    }
  }

  async function runSkuMatch() {
    setMatching(true);
    try {
      const items = rawInput
        .split("\n")
        .map((line) => line.trim())
        .filter(Boolean)
        .map((line) => {
          const [sku, query, setCode, qty] = line.split("|").map((s) => s.trim());
          return {
            sku: sku || "SKU",
            query: query || sku,
            setCode: setCode || "",
            quantity: Number(qty || 1),
          };
        });

      const resp = await fetch("/api/v1/catalog/match", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-API-Key": activeKey,
        },
        body: JSON.stringify({ items }),
      });
      const data = await resp.json();
      setMatchResult(data);
      loadKeys();
    } finally {
      setMatching(false);
    }
  }

  function copyText(id, text) {
    navigator.clipboard?.writeText(text);
    setCopied(id);
    setTimeout(() => setCopied(""), 1500);
  }

  const curlExample = `curl -s -X POST "https://hatake.79.76.40.148.sslip.io/api/v1/catalog/match" \\
  -H "Content-Type: application/json" \\
  -H "X-API-Key: ${activeKey}" \\
  -d '{"items":[{"sku":"PKM-001","query":"Charizard","quantity":2}]}'`;

  async function runCatalogApiTest() {
    setTestingApi(true);
    try {
      const params = new URLSearchParams({
        limit: "5",
        page: String(apiPage),
      });
      if (apiProductKind) params.set("productKind", apiProductKind);
      if (apiQuery.trim()) params.set("q", apiQuery.trim());
      const resp = await fetch(`/api/v1/catalog/products?${params.toString()}`, {
        headers: { "X-API-Key": activeKey },
      });
      const data = await resp.json();
      setApiTestResult(data);
      loadKeys();
    } finally {
      setTestingApi(false);
    }
  }

  return (
    <div className="space-y-5">
      <div>
        <div className="inline-flex items-center gap-1.5 rounded-full bg-indigo-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-indigo-300">
          <Sparkles className="h-3 w-3" /> B2B Infrastructure
        </div>
        <h1 className="mt-1.5 text-xl font-bold text-white">
          Automated Catalog &amp; Market-Pricing API
        </h1>
        <p className="text-xs text-slate-400">
          Automated inventory syncing, SKU matching, and real-time market price
          tracking for niche collectibles shops.
        </p>
      </div>

      {/* Checkout Status Banner */}
      {checkoutBanner && (
        <motion.div
          initial={{ opacity: 0, y: -6 }}
          animate={{ opacity: 1, y: 0 }}
          className="rounded-2xl border border-emerald-500/40 bg-emerald-500/10 p-3.5 text-xs text-emerald-200 flex items-center gap-2"
        >
          <ShieldCheck className="h-4 w-4 text-emerald-400 shrink-0" />
          <span>{checkoutBanner}</span>
        </motion.div>
      )}

      {/* Shop API Key Manager + $6.90/mo Stripe Subscription */}
      <section className="rounded-2xl border border-amber-500/30 bg-slate-900/80 p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-sm font-bold text-white">
            <KeyRound className="h-4 w-4 text-amber-400" />
            Shop API Key &amp; Pro Plan
          </div>
          <span className="rounded-full bg-amber-500/15 px-2.5 py-0.5 text-[11px] font-bold text-amber-300">
            $6.90 / month · Stripe
          </span>
        </div>

        <div className="flex items-center justify-between gap-2 rounded-xl border border-slate-800 bg-slate-950 px-3 py-2.5">
          <code className="truncate font-mono text-xs text-emerald-400">
            {activeKey}
          </code>
          <button
            type="button"
            onClick={() => copyText("apikey", activeKey)}
            className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-slate-700 px-2.5 py-1 text-[11px] text-slate-200 hover:bg-slate-800"
          >
            {copied === "apikey" ? (
              <Check className="h-3 w-3 text-emerald-400" />
            ) : (
              <Copy className="h-3 w-3" />
            )}
            {copied === "apikey" ? "Copied" : "Copy"}
          </button>
        </div>

        {billingError && (
          <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 p-2.5 text-xs text-rose-200">
            {billingError}
          </div>
        )}

        {user ? (
          <form onSubmit={startStripeCheckout} className="flex flex-col sm:flex-row gap-2">
            <input
              type="text"
              value={newShopName}
              onChange={(e) => setNewShopName(e.target.value)}
              placeholder={`Shop name for ${user.email}`}
              className="flex-1 rounded-xl border border-slate-800 bg-slate-950 px-3 py-2 text-xs text-white placeholder-slate-500 focus:border-amber-500/60 focus:outline-none"
            />
            <button
              type="submit"
              disabled={subscribing}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-amber-400 px-4 py-2 text-xs font-bold text-slate-950 hover:bg-amber-300 disabled:opacity-50"
            >
              <CreditCard className="h-3.5 w-3.5" />
              {subscribing ? "Redirecting to Stripe..." : "Subscribe $6.90/mo"}
            </button>
          </form>
        ) : (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 rounded-xl border border-slate-800 bg-slate-950/70 p-3">
            <div className="text-xs text-slate-300">
              Register or sign in to purchase a dedicated{" "}
              <strong className="text-amber-300">$6.90/mo</strong> Pro API key.
            </div>
            <button
              type="button"
              onClick={onOpenAuth}
              className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl bg-amber-400 px-4 py-2 text-xs font-bold text-slate-950 hover:bg-amber-300"
            >
              <LogIn className="h-3.5 w-3.5" />
              Sign In / Register
            </button>
          </div>
        )}

        {apiKeys.length > 0 && (
          <div className="space-y-1 pt-1">
            {apiKeys.slice(0, 4).map((k) => (
              <button
                key={k.id}
                type="button"
                onClick={() => setActiveKey(k.apiKey)}
                className={`flex w-full items-center justify-between rounded-xl border px-3 py-1.5 text-left text-[11px] transition ${
                  activeKey === k.apiKey
                    ? "border-amber-500/50 bg-amber-500/10"
                    : "border-slate-800 bg-slate-950/60 hover:border-slate-700"
                }`}
              >
                <div>
                  <span className="font-semibold text-white">{k.shopName}</span>
                  <span className="ml-2 font-mono text-slate-400">
                    {k.apiKey.slice(0, 14)}…
                  </span>
                </div>
                <span className="text-slate-400">
                  {k.requestsCount} reqs · {k.tier}
                </span>
              </button>
            ))}
          </div>
        )}
      </section>

      {/* Live SKU Matcher */}
      <section className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4 space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold text-white">
            Live Bulk SKU &amp; Inventory Matcher
          </h2>
          <span className="text-[11px] font-mono text-amber-400">
            POST /api/v1/catalog/match
          </span>
        </div>
        <p className="text-xs text-slate-400">
          Format: <code className="text-slate-200">SKU | Card / Product Name | Set Code (optional) | Qty</code>
        </p>
        <textarea
          rows={4}
          value={rawInput}
          onChange={(e) => setRawInput(e.target.value)}
          className="w-full rounded-xl border border-slate-800 bg-slate-950 p-3 font-mono text-xs text-slate-100 focus:border-amber-500/60 focus:outline-none"
        />
        <button
          type="button"
          onClick={runSkuMatch}
          disabled={matching}
          className="inline-flex items-center gap-2 rounded-xl bg-amber-400 px-4 py-2 text-xs font-bold text-slate-950 transition hover:bg-amber-300 disabled:opacity-50"
        >
          <Play className="h-3.5 w-3.5" />
          {matching ? "Matching..." : "Match SKUs & Price Inventory"}
        </button>

        {matchResult && (
          <div className="space-y-2.5 pt-2 border-t border-slate-800">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="text-slate-300">
                Matched{" "}
                <strong className="text-white">
                  {matchResult.matchedCount}/{matchResult.totalItems}
                </strong>{" "}
                SKUs
              </span>
              <span className="rounded-lg bg-emerald-500/15 px-2.5 py-1 font-bold text-emerald-400">
                Total Market Value: ${Number(matchResult.totalMarketValue || 0).toFixed(2)}
              </span>
            </div>

            <div className="space-y-2">
              {matchResult.results?.map((r, i) => (
                <div
                  key={i}
                  className="flex items-center justify-between gap-3 rounded-xl border border-slate-800 bg-slate-950 p-3 text-xs"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-[11px] text-amber-400">
                        {r.sku}
                      </span>
                      <span className="text-slate-500">×{r.quantity}</span>
                    </div>
                    {r.matched ? (
                      <>
                        <div className="font-semibold text-white truncate">
                          {r.match.name}
                        </div>
                        <div className="text-[11px] text-slate-400 truncate">
                          #{r.match.productId} · {r.match.categoryName} · {r.match.groupName}
                        </div>
                      </>
                    ) : (
                      <div className="text-rose-400">No match for "{r.query}"</div>
                    )}
                  </div>
                  <div className="text-right shrink-0">
                    {r.matched ? (
                      <>
                        <div className="font-bold text-emerald-400">
                          ${Number(r.lineMarketValue || 0).toFixed(2)}
                        </div>
                        <div className="text-[10px] text-slate-400">
                          ${Number(r.match.marketPrice ?? r.match.lowPrice ?? 0).toFixed(2)} / ea
                        </div>
                      </>
                    ) : (
                      <span className="text-slate-500">—</span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* API Endpoints Reference */}
      <section className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4 space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-sm font-bold text-white">
            <Terminal className="h-4 w-4 text-amber-400" />
            Quickstart cURL
          </div>
          <button
            type="button"
            onClick={() => copyText("curl", curlExample)}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-700 px-2.5 py-1 text-[11px] text-slate-300 hover:bg-slate-800"
          >
            {copied === "curl" ? <Check className="h-3 w-3 text-emerald-400" /> : <Copy className="h-3 w-3" />}
            {copied === "curl" ? "Copied" : "Copy"}
          </button>
        </div>
        <pre className="overflow-x-auto rounded-xl bg-slate-950 p-3 text-[11px] font-mono text-slate-300">
          {curlExample}
        </pre>
        <div className="grid gap-2 sm:grid-cols-2 text-xs">
          {[
            ["GET /api/v1/catalog/categories", "List synced TCG categories"],
            ["GET /api/v1/catalog/groups?categoryId=3", "List sets / expansions"],
            ["GET /api/v1/catalog/products?productKind=singles&page=1", "Paginated singles or sealed + filters"],
            ["GET /api/v1/catalog/products/:id", "Full subtype prices & history"],
          ].map(([ep, desc]) => (
            <div
              key={ep}
              className="rounded-xl border border-slate-800 bg-slate-950/70 p-2.5"
            >
              <div className="font-mono text-[11px] text-amber-300">{ep}</div>
              <div className="mt-0.5 text-[11px] text-slate-400">{desc}</div>
            </div>
          ))}
        </div>

        {/* Interactive GET /api/v1/catalog/products tester */}
        <div className="border-t border-slate-800 pt-3 space-y-2.5">
          <div className="text-xs font-bold text-white">
            Interactive Catalog API Tester
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-2 text-xs">
            <select
              value={apiProductKind}
              onChange={(e) => setApiProductKind(e.target.value)}
              className="rounded-xl border border-slate-800 bg-slate-950 px-3 py-2 text-white"
            >
              <option value="">All (Singles &amp; Sealed)</option>
              <option value="singles">Singles only</option>
              <option value="sealed">Sealed only</option>
            </select>
            <input
              type="text"
              value={apiQuery}
              onChange={(e) => setApiQuery(e.target.value)}
              placeholder="Search query (q)"
              className="rounded-xl border border-slate-800 bg-slate-950 px-3 py-2 text-white"
            />
            <input
              type="number"
              min={1}
              value={apiPage}
              onChange={(e) => setApiPage(Number(e.target.value || 1))}
              placeholder="Page"
              className="rounded-xl border border-slate-800 bg-slate-950 px-3 py-2 text-white"
            />
            <button
              type="button"
              onClick={runCatalogApiTest}
              disabled={testingApi}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-indigo-500 px-3 py-2 font-bold text-white hover:bg-indigo-400 disabled:opacity-50"
            >
              <Play className="h-3.5 w-3.5" />
              {testingApi ? "Running..." : "Test GET"}
            </button>
          </div>
          {apiTestResult && (
            <pre className="max-h-60 overflow-auto rounded-xl border border-slate-800 bg-slate-950 p-3 text-[11px] font-mono text-emerald-300">
              {JSON.stringify(apiTestResult, null, 2)}
            </pre>
          )}
        </div>
      </section>

      {/* Daily Sync Logs */}
      <section className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4 space-y-2.5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-sm font-bold text-white">
            <Server className="h-4 w-4 text-emerald-400" />
            Daily Catalog Sync Schedule
          </div>
          <span className="rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-300">
            {syncStatus?.schedule || "Daily 04:00 UTC"}
          </span>
        </div>
        <div className="space-y-1.5">
          {(syncStatus?.logs || []).slice(0, 5).map((log) => (
            <div
              key={log.id}
              className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-800 bg-slate-950 px-3 py-2 text-[11px]"
            >
              <div>
                <span
                  className={`mr-2 inline-block rounded px-1.5 py-0.5 font-semibold uppercase ${
                    log.status === "success"
                      ? "bg-emerald-500/15 text-emerald-300"
                      : "bg-amber-500/15 text-amber-300"
                  }`}
                >
                  {log.status}
                </span>
                <span className="font-mono text-slate-300">
                  {log.finishedAt || log.startedAt}
                </span>
              </div>
              <div className="text-slate-400">
                {log.productsSynced?.toLocaleString() || 0} products ·{" "}
                {log.pricesSynced?.toLocaleString() || 0} prices
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
