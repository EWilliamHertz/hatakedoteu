import React, { useEffect, useState } from "react";
import { motion } from "framer-motion";
import {
  Calculator,
  Plus,
  Trash2,
  Upload,
  Sparkles,
  Save,
  Share2,
  Download,
  Lock,
  LogIn,
  FolderOpen,
  Eye,
  Check,
  FileSpreadsheet,
  BookOpen,
  ExternalLink,
  Store,
} from "lucide-react";

const SAMPLE_ITEMS = [
  {
    sku: "BOX-PFL-ETB",
    name: "Elite Trainer Box",
    inventoryQty: 8,
    futureShipmentQty: 12,
    shipmentEta: "2026-12-10",
    unitCost: 34.5,
    sellPrice: "",
    expectedSellPct: 90,
  },
  {
    sku: "BOX-OP-09",
    name: "Booster Box",
    inventoryQty: 6,
    futureShipmentQty: 24,
    shipmentEta: "2026-12-18",
    unitCost: 78.0,
    sellPrice: "",
    expectedSellPct: 85,
  },
];

function buildViewOnlyHtml(planName, result, params) {
  const rowsHtml = (result?.items || [])
    .map(
      (r) => `
      <tr>
        <td><code>${r.sku || "-"}</code></td>
        <td><strong>${r.name}</strong></td>
        <td>${r.inventoryQty}</td>
        <td>${r.futureShipmentQty} ${r.shipmentEta ? `(${r.shipmentEta})` : ""}</td>
        <td>€${r.unitCost.toFixed(2)}</td>
        <td>${r.expectedSellPct}%</td>
        <td>€${r.unitLandedExVat.toFixed(2)}</td>
        <td>€${r.recommendedRetailInclVat.toFixed(2)}</td>
        <td style="color:#059669;font-weight:700">€${r.bruttoProfit.toFixed(2)}</td>
        <td style="color:#0284c7;font-weight:700">€${r.netProfit.toFixed(2)}</td>
      </tr>`
    )
    .join("");

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
  <title>${planName} — Hatake.eu B2B Margin Report (View Only)</title>
  <style>
    body{font-family:system-ui,-apple-system,sans-serif;background:#0f172a;color:#e2e8f0;margin:0;padding:24px;}
    .card{max-width:960px;margin:0 auto;background:#1e293b;border:1px solid #334155;border-radius:16px;padding:24px;}
    .kpis{display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:12px;margin:16px 0;}
    .kpi{background:#0f172a;border:1px solid #334155;border-radius:12px;padding:12px;}
    .kpi small{color:#94a3b8;display:block;font-size:12px;}
    .kpi strong{font-size:18px;color:#fff;}
    table{width:100%;border-collapse:collapse;margin-top:16px;font-size:13px;}
    th,td{border-bottom:1px solid #334155;padding:10px 8px;text-align:left;}
    th{color:#94a3b8;font-size:11px;text-transform:uppercase;}
  </style>
</head>
<body>
  <div class="card">
    <div style="font-size:12px;color:#fbbf24;font-weight:700;">HATAKE.EU · B2B VIEW-ONLY REPORT</div>
    <h1 style="margin:6px 0 4px;">${planName}</h1>
    <p style="color:#94a3b8;font-size:13px;margin:0;">
      Freight: €${params.freightCost} · Duty: ${params.customsDutyPct}% · VAT: ${params.vatPct}% · Channel Fee: ${params.marketplaceFeePct}% · Target Margin: ${params.targetMarginPct}%
    </p>
    <div class="kpis">
      <div class="kpi"><small>Inventory + Future</small><strong>${result.summary.totalInventoryUnits} + ${result.summary.totalFutureUnits}</strong></div>
      <div class="kpi"><small>Expected Pay (Landed incl. VAT)</small><strong>€${result.summary.totalLandedInclVat.toFixed(2)}</strong></div>
      <div class="kpi"><small>Brutto Profit</small><strong style="color:#34d399">€${result.summary.bruttoProfit.toFixed(2)}</strong></div>
      <div class="kpi"><small>Net Profit</small><strong style="color:#38bdf8">€${result.summary.netProfit.toFixed(2)}</strong></div>
    </div>
    <div style="overflow-x:auto;">
      <table>
        <thead>
          <tr>
            <th>SKU</th><th>Product</th><th>Inv</th><th>Future</th><th>Expected Pay/ea</th>
            <th>Sell %</th><th>Landed ex-VAT</th><th>Rec. Retail</th><th>Brutto</th><th>Net</th>
          </tr>
        </thead>
        <tbody>${rowsHtml}</tbody>
      </table>
    </div>
  </div>
</body>
</html>`;
}

export default function MarginsView({
  user,
  onOpenAuth,
  sharedPlan,
  onClearSharedPlan,
}) {
  const [planName, setPlanName] = useState("Q4 Restock & Incoming Shipments");
  const [items, setItems] = useState(SAMPLE_ITEMS);
  const [freightCost, setFreightCost] = useState(145);
  const [customsDutyPct, setCustomsDutyPct] = useState(4.5);
  const [vatPct, setVatPct] = useState(25);
  const [marketplaceFeePct, setMarketplaceFeePct] = useState(12);
  const [targetMarginPct, setTargetMarginPct] = useState(28);
  const [allocationMethod, setAllocationMethod] = useState("value");
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);

  const [savedPlans, setSavedPlans] = useState([]);
  const [saving, setSaving] = useState(false);
  const [shareUrl, setShareUrl] = useState("");
  const [copiedShare, setCopiedShare] = useState(false);

  const [importOpen, setImportOpen] = useState(false);
  const [googleDocUrl, setGoogleDocUrl] = useState("");
  const [pastedRows, setPastedRows] = useState("");
  const [importError, setImportError] = useState("");
  const [importing, setImporting] = useState(false);

  const [ledger, setLedger] = useState([]);
  const [recordingLedger, setRecordingLedger] = useState(false);

  const isReadOnly = Boolean(sharedPlan);
  const activeResult = sharedPlan ? sharedPlan.result : result;
  const activePlanName = sharedPlan ? sharedPlan.planName : planName;

  function loadLedger() {
    if (!user?.uid) {
      setLedger([]);
      return;
    }
    fetch(`/api/v1/b2b/ledger?uid=${encodeURIComponent(user.uid)}`)
      .then((r) => r.json())
      .then((d) => setLedger(d.results || []))
      .catch(() => {});
  }

  useEffect(() => {
    if (!user?.uid) {
      setSavedPlans([]);
      setLedger([]);
      return;
    }
    fetch(`/api/v1/b2b/plans?uid=${encodeURIComponent(user.uid)}`)
      .then((r) => r.json())
      .then((d) => setSavedPlans(d.results || []))
      .catch(() => {});
    loadLedger();
  }, [user?.uid]);

  function updateItem(idx, field, val) {
    setItems((prev) =>
      prev.map((it, i) => (i === idx ? { ...it, [field]: val } : it))
    );
  }

  function addItem() {
    setItems((prev) => [
      ...prev,
      {
        sku: `SKU-${prev.length + 1}`,
        name: "",
        inventoryQty: 5,
        futureShipmentQty: 10,
        shipmentEta: "",
        unitCost: 25,
        sellPrice: "",
        expectedSellPct: 85,
      },
    ]);
  }

  function parseTabularText(text) {
    const lines = String(text || "")
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
    const parsed = [];
    for (const line of lines) {
      const lower = line.toLowerCase();
      if (
        lower.startsWith("product name") ||
        lower.startsWith("sku,") ||
        lower.startsWith("total:")
      ) {
        continue;
      }
      const cols = line.includes("\t")
        ? line.split("\t").map((s) => s.trim())
        : line.split(",").map((s) => s.trim());
      if (!cols[0]) continue;
      // Supports Google Sheets format: Product Name | Quantity | Price Per Unit | ...
      const name = cols[0];
      const qty = Number(String(cols[1] || "0").replace(",", ".")) || 0;
      const cost = Number(String(cols[2] || "0").replace(",", ".")) || 0;
      if (qty === 0 && cost === 0) continue;
      parsed.push({
        sku: `SKU-${parsed.length + 1}`,
        name,
        inventoryQty: 0,
        futureShipmentQty: qty,
        shipmentEta: "",
        unitCost: cost,
        sellPrice: "",
        expectedSellPct: 90,
      });
    }
    return parsed;
  }

  async function handleGoogleDocImport(e) {
    e.preventDefault();
    setImportError("");
    if (pastedRows.trim()) {
      const parsed = parseTabularText(pastedRows);
      if (parsed.length === 0) {
        setImportError("No valid rows found. Format: Product Name, Quantity, Unit Cost");
        return;
      }
      setItems(parsed);
      setImportOpen(false);
      setPastedRows("");
      return;
    }
    if (!googleDocUrl.trim()) {
      setImportError("Paste a Google Sheets/Docs link or paste rows below.");
      return;
    }
    setImporting(true);
    try {
      const resp = await fetch("/api/v1/b2b/import-google-doc", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: googleDocUrl.trim() }),
      });
      const data = await resp.json();
      if (!resp.ok) throw new Error(data.error || "Import failed");
      const parsed = parseTabularText(data.text);
      if (parsed.length === 0) {
        throw new Error("No product rows detected in that Google Doc/Sheet.");
      }
      setItems(parsed);
      setImportOpen(false);
      setGoogleDocUrl("");
    } catch (err) {
      setImportError(err.message);
    } finally {
      setImporting(false);
    }
  }

  async function recordToLedger() {
    if (!user) {
      onOpenAuth?.();
      return;
    }
    if (!result?.summary) return;
    setRecordingLedger(true);
    try {
      const s = result.summary;
      await fetch("/api/v1/b2b/ledger", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          uid: user.uid,
          email: user.email,
          reference: planName,
          category: "TCG & Merchandise",
          merchandiseValue: s.totalGoodsCost,
          freightDuty: Number((s.totalLandedExVat - s.totalGoodsCost).toFixed(2)),
          vatAmount: Number((s.totalLandedInclVat - s.totalLandedExVat).toFixed(2)),
          expectedRevenue: s.totalExpectedRevenueExVat,
          bruttoProfit: s.bruttoProfit,
          netProfit: s.netProfit,
          status: "In Transit",
        }),
      });
      loadLedger();
    } finally {
      setRecordingLedger(false);
    }
  }

  async function deleteLedgerEntry(id) {
    if (!user?.uid) return;
    await fetch(`/api/v1/b2b/ledger/${id}?uid=${encodeURIComponent(user.uid)}`, {
      method: "DELETE",
    });
    loadLedger();
  }

  function exportLedgerCsv() {
    if (!ledger.length) return;
    const header =
      "Date,Reference,Category,Merchandise Value (EUR),Freight & Duty (EUR),VAT (EUR),Expected Revenue (EUR),Brutto Profit (EUR),Net Profit (EUR),Status";
    const rows = ledger.map((r) =>
      [
        r.entryDate,
        `"${String(r.reference).replace(/"/g, '""')}"`,
        r.category,
        r.merchandiseValue,
        r.freightDuty,
        r.vatAmount,
        r.expectedRevenue,
        r.bruttoProfit,
        r.netProfit,
        r.status,
      ].join(",")
    );
    const blob = new Blob([[header, ...rows].join("\n")], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "hatake-tcg-bookkeeping-ledger.csv";
    a.click();
    URL.revokeObjectURL(url);
  }

  function removeItem(idx) {
    setItems((prev) => prev.filter((_, i) => i !== idx));
  }

  function handleCsvUpload(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const lines = String(reader.result || "")
        .split(/\r?\n/)
        .map((l) => l.trim())
        .filter(Boolean);
      const parsed = [];
      for (const line of lines) {
        if (line.toLowerCase().startsWith("sku,")) continue;
        const [sku, name, inv, fut, cost, sellPct] = line
          .split(",")
          .map((s) => s.trim());
        if (!name) continue;
        parsed.push({
          sku: sku || "CSV",
          name,
          inventoryQty: Number(inv || 0),
          futureShipmentQty: Number(fut || 0),
          shipmentEta: "",
          unitCost: Number(cost || 0),
          expectedSellPct: Number(sellPct || 90),
        });
      }
      if (parsed.length > 0) setItems(parsed);
    };
    reader.readAsText(file);
  }

  async function calculate() {
    setLoading(true);
    try {
      const resp = await fetch("/api/v1/landed-cost/calculate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          currency: "EUR",
          freightCost: Number(freightCost),
          customsDutyPct: Number(customsDutyPct),
          vatPct: Number(vatPct),
          marketplaceFeePct: Number(marketplaceFeePct),
          targetMarginPct: Number(targetMarginPct),
          allocationMethod,
          items,
        }),
      });
      const data = await resp.json();
      setResult(data);
    } finally {
      setLoading(false);
    }
  }

  async function saveToAccount() {
    if (!user) {
      onOpenAuth?.();
      return;
    }
    if (!result) return;
    setSaving(true);
    try {
      const resp = await fetch("/api/v1/b2b/plans", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          uid: user.uid,
          email: user.email,
          planName,
          payload: {
            freightCost,
            customsDutyPct,
            vatPct,
            marketplaceFeePct,
            targetMarginPct,
            allocationMethod,
            items,
          },
          result,
        }),
      });
      const data = await resp.json();
      if (data.shareId) {
        const url = `${window.location.origin}/?plan=${data.shareId}`;
        setShareUrl(url);
        const listResp = await fetch(
          `/api/v1/b2b/plans?uid=${encodeURIComponent(user.uid)}`
        );
        const listData = await listResp.json();
        setSavedPlans(listData.results || []);
      }
    } finally {
      setSaving(false);
    }
  }

  function loadSavedPlan(plan) {
    setPlanName(plan.planName);
    const p = plan.payload || {};
    if (p.freightCost !== undefined) setFreightCost(p.freightCost);
    if (p.customsDutyPct !== undefined) setCustomsDutyPct(p.customsDutyPct);
    if (p.vatPct !== undefined) setVatPct(p.vatPct);
    if (p.marketplaceFeePct !== undefined) setMarketplaceFeePct(p.marketplaceFeePct);
    if (p.targetMarginPct !== undefined) setTargetMarginPct(p.targetMarginPct);
    if (p.allocationMethod) setAllocationMethod(p.allocationMethod);
    if (Array.isArray(p.items)) setItems(p.items);
    setResult(plan.result);
    setShareUrl(`${window.location.origin}/?plan=${plan.shareId}`);
  }

  function downloadViewOnlyFile() {
    if (!activeResult) return;
    const html = buildViewOnlyHtml(activePlanName, activeResult, {
      freightCost,
      customsDutyPct,
      vatPct,
      marketplaceFeePct,
      targetMarginPct,
    });
    const blob = new Blob([html], { type: "text/html" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${activePlanName.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-view-only.html`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-5">
      <div>
        <div className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-300">
          <Sparkles className="h-3 w-3" /> B2B Margin &amp; Landed-Cost SaaS
        </div>
        <h1 className="mt-1.5 text-xl font-bold text-white">
          {isReadOnly ? `View-Only Plan: ${activePlanName}` : "Inventory, Shipments & Margin Intelligence"}
        </h1>
        <p className="text-xs text-slate-400">
          Track current inventory, future shipments, expected landed costs, sell prices,
          sell-through %, brutto profit, and net profit.
        </p>
      </div>

      {/* B2B.Hatake.Shop Marketplace Banner */}
      <a
        href="https://www.b2b.hatake.shop"
        target="_blank"
        rel="noopener noreferrer"
        className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border border-amber-500/40 bg-gradient-to-r from-amber-500/15 via-slate-900 to-indigo-500/15 p-4 transition hover:border-amber-400"
      >
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-400 text-slate-950">
            <Store className="h-5 w-5" />
          </div>
          <div>
            <div className="text-xs font-bold uppercase tracking-wider text-amber-300">
              B2B.Hatake.Shop Marketplace
            </div>
            <div className="mt-0.5 text-xs text-slate-200">
              Conduct wholesale &amp; B2B sales of TCG products and hobby merchandise directly on{" "}
              <strong className="text-white underline">B2B.Hatake.Shop</strong>.
            </div>
          </div>
        </div>
        <span className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-amber-400 px-3.5 py-2 text-xs font-bold text-slate-950">
          Visit B2B.Hatake.Shop <ExternalLink className="h-3.5 w-3.5" />
        </span>
      </a>

      {/* View-Only Banner */}
      {isReadOnly && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-indigo-500/40 bg-indigo-500/10 p-3.5 text-xs text-indigo-200">
          <div className="flex items-center gap-2">
            <Eye className="h-4 w-4 text-indigo-400 shrink-0" />
            <span>
              You are viewing a <strong>read-only shared B2B report</strong>
              {sharedPlan.ownerEmail ? ` by ${sharedPlan.ownerEmail}` : ""}.
            </span>
          </div>
          <button
            type="button"
            onClick={onClearSharedPlan}
            className="rounded-lg bg-indigo-500 px-3 py-1 font-semibold text-white hover:bg-indigo-400"
          >
            Exit View-Only
          </button>
        </div>
      )}

      {/* Demo Only Banner when logged out */}
      {!user && !isReadOnly && (
        <motion.div
          initial={{ opacity: 0, y: -4 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border border-amber-500/40 bg-amber-500/10 p-3.5 text-xs"
        >
          <div className="flex items-start gap-2.5 text-amber-200">
            <Lock className="h-4 w-4 text-amber-400 shrink-0 mt-0.5" />
            <div>
              <strong>Demo Mode Only:</strong> You can test calculations freely while logged out.
              Sign in to save plans to your account and generate shareable view-only reports.
            </div>
          </div>
          <button
            type="button"
            onClick={onOpenAuth}
            className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl bg-amber-400 px-3.5 py-2 font-bold text-slate-950 hover:bg-amber-300"
          >
            <LogIn className="h-3.5 w-3.5" />
            Sign In to Save
          </button>
        </motion.div>
      )}

      {/* Saved Plans Selector (Signed-In) */}
      {user && savedPlans.length > 0 && !isReadOnly && (
        <section className="rounded-2xl border border-slate-800 bg-slate-900/70 p-3.5 space-y-2">
          <div className="flex items-center gap-2 text-xs font-bold text-white">
            <FolderOpen className="h-4 w-4 text-amber-400" />
            Saved Plans in Your Account
          </div>
          <div className="flex gap-2 overflow-x-auto no-scrollbar pb-0.5">
            {savedPlans.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => loadSavedPlan(p)}
                className="shrink-0 rounded-xl border border-slate-800 bg-slate-950 px-3 py-2 text-left text-[11px] hover:border-amber-500/50"
              >
                <div className="font-semibold text-white">{p.planName}</div>
                <div className="text-emerald-400">
                  Net: €{Number(p.result?.summary?.netProfit || 0).toFixed(2)}
                </div>
              </button>
            ))}
          </div>
        </section>
      )}

      {/* Calculator Form (Hidden in Read-Only) */}
      {!isReadOnly && (
        <section className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4 space-y-3">
          <label className="block space-y-1 text-xs">
            <span className="text-slate-400">Plan / Shipment Name</span>
            <input
              type="text"
              value={planName}
              onChange={(e) => setPlanName(e.target.value)}
              className="w-full rounded-xl border border-slate-800 bg-slate-950 px-3 py-2 font-semibold text-white"
            />
          </label>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 text-xs">
            <label className="space-y-1">
              <span className="text-slate-400">Freight (€)</span>
              <input
                type="number"
                value={freightCost}
                onChange={(e) => setFreightCost(e.target.value)}
                className="w-full rounded-xl border border-slate-800 bg-slate-950 px-3 py-2 text-white"
              />
            </label>
            <label className="space-y-1">
              <span className="text-slate-400">Customs Duty (%)</span>
              <input
                type="number"
                step="0.1"
                value={customsDutyPct}
                onChange={(e) => setCustomsDutyPct(e.target.value)}
                className="w-full rounded-xl border border-slate-800 bg-slate-950 px-3 py-2 text-white"
              />
            </label>
            <label className="space-y-1">
              <span className="text-slate-400">VAT (%)</span>
              <input
                type="number"
                step="0.5"
                value={vatPct}
                onChange={(e) => setVatPct(e.target.value)}
                className="w-full rounded-xl border border-slate-800 bg-slate-950 px-3 py-2 text-white"
              />
            </label>
            <label className="space-y-1">
              <span className="text-slate-400">Channel Fee (%)</span>
              <input
                type="number"
                step="0.5"
                value={marketplaceFeePct}
                onChange={(e) => setMarketplaceFeePct(e.target.value)}
                className="w-full rounded-xl border border-slate-800 bg-slate-950 px-3 py-2 text-white"
              />
            </label>
            <label className="space-y-1">
              <span className="text-slate-400">Target Margin (%)</span>
              <input
                type="number"
                step="1"
                value={targetMarginPct}
                onChange={(e) => setTargetMarginPct(e.target.value)}
                className="w-full rounded-xl border border-slate-800 bg-slate-950 px-3 py-2 text-white"
              />
            </label>
            <label className="space-y-1">
              <span className="text-slate-400">Shipping Split</span>
              <select
                value={allocationMethod}
                onChange={(e) => setAllocationMethod(e.target.value)}
                className="w-full rounded-xl border border-slate-800 bg-slate-950 px-3 py-2 text-white"
              >
                <option value="value">By Value</option>
                <option value="quantity">By Quantity</option>
              </select>
            </label>
          </div>

          {/* Line Items */}
          <div className="pt-2 border-t border-slate-800 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-bold text-white">
                Inventory, Future Shipments &amp; Expected Sell-Through
              </span>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setImportOpen((v) => !v)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-500/40 bg-indigo-500/10 px-2.5 py-1 text-[11px] font-semibold text-indigo-300 hover:bg-indigo-500/20"
                >
                  <FileSpreadsheet className="h-3 w-3" />
                  Import Google Docs/Sheets
                </button>
                <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1 text-[11px] font-medium text-slate-300 hover:bg-slate-800">
                  <Upload className="h-3 w-3" />
                  Upload CSV
                  <input
                    type="file"
                    accept=".csv,text/csv"
                    onChange={handleCsvUpload}
                    className="hidden"
                  />
                </label>
                <button
                  type="button"
                  onClick={addItem}
                  className="inline-flex items-center gap-1 rounded-lg bg-slate-800 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-slate-700"
                >
                  <Plus className="h-3 w-3" /> Add Line
                </button>
              </div>
            </div>

            {importOpen && (
              <form
                onSubmit={handleGoogleDocImport}
                className="rounded-xl border border-indigo-500/30 bg-slate-950 p-3 space-y-2.5 text-xs"
              >
                <div className="font-semibold text-indigo-300">
                  Import from Google Sheets / Google Docs
                </div>
                <input
                  type="url"
                  value={googleDocUrl}
                  onChange={(e) => setGoogleDocUrl(e.target.value)}
                  placeholder="https://docs.google.com/spreadsheets/d/... (shared link)"
                  className="w-full rounded-lg border border-slate-800 bg-slate-900 px-3 py-2 text-white placeholder-slate-500"
                />
                <div className="text-[11px] text-slate-400">
                  Or paste rows directly from Google Sheets (Product Name, Quantity, Price Per Unit):
                </div>
                <textarea
                  rows={4}
                  value={pastedRows}
                  onChange={(e) => setPastedRows(e.target.value)}
                  placeholder={"Penny Sleeves\t400\t0.3\n3x3 binders PINK\t25\t6.5\n25pcs 35pt Top-loaders\t500\t0.77"}
                  className="w-full rounded-lg border border-slate-800 bg-slate-900 p-2.5 font-mono text-[11px] text-white placeholder-slate-500"
                />
                {importError && (
                  <div className="text-[11px] text-rose-400">{importError}</div>
                )}
                <div className="flex gap-2">
                  <button
                    type="submit"
                    disabled={importing}
                    className="rounded-lg bg-indigo-500 px-3 py-1.5 font-bold text-white hover:bg-indigo-400 disabled:opacity-50"
                  >
                    {importing ? "Importing..." : "Import Rows"}
                  </button>
                  <button
                    type="button"
                    onClick={() => setImportOpen(false)}
                    className="rounded-lg border border-slate-700 px-3 py-1.5 text-slate-300"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            )}

            <div className="space-y-2">
              {items.map((it, idx) => (
                <div
                  key={idx}
                  className="rounded-xl border border-slate-800 bg-slate-950/70 p-2.5 text-xs space-y-2"
                >
                  <div className="grid grid-cols-12 gap-1.5 items-center">
                    <input
                      type="text"
                      placeholder="SKU"
                      value={it.sku}
                      onChange={(e) => updateItem(idx, "sku", e.target.value)}
                      className="col-span-4 sm:col-span-3 rounded-lg border border-slate-800 bg-slate-900 px-2 py-1.5 font-mono text-[11px] text-amber-300"
                    />
                    <input
                      type="text"
                      placeholder="Product name"
                      value={it.name}
                      onChange={(e) => updateItem(idx, "name", e.target.value)}
                      className="col-span-7 sm:col-span-8 rounded-lg border border-slate-800 bg-slate-900 px-2 py-1.5 text-white"
                    />
                    <button
                      type="button"
                      onClick={() => removeItem(idx)}
                      className="col-span-1 flex justify-center text-slate-500 hover:text-rose-400"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-6 gap-1.5">
                    <label className="space-y-0.5">
                      <span className="text-[10px] text-slate-400">Current Inv</span>
                      <input
                        type="number"
                        min={0}
                        value={it.inventoryQty}
                        onChange={(e) => updateItem(idx, "inventoryQty", Number(e.target.value))}
                        className="w-full rounded-lg border border-slate-800 bg-slate-900 px-2 py-1 text-white"
                      />
                    </label>
                    <label className="space-y-0.5">
                      <span className="text-[10px] text-slate-400">Future Ship</span>
                      <input
                        type="number"
                        min={0}
                        value={it.futureShipmentQty}
                        onChange={(e) => updateItem(idx, "futureShipmentQty", Number(e.target.value))}
                        className="w-full rounded-lg border border-slate-800 bg-slate-900 px-2 py-1 text-white"
                      />
                    </label>
                    <label className="space-y-0.5">
                      <span className="text-[10px] text-slate-400">ETA / Wave</span>
                      <input
                        type="text"
                        placeholder="e.g. Feb 15"
                        value={it.shipmentEta || ""}
                        onChange={(e) => updateItem(idx, "shipmentEta", e.target.value)}
                        className="w-full rounded-lg border border-slate-800 bg-slate-900 px-2 py-1 text-white"
                      />
                    </label>
                    <label className="space-y-0.5">
                      <span className="text-[10px] text-slate-400">You Pay (€)</span>
                      <input
                        type="number"
                        step="0.01"
                        min={0}
                        value={it.unitCost}
                        onChange={(e) => updateItem(idx, "unitCost", Number(e.target.value))}
                        className="w-full rounded-lg border border-slate-800 bg-slate-900 px-2 py-1 text-white"
                      />
                    </label>
                    <label className="space-y-0.5">
                      <span className="text-[10px] text-slate-400">Sell For (€)</span>
                      <input
                        type="number"
                        step="0.01"
                        min={0}
                        placeholder="Auto"
                        value={it.sellPrice ?? ""}
                        onChange={(e) => updateItem(idx, "sellPrice", e.target.value)}
                        className="w-full rounded-lg border border-slate-800 bg-slate-900 px-2 py-1 text-amber-300 font-semibold"
                      />
                    </label>
                    <label className="space-y-0.5">
                      <span className="text-[10px] text-slate-400">Sell-Through %</span>
                      <input
                        type="number"
                        min={1}
                        max={100}
                        value={it.expectedSellPct}
                        onChange={(e) => updateItem(idx, "expectedSellPct", Number(e.target.value))}
                        className="w-full rounded-lg border border-slate-800 bg-slate-900 px-2 py-1 text-emerald-300 font-semibold"
                      />
                    </label>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={calculate}
              disabled={loading || items.length === 0}
              className="inline-flex flex-1 sm:flex-none items-center justify-center gap-2 rounded-xl bg-emerald-400 px-5 py-2.5 text-xs font-bold text-slate-950 transition hover:bg-emerald-300 disabled:opacity-50"
            >
              <Calculator className="h-4 w-4" />
              {loading ? "Calculating..." : "Calculate Brutto & Net Profit"}
            </button>

            {result && (
              <>
                <button
                  type="button"
                  onClick={saveToAccount}
                  disabled={saving}
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-amber-500/40 bg-amber-500/10 px-4 py-2.5 text-xs font-bold text-amber-300 hover:bg-amber-500/20 disabled:opacity-50"
                >
                  <Save className="h-4 w-4" />
                  {user ? (saving ? "Saving..." : "Save to Account") : "Sign In to Save"}
                </button>
                <button
                  type="button"
                  onClick={recordToLedger}
                  disabled={recordingLedger}
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-indigo-500/40 bg-indigo-500/10 px-4 py-2.5 text-xs font-bold text-indigo-300 hover:bg-indigo-500/20 disabled:opacity-50"
                >
                  <BookOpen className="h-4 w-4" />
                  {user
                    ? recordingLedger
                      ? "Recording..."
                      : "Record to Bookkeeping"
                    : "Sign In for Ledger"}
                </button>
              </>
            )}
          </div>

          {shareUrl && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-xs">
              <span className="truncate font-mono text-emerald-200">
                View-Only Link: {shareUrl}
              </span>
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard?.writeText(shareUrl);
                  setCopiedShare(true);
                  setTimeout(() => setCopiedShare(false), 1500);
                }}
                className="inline-flex items-center gap-1 rounded-lg bg-emerald-500 px-2.5 py-1 font-bold text-slate-950"
              >
                {copiedShare ? <Check className="h-3 w-3" /> : <Share2 className="h-3 w-3" />}
                {copiedShare ? "Copied" : "Copy Link"}
              </button>
            </div>
          )}
        </section>
      )}

      {/* Results */}
      {activeResult?.summary && (
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-white">Profit &amp; Landed-Cost Breakdown</h2>
            <button
              type="button"
              onClick={downloadViewOnlyFile}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-semibold text-slate-200 hover:bg-slate-800"
            >
              <Download className="h-3.5 w-3.5 text-amber-400" />
              Download View-Only File
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-3">
              <div className="text-[11px] text-slate-400">Inv + Future Units</div>
              <div className="text-base font-bold text-white">
                {activeResult.summary.totalInventoryUnits} + {activeResult.summary.totalFutureUnits}
              </div>
            </div>
            <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-3">
              <div className="text-[11px] text-slate-400">Expected Pay (incl. VAT)</div>
              <div className="text-base font-bold text-amber-400">
                €{activeResult.summary.totalLandedInclVat.toFixed(2)}
              </div>
            </div>
            <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-3">
              <div className="text-[11px] text-slate-400">Brutto Profit</div>
              <div className="text-base font-bold text-emerald-400">
                €{activeResult.summary.bruttoProfit.toFixed(2)}
              </div>
            </div>
            <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-3">
              <div className="text-[11px] text-slate-400">Net Profit</div>
              <div className="text-base font-bold text-sky-400">
                €{activeResult.summary.netProfit.toFixed(2)}
              </div>
            </div>
          </div>

          <div className="space-y-2">
            {activeResult.items.map((row, idx) => (
              <div
                key={idx}
                className="rounded-2xl border border-slate-800 bg-slate-900/70 p-3.5 text-xs space-y-2"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span className="font-mono text-[11px] text-amber-400 mr-2">
                      {row.sku}
                    </span>
                    <span className="font-bold text-white">{row.name}</span>
                    <span className="ml-2 text-slate-400">
                      ({row.inventoryQty} inv + {row.futureShipmentQty} future · {row.expectedSellPct}% sell)
                    </span>
                  </div>
                  <div className="text-right">
                    <span className="text-[11px] text-slate-400">
                      {row.sellPrice ? "Sell For: " : "Rec. Retail: "}
                    </span>
                    <span className="font-bold text-white">
                      €{(row.activeSellInclVat ?? row.recommendedRetailInclVat).toFixed(2)}
                    </span>
                  </div>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 rounded-xl bg-slate-950 p-2.5 text-[11px]">
                  <div>
                    <div className="text-slate-400">Landed ex-VAT</div>
                    <div className="font-semibold text-white">
                      €{row.unitLandedExVat.toFixed(2)} / ea
                    </div>
                  </div>
                  <div>
                    <div className="text-slate-400">Brutto Profit</div>
                    <div className="font-bold text-emerald-400">
                      €{row.bruttoProfit.toFixed(2)}
                    </div>
                  </div>
                  <div>
                    <div className="text-slate-400">Net Profit</div>
                    <div className="font-bold text-sky-400">
                      €{row.netProfit.toFixed(2)}
                    </div>
                  </div>
                  <div>
                    <div className="text-slate-400">Live Market</div>
                    <div className="font-semibold text-amber-300">
                      {row.liveMarketPrice != null
                        ? `$${row.liveMarketPrice.toFixed(2)}`
                        : "No SKU match"}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* TCG & Merchandise Bookkeeping Ledger */}
      {user && !isReadOnly && (
        <section className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-sm font-bold text-white">
              <BookOpen className="h-4 w-4 text-indigo-400" />
              TCG &amp; Merchandise Bookkeeping Ledger
            </div>
            {ledger.length > 0 && (
              <button
                type="button"
                onClick={exportLedgerCsv}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs font-semibold text-slate-200 hover:bg-slate-800"
              >
                <Download className="h-3.5 w-3.5 text-emerald-400" />
                Export Accounting CSV
              </button>
            )}
          </div>
          {ledger.length === 0 ? (
            <p className="text-xs text-slate-400">
              No bookkeeping records yet. Calculate a shipment above and click{" "}
              <strong className="text-indigo-300">Record to Bookkeeping</strong> to save
              your merchandise value, freight/duty, VAT, and profit history.
            </p>
          ) : (
            <div className="space-y-2">
              {ledger.map((entry) => (
                <div
                  key={entry.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-800 bg-slate-950 p-3 text-xs"
                >
                  <div>
                    <div className="font-semibold text-white">
                      {entry.reference}{" "}
                      <span className="ml-1.5 rounded bg-indigo-500/15 px-1.5 py-0.5 text-[10px] text-indigo-300">
                        {entry.status}
                      </span>
                    </div>
                    <div className="mt-0.5 text-[11px] text-slate-400">
                      {entry.entryDate} · Merch Value: €{Number(entry.merchandiseValue).toFixed(2)} ·
                      Freight/Duty: €{Number(entry.freightDuty).toFixed(2)} · VAT: €
                      {Number(entry.vatAmount).toFixed(2)}
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="text-right">
                      <div className="font-bold text-emerald-400">
                        Brutto: €{Number(entry.bruttoProfit).toFixed(2)}
                      </div>
                      <div className="text-[11px] text-sky-400">
                        Net: €{Number(entry.netProfit).toFixed(2)}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => deleteLedgerEntry(entry.id)}
                      className="text-slate-500 hover:text-rose-400"
                      title="Delete entry"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
