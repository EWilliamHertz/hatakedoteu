import React, { useState } from "react";
import {
  Calculator,
  BookOpen,
  Tag,
  FileText,
  Printer,
  Plus,
  Trash2,
  ArrowLeftRight,
} from "lucide-react";
import MarginsView from "./MarginsView.jsx";

const SUBTABS = [
  { id: "margins", label: "Margins", icon: Calculator },
  { id: "formulas", label: "Bookkeeping", icon: BookOpen },
  { id: "skus", label: "Buy/Sell & SKUs", icon: Tag },
  { id: "invoices", label: "PDF Invoices", icon: FileText },
];

export default function FinancesView({
  user,
  onOpenAuth,
  sharedPlan,
  onClearSharedPlan,
}) {
  const [subTab, setSubTab] = useState("margins");

  // Bookkeeping formula helper state
  const [formulaPreset, setFormulaPreset] = useState("eu_vat_25");
  const [grossAmount, setGrossAmount] = useState(1250);
  const [vatRate, setVatRate] = useState(25);
  const netExVat = grossAmount / (1 + vatRate / 100);
  const vatPortion = grossAmount - netExVat;

  // Buy / Sell & SKU Builder state
  const [skuGame, setSkuGame] = useState("PKM");
  const [skuSet, setSkuSet] = useState("PFL");
  const [skuNum, setSkuNum] = useState("001");
  const [skuCond, setSkuCond] = useState("NM");
  const [tradeMode, setTradeMode] = useState("sell");
  const [tradeQty, setTradeQty] = useState(4);
  const [tradeUnitPrice, setTradeUnitPrice] = useState(24.5);
  const customSku = `${skuGame}-${skuSet}-${skuNum}-${skuCond}`.toUpperCase();

  // PDF Invoice Builder state
  const [invoiceNumber, setInvoiceNumber] = useState("INV-2026-001");
  const [sellerName, setSellerName] = useState("Hatake.eu / Hatake AB");
  const [buyerName, setBuyerName] = useState("Nordic Cards Shop AB");
  const [buyerVat, setBuyerVat] = useState("SE559000123401");
  const [invoiceVatPct, setInvoiceVatPct] = useState(25);
  const [invoiceLines, setInvoiceLines] = useState([
    { sku: "PKM-PFL-ETB", desc: "Phantasmal Flames Elite Trainer Box", qty: 10, price: 42.0 },
    { sku: "ACC-SLV-100", desc: "Penny Sleeves (100ct Pack)", qty: 100, price: 0.9 },
  ]);

  const subtotal = invoiceLines.reduce(
    (acc, l) => acc + Number(l.qty || 0) * Number(l.price || 0),
    0
  );
  const invoiceVatAmount = subtotal * (Number(invoiceVatPct || 0) / 100);
  const invoiceTotal = subtotal + invoiceVatAmount;

  function printInvoicePdf() {
    const win = window.open("", "_blank", "width=900,height=700");
    if (!win) return;
    const rows = invoiceLines
      .map(
        (l) => `
      <tr>
        <td><code>${l.sku}</code></td>
        <td>${l.desc}</td>
        <td style="text-align:right">${l.qty}</td>
        <td style="text-align:right">€${Number(l.price).toFixed(2)}</td>
        <td style="text-align:right">€${(Number(l.qty) * Number(l.price)).toFixed(2)}</td>
      </tr>`
      )
      .join("");
    win.document.write(`<!doctype html>
<html><head><title>${invoiceNumber}</title>
<style>
  body{font-family:system-ui,sans-serif;padding:36px;color:#0f172a;max-width:820px;margin:0 auto;}
  .top{display:flex;justify-content:space-between;align-items:flex-start;border-bottom:2px solid #0f172a;padding-bottom:16px;}
  table{width:100%;border-collapse:collapse;margin-top:24px;font-size:13px;}
  th,td{border-bottom:1px solid #cbd5e1;padding:10px 6px;text-align:left;}
  th{background:#f8fafc;text-transform:uppercase;font-size:11px;color:#475569;}
  .totals{margin-top:20px;margin-left:auto;width:280px;font-size:14px;}
  .totals div{display:flex;justify-content:space-between;padding:4px 0;}
  .grand{font-weight:800;font-size:17px;border-top:2px solid #0f172a;padding-top:8px;margin-top:6px;}
</style></head><body>
  <div class="top">
    <div>
      <h1 style="margin:0;font-size:22px;">INVOICE ${invoiceNumber}</h1>
      <p style="margin:4px 0 0;color:#475569;">From: <strong>${sellerName}</strong></p>
      <p style="margin:2px 0 0;color:#475569;">Date: ${new Date().toISOString().slice(0, 10)}</p>
    </div>
    <div style="text-align:right;">
      <div style="font-size:12px;color:#64748b;">BILL TO</div>
      <strong>${buyerName}</strong><br/>
      <span style="font-size:12px;color:#475569;">VAT/Org: ${buyerVat}</span>
    </div>
  </div>
  <table>
    <thead><tr><th>SKU</th><th>Description</th><th style="text-align:right">Qty</th><th style="text-align:right">Unit (ex-VAT)</th><th style="text-align:right">Total</th></tr></thead>
    <tbody>${rows}</tbody>
  </table>
  <div class="totals">
    <div><span>Subtotal (ex-VAT)</span><span>€${subtotal.toFixed(2)}</span></div>
    <div><span>VAT (${invoiceVatPct}%)</span><span>€${invoiceVatAmount.toFixed(2)}</span></div>
    <div class="grand"><span>Total Due</span><span>€${invoiceTotal.toFixed(2)}</span></div>
  </div>
  <script>window.onload=function(){window.print();}</script>
</body></html>`);
    win.document.close();
  }

  return (
    <div className="space-y-4">
      {/* Finances Sub-Tabs */}
      <div className="flex gap-1.5 overflow-x-auto no-scrollbar rounded-2xl border border-slate-800 bg-slate-900/90 p-1.5">
        {SUBTABS.map((t) => {
          const Icon = t.icon;
          const active = subTab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setSubTab(t.id)}
              className={`inline-flex shrink-0 items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold transition ${
                active
                  ? "bg-amber-400 text-slate-950"
                  : "text-slate-300 hover:bg-slate-800"
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              {t.label}
            </button>
          );
        })}
      </div>

      {subTab === "margins" && (
        <MarginsView
          user={user}
          onOpenAuth={onOpenAuth}
          sharedPlan={sharedPlan}
          onClearSharedPlan={onClearSharedPlan}
        />
      )}

      {subTab === "formulas" && (
        <section className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4 space-y-4">
          <div>
            <h2 className="text-lg font-bold text-white">TCG Bookkeeping Formulas</h2>
            <p className="text-xs text-slate-400">
              Quick accounting formulas for VAT extraction, COGS, and margin scheme calculations.
            </p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
            <label className="space-y-1">
              <span className="text-slate-400">Formula Preset</span>
              <select
                value={formulaPreset}
                onChange={(e) => {
                  setFormulaPreset(e.target.value);
                  if (e.target.value === "eu_vat_25") setVatRate(25);
                  if (e.target.value === "eu_vat_19") setVatRate(19);
                  if (e.target.value === "margin_scheme") setVatRate(25);
                }}
                className="w-full rounded-xl border border-slate-800 bg-slate-950 px-3 py-2 text-white"
              >
                <option value="eu_vat_25">Standard EU VAT (25%)</option>
                <option value="eu_vat_19">EU VAT (19%)</option>
                <option value="margin_scheme">Singles Margin Scheme</option>
              </select>
            </label>
            <label className="space-y-1">
              <span className="text-slate-400">Gross Sale / Purchase (€)</span>
              <input
                type="number"
                value={grossAmount}
                onChange={(e) => setGrossAmount(Number(e.target.value))}
                className="w-full rounded-xl border border-slate-800 bg-slate-950 px-3 py-2 text-white"
              />
            </label>
            <label className="space-y-1">
              <span className="text-slate-400">VAT (%)</span>
              <input
                type="number"
                value={vatRate}
                onChange={(e) => setVatRate(Number(e.target.value))}
                className="w-full rounded-xl border border-slate-800 bg-slate-950 px-3 py-2 text-white"
              />
            </label>
          </div>
          <div className="grid grid-cols-2 gap-2.5 text-xs">
            <div className="rounded-xl border border-slate-800 bg-slate-950 p-3">
              <div className="text-slate-400">Net Amount (ex-VAT)</div>
              <div className="text-base font-bold text-emerald-400">€{netExVat.toFixed(2)}</div>
            </div>
            <div className="rounded-xl border border-slate-800 bg-slate-950 p-3">
              <div className="text-slate-400">Deductible / Payable VAT</div>
              <div className="text-base font-bold text-amber-400">€{vatPortion.toFixed(2)}</div>
            </div>
          </div>
          <div className="rounded-xl border border-slate-800 bg-slate-950 p-3 font-mono text-[11px] text-slate-300 space-y-1">
            <div>Net = Gross / (1 + VAT_Rate)</div>
            <div>Landed_Unit = (Goods + Freight + Duty) / Total_Units</div>
            <div>Brutto_Profit = Expected_Revenue_exVAT - Landed_Cost_exVAT</div>
            <div>Net_Profit = Brutto_Profit - Marketplace_Fees</div>
          </div>
        </section>
      )}

      {subTab === "skus" && (
        <section className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4 space-y-4">
          <div>
            <h2 className="text-lg font-bold text-white">Buy / Sell &amp; Custom SKU Builder</h2>
            <p className="text-xs text-slate-400">
              Standardize SKUs across your shop and calculate buy/sell totals.
            </p>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
            <input
              value={skuGame}
              onChange={(e) => setSkuGame(e.target.value)}
              placeholder="Game (PKM)"
              className="rounded-xl border border-slate-800 bg-slate-950 px-3 py-2 text-white"
            />
            <input
              value={skuSet}
              onChange={(e) => setSkuSet(e.target.value)}
              placeholder="Set (PFL)"
              className="rounded-xl border border-slate-800 bg-slate-950 px-3 py-2 text-white"
            />
            <input
              value={skuNum}
              onChange={(e) => setSkuNum(e.target.value)}
              placeholder="Number (001)"
              className="rounded-xl border border-slate-800 bg-slate-950 px-3 py-2 text-white"
            />
            <select
              value={skuCond}
              onChange={(e) => setSkuCond(e.target.value)}
              className="rounded-xl border border-slate-800 bg-slate-950 px-3 py-2 text-white"
            >
              <option value="NM">NM (Near Mint)</option>
              <option value="LP">LP (Lightly Played)</option>
              <option value="MP">MP (Moderately Played)</option>
              <option value="SEALED">SEALED</option>
            </select>
          </div>
          <div className="rounded-xl border border-amber-500/30 bg-slate-950 p-3 flex items-center justify-between">
            <span className="text-xs text-slate-400">Generated SKU:</span>
            <code className="font-mono text-sm font-bold text-amber-400">{customSku}</code>
          </div>
          <div className="grid grid-cols-3 gap-2 text-xs">
            <button
              type="button"
              onClick={() => setTradeMode(tradeMode === "sell" ? "buy" : "sell")}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-700 bg-slate-950 py-2 font-bold text-white"
            >
              <ArrowLeftRight className="h-3.5 w-3.5 text-amber-400" />
              {tradeMode === "sell" ? "Selling" : "Buying"}
            </button>
            <input
              type="number"
              value={tradeQty}
              onChange={(e) => setTradeQty(Number(e.target.value))}
              placeholder="Qty"
              className="rounded-xl border border-slate-800 bg-slate-950 px-3 py-2 text-white"
            />
            <input
              type="number"
              step="0.01"
              value={tradeUnitPrice}
              onChange={(e) => setTradeUnitPrice(Number(e.target.value))}
              placeholder="Unit €"
              className="rounded-xl border border-slate-800 bg-slate-950 px-3 py-2 text-white"
            />
          </div>
          <div className="rounded-xl border border-slate-800 bg-slate-950 p-3 text-xs flex justify-between">
            <span className="text-slate-400">
              Total ({tradeMode === "sell" ? "Sale" : "Purchase"}):
            </span>
            <strong className="text-emerald-400">
              €{(Number(tradeQty || 0) * Number(tradeUnitPrice || 0)).toFixed(2)}
            </strong>
          </div>
        </section>
      )}

      {subTab === "invoices" && (
        <section className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-white">Create PDF Invoice</h2>
            <button
              type="button"
              onClick={printInvoicePdf}
              className="inline-flex items-center gap-1.5 rounded-xl bg-amber-400 px-4 py-2 text-xs font-bold text-slate-950 hover:bg-amber-300"
            >
              <Printer className="h-4 w-4" />
              Generate / Save PDF
            </button>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
            <input
              value={invoiceNumber}
              onChange={(e) => setInvoiceNumber(e.target.value)}
              placeholder="Invoice #"
              className="rounded-xl border border-slate-800 bg-slate-950 px-3 py-2 text-white"
            />
            <input
              value={sellerName}
              onChange={(e) => setSellerName(e.target.value)}
              placeholder="Seller"
              className="rounded-xl border border-slate-800 bg-slate-950 px-3 py-2 text-white"
            />
            <input
              value={buyerName}
              onChange={(e) => setBuyerName(e.target.value)}
              placeholder="Buyer / Company"
              className="rounded-xl border border-slate-800 bg-slate-950 px-3 py-2 text-white"
            />
            <input
              value={buyerVat}
              onChange={(e) => setBuyerVat(e.target.value)}
              placeholder="Buyer VAT"
              className="rounded-xl border border-slate-800 bg-slate-950 px-3 py-2 text-white"
            />
          </div>
          <div className="space-y-2">
            {invoiceLines.map((l, idx) => (
              <div key={idx} className="grid grid-cols-12 gap-1.5 text-xs items-center">
                <input
                  value={l.sku}
                  onChange={(e) =>
                    setInvoiceLines((prev) =>
                      prev.map((x, i) => (i === idx ? { ...x, sku: e.target.value } : x))
                    )
                  }
                  className="col-span-3 rounded-lg border border-slate-800 bg-slate-950 px-2 py-1.5 font-mono text-amber-300"
                />
                <input
                  value={l.desc}
                  onChange={(e) =>
                    setInvoiceLines((prev) =>
                      prev.map((x, i) => (i === idx ? { ...x, desc: e.target.value } : x))
                    )
                  }
                  className="col-span-4 rounded-lg border border-slate-800 bg-slate-950 px-2 py-1.5 text-white"
                />
                <input
                  type="number"
                  value={l.qty}
                  onChange={(e) =>
                    setInvoiceLines((prev) =>
                      prev.map((x, i) => (i === idx ? { ...x, qty: Number(e.target.value) } : x))
                    )
                  }
                  className="col-span-2 rounded-lg border border-slate-800 bg-slate-950 px-2 py-1.5 text-white text-right"
                />
                <input
                  type="number"
                  step="0.01"
                  value={l.price}
                  onChange={(e) =>
                    setInvoiceLines((prev) =>
                      prev.map((x, i) => (i === idx ? { ...x, price: Number(e.target.value) } : x))
                    )
                  }
                  className="col-span-2 rounded-lg border border-slate-800 bg-slate-950 px-2 py-1.5 text-white text-right"
                />
                <button
                  type="button"
                  onClick={() =>
                    setInvoiceLines((prev) => prev.filter((_, i) => i !== idx))
                  }
                  className="col-span-1 flex justify-center text-slate-500 hover:text-rose-400"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
            <button
              type="button"
              onClick={() =>
                setInvoiceLines((prev) => [
                  ...prev,
                  { sku: "SKU-NEW", desc: "Item", qty: 1, price: 10 },
                ])
              }
              className="inline-flex items-center gap-1 rounded-lg bg-slate-800 px-2.5 py-1 text-[11px] font-semibold text-white"
            >
              <Plus className="h-3 w-3" /> Add Invoice Line
            </button>
          </div>
          <div className="rounded-xl border border-slate-800 bg-slate-950 p-3 text-xs flex flex-wrap justify-between gap-2">
            <span>Subtotal: €{subtotal.toFixed(2)}</span>
            <span>VAT ({invoiceVatPct}%): €{invoiceVatAmount.toFixed(2)}</span>
            <strong className="text-emerald-400">Total: €{invoiceTotal.toFixed(2)}</strong>
          </div>
        </section>
      )}
    </div>
  );
}
