import React, { useState, useRef, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  ChevronDown,
  ExternalLink,
  Sparkles,
  Globe,
  RefreshCw,
  User,
  LogOut,
  LogIn,
} from "lucide-react";

export default function PortalHeader({
  portals,
  health,
  user,
  onOpenAuth,
  onSignOut,
  onNavigate,
}) {
  const [open, setOpen] = useState(false);
  const menuRef = useRef(null);

  useEffect(() => {
    function handleOutside(e) {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, []);

  const hatakeSites = portals.filter((p) => p.universe === "Hatake");
  const glimmerSites = portals.filter((p) => p.universe === "Glimmerfall");

  return (
    <header className="sticky top-0 z-40 border-b border-slate-800/80 bg-slate-950/90 backdrop-blur-xl">
      <div className="mx-auto flex h-14 max-w-5xl items-center justify-between px-3 sm:px-6">
        {/* Brand with IMG_7042.webp */}
        <button
          type="button"
          onClick={() => onNavigate("portal")}
          className="flex items-center gap-2.5 text-left group"
        >
          <img
            src="/logo.webp"
            alt="Hatake.eu Logo"
            className="h-9 w-9 rounded-xl object-cover ring-1 ring-amber-400/40 shadow-sm shadow-amber-500/20 transition-transform group-hover:scale-105"
          />
          <div className="leading-tight">
            <div className="text-sm font-bold tracking-tight text-white">
              hatake<span className="text-amber-400">.eu</span>
            </div>
            <div className="text-[10px] text-slate-400">
              {health?.counts?.products
                ? `${health.counts.products.toLocaleString()} SKUs`
                : "Multiverse & API"}
            </div>
          </div>
        </button>

        {/* Right controls: Auth + Multiverse Portal Dropdown */}
        <div className="flex items-center gap-2" ref={menuRef}>
          {user ? (
            <div className="flex items-center gap-1.5 rounded-xl border border-slate-800 bg-slate-900/90 px-2.5 py-1.5 text-[11px]">
              <User className="h-3.5 w-3.5 text-emerald-400" />
              <span className="hidden sm:inline max-w-[110px] truncate text-slate-200 font-medium">
                {user.displayName || user.email}
              </span>
              <button
                type="button"
                onClick={onSignOut}
                title="Sign Out"
                className="ml-1 text-slate-400 hover:text-rose-400"
              >
                <LogOut className="h-3.5 w-3.5" />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={onOpenAuth}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900/90 px-2.5 py-1.5 text-xs font-semibold text-slate-200 transition hover:border-amber-400/50 hover:text-white"
            >
              <LogIn className="h-3.5 w-3.5 text-amber-400" />
              <span>Sign In</span>
            </button>
          )}

          <div className="relative">
            <button
              type="button"
              onClick={() => setOpen((v) => !v)}
              aria-expanded={open}
              className="flex items-center gap-1.5 rounded-xl border border-amber-500/40 bg-amber-500/10 px-2.5 sm:px-3 py-1.5 text-xs font-semibold text-amber-300 transition hover:bg-amber-500/20 active:scale-[0.98]"
            >
              <Globe className="h-3.5 w-3.5" />
              <span className="hidden xs:inline sm:inline">Portal</span>
              <ChevronDown
                className={`h-3.5 w-3.5 transition-transform duration-200 ${
                  open ? "rotate-180" : ""
                }`}
              />
            </button>

            <AnimatePresence>
              {open && (
                <motion.div
                  initial={{ opacity: 0, y: -8, scale: 0.97 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -8, scale: 0.97 }}
                  transition={{ duration: 0.16 }}
                  className="absolute right-0 mt-2 w-[calc(100vw-1.5rem)] max-w-sm rounded-2xl border border-slate-800 bg-slate-900/95 p-2 shadow-2xl shadow-black/70 ring-1 ring-white/5 backdrop-blur-xl"
                >
                  <div className="px-2.5 py-1.5 text-[10px] font-semibold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                    <Sparkles className="h-3 w-3 text-amber-400" />
                    Hatake Ecosystem
                  </div>
                  <div className="space-y-1">
                    {hatakeSites.map((site) => (
                      <a
                        key={site.id}
                        href={site.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={() => setOpen(false)}
                        className="flex items-center justify-between rounded-xl px-2.5 py-2 transition hover:bg-slate-800/80"
                      >
                        <div className="min-w-0 pr-2">
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-semibold text-white truncate">
                              {site.name}
                            </span>
                            <span className="rounded bg-amber-500/15 px-1.5 py-0.5 text-[10px] font-medium text-amber-300">
                              {site.badge}
                            </span>
                          </div>
                          <div className="text-[11px] text-slate-400 truncate">
                            {site.domain}
                          </div>
                        </div>
                        <ExternalLink className="h-3.5 w-3.5 shrink-0 text-slate-500" />
                      </a>
                    ))}
                  </div>

                  <div className="my-1.5 border-t border-slate-800" />

                  <div className="px-2.5 py-1.5 text-[10px] font-semibold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                    <RefreshCw className="h-3 w-3 text-indigo-400" />
                    Glimmerfall Multiverse
                  </div>
                  <div className="space-y-1">
                    {glimmerSites.map((site) => (
                      <a
                        key={site.id}
                        href={site.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={() => setOpen(false)}
                        className="flex items-center justify-between rounded-xl px-2.5 py-2 transition hover:bg-slate-800/80"
                      >
                        <div className="min-w-0 pr-2">
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-semibold text-white truncate">
                              {site.name}
                            </span>
                            <span className="rounded bg-indigo-500/15 px-1.5 py-0.5 text-[10px] font-medium text-indigo-300">
                              {site.badge}
                            </span>
                          </div>
                          <div className="text-[11px] text-slate-400 truncate">
                            {site.domain}
                          </div>
                        </div>
                        <ExternalLink className="h-3.5 w-3.5 shrink-0 text-slate-500" />
                      </a>
                    ))}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>
    </header>
  );
}
