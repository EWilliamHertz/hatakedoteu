import React, { useEffect, useState } from "react";
import { motion } from "framer-motion";
import {
  Search,
  X,
  ExternalLink,
  TrendingUp,
  Filter,
  ChevronLeft,
  ChevronRight,
  Layers,
  Package,
  SlidersHorizontal,
} from "lucide-react";
import SearchModal from "./SearchModal.jsx";

const GAME_FILTERS = {
  "1": {
    label: "Magic: The Gathering Filters",
    types: ["Creature", "Enchantment", "Sorcery", "Instant", "Planeswalker", "Artifact", "Land", "Battle"],
    colors: [
      { id: "White", label: "White", dot: "bg-amber-100" },
      { id: "Blue", label: "Blue", dot: "bg-sky-400" },
      { id: "Black", label: "Black", dot: "bg-zinc-600" },
      { id: "Red", label: "Red", dot: "bg-rose-500" },
      { id: "Green", label: "Green", dot: "bg-emerald-500" },
      { id: "Colorless", label: "Colorless", dot: "bg-slate-400" },
    ],
    rarities: [
      { id: "C", label: "Common" },
      { id: "U", label: "Uncommon" },
      { id: "R", label: "Rare" },
      { id: "M", label: "Mythic" },
    ],
  },
  "3": {
    label: "Pokémon Filters",
    types: ["Basic", "Stage 1", "Stage 2", "Trainer", "Energy", "Booster", "Elite Trainer Box"],
    colors: [
      { id: "Fire", label: "Fire", dot: "bg-orange-500" },
      { id: "Water", label: "Water", dot: "bg-sky-400" },
      { id: "Grass", label: "Grass", dot: "bg-emerald-500" },
      { id: "Lightning", label: "Lightning", dot: "bg-yellow-400" },
      { id: "Psychic", label: "Psychic", dot: "bg-purple-400" },
      { id: "Fighting", label: "Fighting", dot: "bg-amber-700" },
      { id: "Darkness", label: "Darkness", dot: "bg-zinc-600" },
      { id: "Metal", label: "Metal", dot: "bg-slate-400" },
      { id: "Dragon", label: "Dragon", dot: "bg-amber-400" },
      { id: "Colorless", label: "Colorless", dot: "bg-slate-200" },
    ],
    rarities: [],
  },
  "2": {
    label: "Yu-Gi-Oh! Filters",
    types: ["Monster", "Spell", "Trap", "Fusion", "Synchro", "Xyz", "Link"],
    colors: [
      { id: "LIGHT", label: "LIGHT", dot: "bg-amber-200" },
      { id: "DARK", label: "DARK", dot: "bg-purple-700" },
      { id: "FIRE", label: "FIRE", dot: "bg-rose-500" },
      { id: "WATER", label: "WATER", dot: "bg-sky-400" },
      { id: "EARTH", label: "EARTH", dot: "bg-amber-700" },
      { id: "WIND", label: "WIND", dot: "bg-emerald-400" },
      { id: "DIVINE", label: "DIVINE", dot: "bg-yellow-400" },
    ],
    rarities: [],
  },
  "68": {
    label: "One Piece Filters",
    types: ["Leader", "Character", "Event", "Stage", "Booster"],
    colors: [
      { id: "Red", label: "Red", dot: "bg-rose-500" },
      { id: "Green", label: "Green", dot: "bg-emerald-500" },
      { id: "Blue", label: "Blue", dot: "bg-sky-400" },
      { id: "Purple", label: "Purple", dot: "bg-purple-500" },
      { id: "Black", label: "Black", dot: "bg-zinc-600" },
      { id: "Yellow", label: "Yellow", dot: "bg-yellow-400" },
    ],
    rarities: [],
  },
  "71": {
    label: "Disney Lorcana Filters",
    types: ["Character", "Action", "Item", "Location", "Booster"],
    colors: [
      { id: "Amber", label: "Amber", dot: "bg-amber-400" },
      { id: "Amethyst", label: "Amethyst", dot: "bg-purple-500" },
      { id: "Emerald", label: "Emerald", dot: "bg-emerald-500" },
      { id: "Ruby", label: "Ruby", dot: "bg-rose-500" },
      { id: "Sapphire", label: "Sapphire", dot: "bg-sky-500" },
      { id: "Steel", label: "Steel", dot: "bg-slate-400" },
    ],
    rarities: [],
  },
};

const DEFAULT_PRODUCT_TYPES = ["Booster", "Box", "Deck", "Bundle", "Case"];
const SEALED_TYPES = [
  "Booster Box",
  "Booster Pack",
  "Collector Booster",
  "Elite Trainer Box",
  "Commander Deck",
  "Starter Deck",
  "Bundle",
  "Tin",
  "Case",
  "Prerelease",
  "Collection",
];

export default function CatalogView({
  categories: propCategories,
  selectedCat = "",
  onSelectCat,
}) {
  const [localCategories, setLocalCategories] = useState([]);
  const [localSelectedCat, setLocalSelectedCat] = useState("");
  const categories = propCategories?.length ? propCategories : localCategories;
  const activeCat = onSelectCat ? selectedCat : localSelectedCat;
  const setActiveCat = onSelectCat || setLocalSelectedCat;

  const [groups, setGroups] = useState([]);
  const [selectedGroup, setSelectedGroup] = useState("");
  const [productKind, setProductKind] = useState(""); // "" | "singles" | "sealed"
  const [sealedType, setSealedType] = useState("");
  const [cardType, setCardType] = useState("");
  const [color, setColor] = useState("");
  const [rarity, setRarity] = useState("");
  const [expansion, setExpansion] = useState("");
  const [collectorNumber, setCollectorNumber] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState("market_desc");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [products, setProducts] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [detail, setDetail] = useState(null);

  const activeFilters = GAME_FILTERS[activeCat] || null;

  // Reset to page 1 when filters or search change
  useEffect(() => {
    setPage(1);
  }, [query, activeCat, selectedGroup, productKind, sealedType, cardType, color, rarity, expansion, collectorNumber, sort]);

  useEffect(() => {
    if (propCategories?.length) return;
    fetch("/api/v1/catalog/categories?synced=true")
      .then((r) => {
        if (!r.ok) throw new Error(`HTTP ${r.status}`);
        return r.json();
      })
      .then((d) => setLocalCategories(d.results || []))
      .catch((err) => setErrorMsg(`Failed to load categories: ${err.message}`));
  }, [propCategories]);

  useEffect(() => {
    if (!activeCat) {
      setGroups([]);
      setSelectedGroup("");
      return;
    }
    fetch(`/api/v1/catalog/groups?categoryId=${activeCat}&limit=100`)
      .then((r) => r.json())
      .then((d) => setGroups(d.results || []))
      .catch(() => {});
  }, [activeCat]);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setErrorMsg("");
    const params = new URLSearchParams({
      limit: "24",
      page: String(page),
      sort,
    });
    if (query.trim()) params.set("q", query.trim());
    if (activeCat) params.set("categoryId", activeCat);
    if (selectedGroup) params.set("groupId", selectedGroup);
    if (productKind) params.set("productKind", productKind);
    if (sealedType) params.set("sealedType", sealedType);
    if (cardType) params.set("cardType", cardType);
    if (color) params.set("color", color);
    if (rarity) params.set("rarity", rarity);
    if (expansion) params.set("expansion", expansion);
    if (collectorNumber) params.set("collectorNumber", collectorNumber);

    fetch(`/api/v1/catalog/products?${params.toString()}`, {
      signal: controller.signal,
    })
      .then((r) => {
        if (!r.ok) throw new Error(`HTTP ${r.status}`);
        return r.json();
      })
      .then((d) => {
        setProducts(d.results || []);
        setTotal(d.total || 0);
        setTotalPages(d.totalPages || 1);
      })
      .catch((err) => {
        if (err.name !== "AbortError") {
          setErrorMsg(`Failed to load catalog products: ${err.message}`);
        }
      })
      .finally(() => setLoading(false));

    return () => controller.abort();
  }, [query, activeCat, selectedGroup, productKind, sealedType, cardType, color, rarity, expansion, collectorNumber, sort, page]);

  function openDetail(productId) {
    fetch(`/api/v1/catalog/products/${productId}`)
      .then((r) => r.json())
      .then((d) => setDetail(d))
      .catch(() => {});
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-bold text-white">Hatake Live Catalog</h1>
          <p className="text-xs text-slate-400">
            Daily-synced product IDs &amp; real-time market pricing ({total.toLocaleString()} matches)
          </p>
        </div>
      </div>

      {/* Search & Filters */}
      <div className="space-y-2.5 rounded-2xl border border-slate-800 bg-slate-900/70 p-3">
        <div className="flex gap-2">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={query}
              onClick={() => setSearchOpen(true)}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Click for 3 search modes (All, Set/Expansion, Collector #)..."
              className="w-full rounded-xl border border-slate-800 bg-slate-950 py-2.5 pl-9 pr-9 text-sm text-white placeholder-slate-500 focus:border-amber-500/60 focus:outline-none"
            />
            {(query || collectorNumber) && (
              <button
                type="button"
                onClick={() => {
                  setQuery("");
                  setCollectorNumber("");
                }}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
          <button
            type="button"
            onClick={() => setSearchOpen(true)}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-xs font-semibold text-amber-300 hover:bg-amber-500/20"
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Search Modes</span>
          </button>
        </div>

        {/* Set/Expansion & Collector Number on the same row */}
        <div className="grid grid-cols-2 gap-2">
          <input
            type="text"
            value={expansion}
            onChange={(e) => setExpansion(e.target.value)}
            placeholder="Set / Expansion (e.g. BSS, Base Set)"
            className="rounded-xl border border-slate-800 bg-slate-950 px-3 py-2 text-xs text-white placeholder-slate-500 focus:border-amber-500/60 focus:outline-none"
          />
          <input
            type="text"
            value={collectorNumber}
            onChange={(e) => setCollectorNumber(e.target.value)}
            placeholder="Collector # (e.g. 4/102)"
            className="rounded-xl border border-slate-800 bg-slate-950 px-3 py-2 text-xs font-mono text-white placeholder-slate-500 focus:border-amber-500/60 focus:outline-none"
          />
        </div>

        {(expansion || collectorNumber) && (
          <div className="flex flex-wrap items-center gap-2 text-xs">
            {expansion && (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-indigo-500/40 bg-indigo-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-indigo-300">
                Set: {expansion}
                <button type="button" onClick={() => setExpansion("")}>
                  <X className="h-3 w-3" />
                </button>
              </span>
            )}
            {collectorNumber && (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-500/40 bg-amber-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-amber-300">
                Collector #: {collectorNumber}
                <button type="button" onClick={() => setCollectorNumber("")}>
                  <X className="h-3 w-3" />
                </button>
              </span>
            )}
          </div>
        )}

        {/* Category Pills */}
        <div className="flex gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
          <button
            type="button"
            onClick={() => {
              setActiveCat("");
              setSelectedGroup("");
              setCardType("");
              setColor("");
              setRarity("");
            }}
            className={`shrink-0 rounded-full px-3 py-1 text-xs font-semibold transition ${
              activeCat === ""
                ? "bg-amber-400 text-slate-950"
                : "bg-slate-800 text-slate-300 hover:bg-slate-700"
            }`}
          >
            All Games
          </button>
          {categories.map((cat) => (
            <button
              key={cat.categoryId}
              type="button"
              onClick={() => {
                setActiveCat(String(cat.categoryId));
                setSelectedGroup("");
                setCardType("");
                setColor("");
                setRarity("");
              }}
              className={`shrink-0 rounded-full px-3 py-1 text-xs font-semibold transition ${
                activeCat === String(cat.categoryId)
                  ? "bg-amber-400 text-slate-950"
                  : "bg-slate-800 text-slate-300 hover:bg-slate-700"
              }`}
            >
              {cat.displayName || cat.name}
              {cat.productCount ? ` (${Number(cat.productCount).toLocaleString()})` : ""}
            </button>
          ))}
        </div>

        {/* Singles vs Sealed Toggle */}
        <div className="grid grid-cols-3 gap-1.5 rounded-xl bg-slate-950 p-1 border border-slate-800">
          <button
            type="button"
            onClick={() => {
              setProductKind("");
              setSealedType("");
            }}
            className={`rounded-lg py-1.5 text-xs font-semibold transition ${
              productKind === ""
                ? "bg-amber-400 text-slate-950"
                : "text-slate-300 hover:text-white"
            }`}
          >
            All Products
          </button>
          <button
            type="button"
            onClick={() => {
              setProductKind("singles");
              setSealedType("");
            }}
            className={`inline-flex items-center justify-center gap-1.5 rounded-lg py-1.5 text-xs font-semibold transition ${
              productKind === "singles"
                ? "bg-amber-400 text-slate-950"
                : "text-slate-300 hover:text-white"
            }`}
          >
            <Layers className="h-3.5 w-3.5" />
            Singles
          </button>
          <button
            type="button"
            onClick={() => {
              setProductKind("sealed");
              setCardType("");
              setColor("");
              setRarity("");
            }}
            className={`inline-flex items-center justify-center gap-1.5 rounded-lg py-1.5 text-xs font-semibold transition ${
              productKind === "sealed"
                ? "bg-amber-400 text-slate-950"
                : "text-slate-300 hover:text-white"
            }`}
          >
            <Package className="h-3.5 w-3.5" />
            Sealed
          </button>
        </div>

        {/* Game-Specific Product Type, Sealed Type, Colour & Rarity Filters */}
        <div className="space-y-2 border-t border-slate-800/80 pt-2">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-slate-400">
              {productKind === "sealed"
                ? "Sealed Product Types"
                : activeFilters
                ? activeFilters.label
                : "Product Type Filters"}
            </span>
            {(productKind || sealedType || cardType || color || rarity) && (
              <button
                type="button"
                onClick={() => {
                  setProductKind("");
                  setSealedType("");
                  setCardType("");
                  setColor("");
                  setRarity("");
                }}
                className="text-[11px] font-semibold text-amber-400 hover:underline"
              >
                Clear filters
              </button>
            )}
          </div>

          {productKind === "sealed" ? (
            <div className="flex gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
              {SEALED_TYPES.map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setSealedType((prev) => (prev === st ? "" : st))}
                  className={`shrink-0 rounded-lg border px-2.5 py-1 text-[11px] font-medium transition ${
                    sealedType === st
                      ? "border-amber-400 bg-amber-400/15 text-amber-300"
                      : "border-slate-800 bg-slate-950 text-slate-300 hover:border-slate-700"
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>
          ) : (
            <>
              {/* Card / Product Types */}
              <div className="flex gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
                {(activeFilters?.types || DEFAULT_PRODUCT_TYPES).map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setCardType((prev) => (prev === t ? "" : t))}
                    className={`shrink-0 rounded-lg border px-2.5 py-1 text-[11px] font-medium transition ${
                      cardType === t
                        ? "border-amber-400 bg-amber-400/15 text-amber-300"
                        : "border-slate-800 bg-slate-950 text-slate-300 hover:border-slate-700"
                    }`}
                  >
                    {t}
                  </button>
                ))}
              </div>

              {/* Colours (all 6 colours for MTG + game-specific colours) */}
              {activeFilters?.colors?.length > 0 && (
                <div className="flex gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
                  {activeFilters.colors.map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => setColor((prev) => (prev === c.id ? "" : c.id))}
                      className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[11px] font-medium transition ${
                        color === c.id
                          ? "border-indigo-400 bg-indigo-500/20 text-indigo-200"
                          : "border-slate-800 bg-slate-950 text-slate-300 hover:border-slate-700"
                      }`}
                    >
                      <span className={`h-2 w-2 rounded-full ${c.dot}`} />
                      {c.label}
                    </button>
                  ))}
                </div>
              )}

              {/* Rarities */}
              {activeFilters?.rarities?.length > 0 && (
                <div className="flex gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
                  {activeFilters.rarities.map((r) => (
                    <button
                      key={r.id}
                      type="button"
                      onClick={() => setRarity((prev) => (prev === r.id ? "" : r.id))}
                      className={`shrink-0 rounded-lg border px-2.5 py-1 text-[11px] font-medium transition ${
                        rarity === r.id
                          ? "border-emerald-400 bg-emerald-500/20 text-emerald-200"
                          : "border-slate-800 bg-slate-950 text-slate-300 hover:border-slate-700"
                      }`}
                    >
                      {r.label}
                    </button>
                  ))}
                </div>
              )}
            </>
          )}
        </div>

        {/* Set & Sort row */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          <select
            value={selectedGroup}
            onChange={(e) => setSelectedGroup(e.target.value)}
            disabled={!activeCat}
            className="rounded-xl border border-slate-800 bg-slate-950 px-3 py-2 text-xs text-slate-200 disabled:opacity-50"
          >
            <option value="">
              {activeCat ? "All Sets / Expansions" : "Select a game to filter sets"}
            </option>
            {groups.map((g) => (
              <option key={g.groupId} value={g.groupId}>
                {g.name} ({g.productCount})
              </option>
            ))}
          </select>

          <div className="flex items-center gap-2">
            <Filter className="h-3.5 w-3.5 text-slate-400 shrink-0" />
            <select
              value={sort}
              onChange={(e) => setSort(e.target.value)}
              className="w-full rounded-xl border border-slate-800 bg-slate-950 px-3 py-2 text-xs text-slate-200"
            >
              <option value="market_desc">Highest Market Price</option>
              <option value="market_asc">Lowest Market Price</option>
              <option value="name_asc">Name (A → Z)</option>
            </select>
          </div>
        </div>
      </div>

      {/* Error Banner */}
      {errorMsg && (
        <div className="rounded-2xl border border-rose-500/40 bg-rose-500/10 p-3 text-xs text-rose-200">
          {errorMsg}
        </div>
      )}

      {/* Product Grid */}
      {loading ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
          {Array.from({ length: 8 }).map((_, idx) => (
            <div
              key={idx}
              className="h-56 animate-pulse rounded-2xl border border-slate-800 bg-slate-900/50"
            />
          ))}
        </div>
      ) : products.length === 0 ? (
        <div className="rounded-2xl border border-slate-800 bg-slate-900/40 p-8 text-center text-sm text-slate-400">
          No matching products found. Try clearing filters or searching another card.
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
          {products.map((item) => (
            <button
              key={item.productId}
              type="button"
              onClick={() => openDetail(item.productId)}
              className="group flex flex-col overflow-hidden rounded-2xl border border-slate-800 bg-slate-900/70 text-left transition hover:border-amber-500/50"
            >
              <div className="relative aspect-[4/3] w-full bg-slate-950 flex items-center justify-center overflow-hidden p-2">
                {item.imageUrl ? (
                  <img
                    src={item.imageUrl}
                    alt={item.name}
                    loading="lazy"
                    className="h-full w-full object-contain transition-transform duration-200 group-hover:scale-105"
                  />
                ) : (
                  <span className="text-xs text-slate-600">No Image</span>
                )}
                <span className="absolute top-1.5 right-1.5 rounded bg-slate-950/85 px-1.5 py-0.5 text-[10px] font-mono text-slate-300">
                  #{item.productId}
                </span>
              </div>
              <div className="flex flex-1 flex-col justify-between p-2.5">
                <div>
                  <div className="flex items-center justify-between gap-1 text-[10px] font-semibold text-amber-400">
                    <span className="truncate">
                      {item.categoryName} {item.setCode ? `· ${item.setCode}` : ""}
                    </span>
                    {item.collectorNumber && (
                      <span className="shrink-0 rounded bg-slate-800 px-1.5 py-0.5 font-mono text-[10px] text-slate-200">
                        #{item.collectorNumber}
                      </span>
                    )}
                  </div>
                  <div className="mt-0.5 line-clamp-2 text-xs font-semibold text-white">
                    {item.name}
                  </div>
                  {item.groupName && (
                    <div className="mt-0.5 truncate text-[10px] text-slate-400">
                      {item.groupName}
                    </div>
                  )}
                </div>
                <div className="mt-2 flex items-baseline justify-between border-t border-slate-800/80 pt-2">
                  <div>
                    <div className="text-[10px] text-slate-400">Market</div>
                    <div className="text-sm font-bold text-emerald-400">
                      {item.marketPrice != null ? `$${Number(item.marketPrice).toFixed(2)}` : "—"}
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-[10px] text-slate-400">Low</div>
                    <div className="text-xs font-medium text-slate-200">
                      {item.lowPrice != null ? `$${Number(item.lowPrice).toFixed(2)}` : "—"}
                    </div>
                  </div>
                </div>
              </div>
            </button>
          ))}
        </div>
      )}

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between gap-2 rounded-2xl border border-slate-800 bg-slate-900/70 px-3 py-2.5">
          <button
            type="button"
            disabled={page <= 1}
            onClick={() => {
              setPage((p) => Math.max(1, p - 1));
              window.scrollTo({ top: 0, behavior: "smooth" });
            }}
            className="inline-flex items-center gap-1 rounded-xl border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs font-semibold text-slate-200 hover:bg-slate-800 disabled:opacity-40"
          >
            <ChevronLeft className="h-4 w-4" />
            Prev
          </button>

          <div className="text-xs text-slate-300">
            Page <strong className="text-white">{page.toLocaleString()}</strong> of{" "}
            <strong className="text-amber-400">{totalPages.toLocaleString()}</strong>
            <span className="hidden sm:inline text-slate-500">
              {" "}
              ({total.toLocaleString()} items)
            </span>
          </div>

          <button
            type="button"
            disabled={page >= totalPages}
            onClick={() => {
              setPage((p) => Math.min(totalPages, p + 1));
              window.scrollTo({ top: 0, behavior: "smooth" });
            }}
            className="inline-flex items-center gap-1 rounded-xl border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs font-semibold text-slate-200 hover:bg-slate-800 disabled:opacity-40"
          >
            Next
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      )}

      <SearchModal
        open={searchOpen}
        onClose={() => setSearchOpen(false)}
        categories={categories}
        onApplySearch={({
          q: newQ,
          categoryId,
          productKind: newKind,
          expansion: newExp,
          collectorNumber: newCol,
        }) => {
          setQuery(newQ || "");
          if (categoryId !== undefined) setActiveCat(categoryId);
          if (newKind !== undefined) setProductKind(newKind);
          setExpansion(newExp || "");
          setCollectorNumber(newCol || "");
        }}
      />

      {/* Detail Modal / Bottom Sheet */}
      {detail && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 p-0 sm:p-4 backdrop-blur-sm"
          onClick={() => setDetail(null)}
        >
          <div
            className="max-h-[88vh] w-full max-w-lg overflow-y-auto rounded-t-3xl sm:rounded-3xl border border-slate-800 bg-slate-900 p-5 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="text-xs font-semibold text-amber-400">
                  {detail.categoryName} · {detail.groupName}
                  {detail.setCode ? ` (${detail.setCode})` : ""}
                </div>
                <h2 className="mt-0.5 text-lg font-bold text-white">{detail.name}</h2>
                <div className="mt-0.5 flex flex-wrap gap-2 text-xs font-mono text-slate-400">
                  <span>ID: {detail.productId}</span>
                  {detail.collectorNumber && (
                    <span className="text-amber-300">
                      Collector #: {detail.collectorNumber}
                    </span>
                  )}
                  {detail.rarity && <span>Rarity: {detail.rarity}</span>}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setDetail(null)}
                className="rounded-full bg-slate-800 p-1.5 text-slate-300 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {detail.imageUrl && (
              <div className="mt-4 flex justify-center rounded-2xl bg-slate-950 p-4">
                <img
                  src={detail.imageUrl}
                  alt={detail.name}
                  className="max-h-56 object-contain"
                />
              </div>
            )}

            <div className="mt-4 space-y-2">
              <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-300">
                <TrendingUp className="h-3.5 w-3.5 text-emerald-400" />
                Live Pricing by Subtype
              </div>
              {detail.prices?.length ? (
                <div className="space-y-1.5">
                  {detail.prices.map((pr) => (
                    <div
                      key={pr.subTypeName}
                      className="flex items-center justify-between rounded-xl border border-slate-800 bg-slate-950 px-3 py-2 text-xs"
                    >
                      <span className="font-semibold text-white">{pr.subTypeName}</span>
                      <div className="flex gap-3 text-right">
                        <div>
                          <div className="text-[10px] text-slate-400">Low</div>
                          <div className="text-slate-200">
                            {pr.lowPrice != null ? `$${pr.lowPrice.toFixed(2)}` : "—"}
                          </div>
                        </div>
                        <div>
                          <div className="text-[10px] text-slate-400">Mid</div>
                          <div className="text-slate-200">
                            {pr.midPrice != null ? `$${pr.midPrice.toFixed(2)}` : "—"}
                          </div>
                        </div>
                        <div>
                          <div className="text-[10px] text-slate-400">Market</div>
                          <div className="font-bold text-emerald-400">
                            {pr.marketPrice != null ? `$${pr.marketPrice.toFixed(2)}` : "—"}
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-xs text-slate-400">No pricing rows available.</div>
              )}
            </div>

            {detail.url && (
              <a
                href={detail.url}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-amber-400 py-2.5 text-xs font-bold text-slate-950 hover:bg-amber-300"
              >
                View on TCGplayer <ExternalLink className="h-3.5 w-3.5" />
              </a>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
