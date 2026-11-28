import React from "react";
import { motion } from "framer-motion";
import {
  ExternalLink,
  Layers,
  Database,
  Calculator,
  Mail,
  ArrowRight,
  Clock,
  KeyRound,
} from "lucide-react";

export default function PortalView({
  portals,
  contacts,
  health,
  categories = [],
  onNavigate,
  onSelectCategory,
}) {
  const hatakeSites = portals.filter((p) => p.universe === "Hatake");
  const glimmerSites = portals.filter((p) => p.universe === "Glimmerfall");

  return (
    <div className="space-y-6">
      {/* Hero */}
      <motion.section
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35 }}
        className="relative overflow-hidden rounded-3xl border border-slate-800/90 bg-gradient-to-br from-slate-900 via-slate-950 to-amber-950/30 p-5 sm:p-7 shadow-2xl shadow-black/40"
      >
        <div className="flex items-center gap-3">
          <img
            src="/logo.webp"
            alt="Hatake.eu"
            className="h-12 w-12 rounded-2xl object-cover ring-2 ring-amber-400/40 shadow-lg shadow-amber-500/10"
          />
          <div className="inline-flex items-center gap-2 rounded-full border border-amber-500/30 bg-amber-500/10 px-3 py-1 text-[11px] font-semibold text-amber-300">
            <Layers className="h-3.5 w-3.5" />
            <span>https://hatake.eu — Central Gateway</span>
          </div>
        </div>

        <h1 className="mt-4 text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
          Hatake &amp; Glimmerfall Multiverse Portal
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-slate-300 leading-relaxed">
          Price, buy, and sell trading cards with our B2B Catalog &amp;
          Market-Pricing API — alongside a unified portal for every storefront,
          arena, and community in the Hatake &amp; Glimmerfall multiverse.
        </p>

        {/* Live Metrics */}
        <div className="mt-5 grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          <div className="rounded-2xl border border-slate-800 bg-slate-950/70 p-3">
            <div className="text-[11px] text-slate-400">Multiverse Sites</div>
            <div className="mt-0.5 text-lg font-bold text-white">
              {portals.length}
            </div>
          </div>
          <div className="rounded-2xl border border-slate-800 bg-slate-950/70 p-3">
            <div className="text-[11px] text-slate-400">Synced Products</div>
            <div className="mt-0.5 text-lg font-bold text-amber-400">
              {health?.counts?.products
                ? health.counts.products.toLocaleString()
                : "—"}
            </div>
          </div>
          <div className="rounded-2xl border border-slate-800 bg-slate-950/70 p-3">
            <div className="text-[11px] text-slate-400">Live Price Rows</div>
            <div className="mt-0.5 text-lg font-bold text-emerald-400">
              {health?.counts?.prices
                ? health.counts.prices.toLocaleString()
                : "—"}
            </div>
          </div>
          <div className="rounded-2xl border border-slate-800 bg-slate-950/70 p-3">
            <div className="text-[11px] text-slate-400 flex items-center gap-1">
              <Clock className="h-3 w-3" /> Sync Cadence
            </div>
            <div className="mt-0.5 text-sm font-bold text-slate-100">
              1x / Day (04:00 UTC)
            </div>
          </div>
        </div>

        {/* Quick Actions */}
        <div className="mt-5 flex flex-wrap gap-2.5">
          <button
            type="button"
            onClick={() => onNavigate("catalog")}
            className="inline-flex items-center gap-2 rounded-xl bg-amber-400 px-4 py-2.5 text-xs font-bold text-slate-950 transition hover:bg-amber-300 active:scale-[0.98]"
          >
            <Database className="h-4 w-4" />
            Explore Live Catalog
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => onNavigate("api")}
            className="inline-flex items-center gap-2 rounded-xl border border-amber-500/40 bg-amber-500/10 px-4 py-2.5 text-xs font-semibold text-amber-300 transition hover:bg-amber-500/20"
          >
            <KeyRound className="h-4 w-4" />
            API Key ($6.90/mo)
          </button>
          <button
            type="button"
            onClick={() => onNavigate("finances")}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-900 px-4 py-2.5 text-xs font-semibold text-slate-100 transition hover:border-slate-600 hover:bg-slate-800"
          >
            <Calculator className="h-4 w-4 text-emerald-400" />
            Finances &amp; B2B SaaS
          </button>
        </div>
      </motion.section>

      {/* Hatake Ecosystem */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold uppercase tracking-wider text-amber-400">
            Hatake Ecosystem
          </h2>
          <span className="text-xs text-slate-400">Commerce &amp; Social</span>
        </div>
        <div className="grid gap-3 sm:grid-cols-3">
          {hatakeSites.map((site) => (
            <a
              key={site.id}
              href={site.url}
              target="_blank"
              rel="noopener noreferrer"
              className="group flex flex-col justify-between rounded-2xl border border-slate-800 bg-slate-900/70 p-4 transition hover:border-amber-500/50 hover:bg-slate-900"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="rounded-md bg-amber-500/15 px-2 py-0.5 text-[10px] font-semibold text-amber-300">
                    {site.badge}
                  </span>
                  <ExternalLink className="h-4 w-4 text-slate-500 group-hover:text-amber-400 transition" />
                </div>
                <h3 className="mt-2.5 text-base font-bold text-white">
                  {site.name}
                </h3>
                <p className="mt-1 text-xs text-slate-400 leading-relaxed">
                  {site.description}
                </p>
              </div>
              <div className="mt-3 pt-2.5 border-t border-slate-800/80 text-xs font-medium text-amber-300 truncate">
                {site.domain}
              </div>
            </a>
          ))}
        </div>
      </section>

      {/* Glimmerfall Multiverse */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold uppercase tracking-wider text-indigo-400">
            Glimmerfall Multiverse
          </h2>
          <span className="text-xs text-slate-400">TCG, Arena &amp; Manga</span>
        </div>
        <div className="grid gap-3 sm:grid-cols-3">
          {glimmerSites.map((site) => (
            <a
              key={site.id}
              href={site.url}
              target="_blank"
              rel="noopener noreferrer"
              className="group flex flex-col justify-between rounded-2xl border border-slate-800 bg-slate-900/70 p-4 transition hover:border-indigo-500/50 hover:bg-slate-900"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="rounded-md bg-indigo-500/15 px-2 py-0.5 text-[10px] font-semibold text-indigo-300">
                    {site.badge}
                  </span>
                  <ExternalLink className="h-4 w-4 text-slate-500 group-hover:text-indigo-400 transition" />
                </div>
                <h3 className="mt-2.5 text-base font-bold text-white">
                  {site.name}
                </h3>
                <p className="mt-1 text-xs text-slate-400 leading-relaxed">
                  {site.description}
                </p>
              </div>
              <div className="mt-3 pt-2.5 border-t border-slate-800/80 text-xs font-medium text-indigo-300 truncate">
                {site.domain}
              </div>
            </a>
          ))}
        </div>
      </section>

      {/* Quick Game Categories */}
      {categories.length > 0 && (
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold uppercase tracking-wider text-emerald-400">
              Browse by Game
            </h2>
            <button
              type="button"
              onClick={() => onNavigate("catalog")}
              className="text-xs font-semibold text-amber-400 hover:underline"
            >
              Browse All Cards →
            </button>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-2">
            {categories.slice(0, 10).map((cat) => (
              <button
                key={cat.categoryId}
                type="button"
                onClick={() => onSelectCategory?.(cat.categoryId)}
                className="flex flex-col items-start rounded-2xl border border-slate-800 bg-slate-900/70 p-3 text-left transition hover:border-amber-500/50 hover:bg-slate-900"
              >
                <div className="text-xs font-bold text-white line-clamp-1">
                  {cat.displayName || cat.name}
                </div>
                <div className="mt-1 text-[11px] text-slate-400">
                  {Number(cat.productCount || 0).toLocaleString()} cards
                </div>
              </button>
            ))}
          </div>
        </section>
      )}

      {/* Quick Contacts */}
      <section className="rounded-2xl border border-slate-800 bg-slate-900/60 p-4">
        <div className="flex items-center justify-between gap-2 mb-3">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-300">
            <Mail className="h-4 w-4 text-amber-400" />
            Hatake.eu Contacts
          </div>
          <button
            type="button"
            onClick={() => onNavigate("contact")}
            className="text-xs font-semibold text-amber-400 hover:underline"
          >
            View Details →
          </button>
        </div>
        <div className="grid gap-2.5 sm:grid-cols-2">
          {contacts.map((c) => (
            <a
              key={c.email}
              href={`mailto:${c.email}`}
              className="flex items-center justify-between rounded-xl border border-slate-800 bg-slate-950/70 px-3.5 py-2.5 hover:border-amber-500/40"
            >
              <div>
                <div className="text-sm font-semibold text-white">{c.name}</div>
                <div className="text-xs text-slate-400">{c.role}</div>
              </div>
              <span className="text-xs font-mono text-amber-300">{c.email}</span>
            </a>
          ))}
        </div>
      </section>
    </div>
  );
}
