import React, { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, Search, Layers, Hash, Sparkles } from "lucide-react";

export default function SearchModal({
  open,
  onClose,
  categories = [],
  onApplySearch,
}) {
  const [formMode, setFormMode] = useState("all"); // "all" | "expansion" | "collector"

  // Form 1: All Information
  const [allQuery, setAllQuery] = useState("");
  const [allCategory, setAllCategory] = useState("");
  const [allKind, setAllKind] = useState("");
  const [allExpansion, setAllExpansion] = useState("");
  const [allCollector, setAllCollector] = useState("");

  // Form 2: Set Code / Expansion Only
  const [expansionQuery, setExpansionQuery] = useState("");

  // Form 3: Collector Number Only
  const [collectorQuery, setCollectorQuery] = useState("");

  function handleSubmit(e) {
    e.preventDefault();
    if (formMode === "all") {
      onApplySearch({
        q: allQuery.trim(),
        categoryId: allCategory,
        productKind: allKind,
        expansion: allExpansion.trim(),
        collectorNumber: allCollector.trim(),
      });
    } else if (formMode === "expansion") {
      onApplySearch({
        q: "",
        categoryId: "",
        productKind: "",
        expansion: expansionQuery.trim(),
        collectorNumber: "",
      });
    } else {
      onApplySearch({
        q: "",
        categoryId: "",
        productKind: "",
        expansion: "",
        collectorNumber: collectorQuery.trim(),
      });
    }
    onClose();
  }

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/80 p-0 sm:p-4 backdrop-blur-md"
        >
          <motion.div
            initial={{ y: 40, opacity: 0, scale: 0.97 }}
            animate={{ y: 0, opacity: 1, scale: 1 }}
            exit={{ y: 40, opacity: 0, scale: 0.97 }}
            transition={{ type: "spring", stiffness: 320, damping: 28 }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg rounded-t-3xl sm:rounded-3xl border border-slate-800 bg-slate-900/95 p-5 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Search className="h-4 w-4 text-amber-400" />
                <h2 className="text-base font-bold text-white">
                  Choose Search Mode
                </h2>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="rounded-full bg-slate-800 p-1.5 text-slate-400 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* 3 Search Forms Selector */}
            <div className="mt-4 grid grid-cols-3 gap-1.5 rounded-2xl border border-slate-800 bg-slate-950 p-1">
              <button
                type="button"
                onClick={() => setFormMode("all")}
                className={`flex flex-col items-center gap-1 rounded-xl py-2 px-1 text-[11px] font-semibold transition ${
                  formMode === "all"
                    ? "bg-amber-400 text-slate-950"
                    : "text-slate-400 hover:text-white"
                }`}
              >
                <Sparkles className="h-3.5 w-3.5" />
                <span>All Info</span>
              </button>
              <button
                type="button"
                onClick={() => setFormMode("expansion")}
                className={`flex flex-col items-center gap-1 rounded-xl py-2 px-1 text-[11px] font-semibold transition ${
                  formMode === "expansion"
                    ? "bg-amber-400 text-slate-950"
                    : "text-slate-400 hover:text-white"
                }`}
              >
                <Layers className="h-3.5 w-3.5" />
                <span>Set / Expansion</span>
              </button>
              <button
                type="button"
                onClick={() => setFormMode("collector")}
                className={`flex flex-col items-center gap-1 rounded-xl py-2 px-1 text-[11px] font-semibold transition ${
                  formMode === "collector"
                    ? "bg-amber-400 text-slate-950"
                    : "text-slate-400 hover:text-white"
                }`}
              >
                <Hash className="h-3.5 w-3.5" />
                <span>Collector #</span>
              </button>
            </div>

            <form onSubmit={handleSubmit} className="mt-4 space-y-3">
              {formMode === "all" && (
                <div className="space-y-2.5">
                  <label className="block space-y-1">
                    <span className="text-[11px] font-medium text-slate-400">
                      Card / Product Name or Keyword
                    </span>
                    <input
                      type="text"
                      value={allQuery}
                      onChange={(e) => setAllQuery(e.target.value)}
                      placeholder="e.g. Charizard, Black Lotus, Booster Box..."
                      className="w-full rounded-xl border border-slate-800 bg-slate-950 px-3 py-2.5 text-xs text-white placeholder-slate-500 focus:border-amber-500/60 focus:outline-none"
                    />
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    <label className="block space-y-1">
                      <span className="text-[11px] font-medium text-slate-400">
                        Game
                      </span>
                      <select
                        value={allCategory}
                        onChange={(e) => setAllCategory(e.target.value)}
                        className="w-full rounded-xl border border-slate-800 bg-slate-950 px-3 py-2.5 text-xs text-white"
                      >
                        <option value="">All Games</option>
                        {categories.map((c) => (
                          <option key={c.categoryId} value={c.categoryId}>
                            {c.displayName || c.name}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label className="block space-y-1">
                      <span className="text-[11px] font-medium text-slate-400">
                        Product Kind
                      </span>
                      <select
                        value={allKind}
                        onChange={(e) => setAllKind(e.target.value)}
                        className="w-full rounded-xl border border-slate-800 bg-slate-950 px-3 py-2.5 text-xs text-white"
                      >
                        <option value="">All (Singles &amp; Sealed)</option>
                        <option value="singles">Singles Only</option>
                        <option value="sealed">Sealed Only</option>
                      </select>
                    </label>
                  </div>
                  {/* Set/Expansion and Collector Number on the same row */}
                  <div className="grid grid-cols-2 gap-2">
                    <label className="block space-y-1">
                      <span className="text-[11px] font-medium text-slate-400">
                        Set / Expansion
                      </span>
                      <input
                        type="text"
                        value={allExpansion}
                        onChange={(e) => setAllExpansion(e.target.value)}
                        placeholder="e.g. BSS, Base Set, OP01"
                        className="w-full rounded-xl border border-slate-800 bg-slate-950 px-3 py-2.5 text-xs text-white placeholder-slate-500 focus:border-amber-500/60 focus:outline-none"
                      />
                    </label>
                    <label className="block space-y-1">
                      <span className="text-[11px] font-medium text-slate-400">
                        Collector Number
                      </span>
                      <input
                        type="text"
                        value={allCollector}
                        onChange={(e) => setAllCollector(e.target.value)}
                        placeholder="e.g. 4/102, 001/102"
                        className="w-full rounded-xl border border-slate-800 bg-slate-950 px-3 py-2.5 text-xs font-mono text-white placeholder-slate-500 focus:border-amber-500/60 focus:outline-none"
                      />
                    </label>
                  </div>
                </div>
              )}

              {formMode === "expansion" && (
                <label className="block space-y-1.5">
                  <span className="text-[11px] font-medium text-slate-400">
                    Set Code or Expansion Name Only
                  </span>
                  <input
                    type="text"
                    required
                    autoFocus
                    value={expansionQuery}
                    onChange={(e) => setExpansionQuery(e.target.value)}
                    placeholder="e.g. Base Set, BSS, Phantasmal Flames, STBL, OP01..."
                    className="w-full rounded-xl border border-slate-800 bg-slate-950 px-3 py-3 text-sm text-white placeholder-slate-500 focus:border-amber-500/60 focus:outline-none"
                  />
                  <p className="text-[11px] text-slate-500">
                    Matches cards &amp; sealed products from that set code or expansion.
                  </p>
                </label>
              )}

              {formMode === "collector" && (
                <label className="block space-y-1.5">
                  <span className="text-[11px] font-medium text-slate-400">
                    Collector Number Only
                  </span>
                  <input
                    type="text"
                    required
                    autoFocus
                    value={collectorQuery}
                    onChange={(e) => setCollectorQuery(e.target.value)}
                    placeholder="e.g. 001/102, 4/102, 245, CT1-EN002..."
                    className="w-full rounded-xl border border-slate-800 bg-slate-950 px-3 py-3 text-sm font-mono text-white placeholder-slate-500 focus:border-amber-500/60 focus:outline-none"
                  />
                  <p className="text-[11px] text-slate-500">
                    Finds exact cards matching this collector number across all sets.
                  </p>
                </label>
              )}

              <button
                type="submit"
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-amber-400 py-2.5 text-xs font-bold text-slate-950 transition hover:bg-amber-300"
              >
                <Search className="h-4 w-4" />
                Search Catalog
              </button>
            </form>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
