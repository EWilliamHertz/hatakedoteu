import React, { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import PortalHeader from "./components/PortalHeader.jsx";
import BottomNavbar from "./components/BottomNavbar.jsx";
import PortalView from "./components/PortalView.jsx";
import CatalogView from "./components/CatalogView.jsx";
import ApiSyncView from "./components/ApiSyncView.jsx";
import FinancesView from "./components/FinancesView.jsx";
import ContactView from "./components/ContactView.jsx";
import AuthModal from "./components/AuthModal.jsx";
import { auth, onAuthStateChanged, signOut } from "./firebase.js";

const FALLBACK_PORTALS = [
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

const FALLBACK_CONTACTS = [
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

export default function App() {
  const [activeTab, setActiveTab] = useState("portal");
  const [portals, setPortals] = useState(FALLBACK_PORTALS);
  const [contacts, setContacts] = useState(FALLBACK_CONTACTS);
  const [health, setHealth] = useState(null);
  const [categories, setCategories] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState("");
  const [user, setUser] = useState(null);
  const [authOpen, setAuthOpen] = useState(false);
  const [checkoutBanner, setCheckoutBanner] = useState("");
  const [sharedPlan, setSharedPlan] = useState(null);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (u) => setUser(u));
    return () => unsub();
  }, []);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get("plan")) {
      const shareId = params.get("plan");
      setActiveTab("finances");
      fetch(`/api/v1/b2b/plans/share/${encodeURIComponent(shareId)}`)
        .then((r) => (r.ok ? r.json() : null))
        .then((d) => {
          if (d) setSharedPlan(d);
        })
        .catch(() => {});
    }
    if (params.get("checkout") === "success" && params.get("session_id")) {
      const sessionId = params.get("session_id");
      setActiveTab("api");
      fetch("/api/v1/billing/verify-session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sessionId }),
      })
        .then((r) => r.json())
        .then((d) => {
          if (d.ok && d.apiKey) {
            setCheckoutBanner(
              `Subscription active! Your Pro API Key (${d.apiKey}) is ready below.`
            );
          }
        })
        .catch(() => {})
        .finally(() => {
          window.history.replaceState({}, "", window.location.pathname);
        });
    }
  }, []);

  useEffect(() => {
    fetch("/api/v1/portal")
      .then((r) => r.json())
      .then((d) => {
        if (Array.isArray(d.portals)) setPortals(d.portals);
        if (Array.isArray(d.contacts)) setContacts(d.contacts);
      })
      .catch(() => {});

    fetch("/api/v1/health")
      .then((r) => r.json())
      .then((d) => setHealth(d))
      .catch(() => {});

    fetch("/api/v1/catalog/categories?synced=true")
      .then((r) => r.json())
      .then((d) => setCategories(d.results || []))
      .catch(() => {});
  }, []);

  function openCategoryInCatalog(categoryId) {
    setSelectedCategory(categoryId ? String(categoryId) : "");
    setActiveTab("catalog");
  }

  return (
    <div className="min-h-screen bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-slate-900 via-slate-950 to-slate-950 text-slate-100 pb-24">
      <PortalHeader
        portals={portals}
        health={health}
        user={user}
        onOpenAuth={() => setAuthOpen(true)}
        onSignOut={() => signOut(auth)}
        onNavigate={setActiveTab}
      />

      <main className="mx-auto max-w-5xl px-3 py-5 sm:px-6">
        <AnimatePresence mode="wait">
          <motion.div
            key={activeTab}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.18 }}
          >
            {activeTab === "portal" && (
              <PortalView
                portals={portals}
                contacts={contacts}
                health={health}
                categories={categories}
                onNavigate={setActiveTab}
                onSelectCategory={openCategoryInCatalog}
              />
            )}
            {activeTab === "catalog" && (
              <CatalogView
                categories={categories}
                selectedCat={selectedCategory}
                onSelectCat={setSelectedCategory}
              />
            )}
            {activeTab === "api" && (
              <ApiSyncView
                user={user}
                onOpenAuth={() => setAuthOpen(true)}
                checkoutBanner={checkoutBanner}
              />
            )}
            {activeTab === "finances" && (
              <FinancesView
                user={user}
                onOpenAuth={() => setAuthOpen(true)}
                sharedPlan={sharedPlan}
                onClearSharedPlan={() => {
                  setSharedPlan(null);
                  window.history.replaceState({}, "", window.location.pathname);
                }}
              />
            )}
            {activeTab === "contact" && (
              <ContactView contacts={contacts} portals={portals} />
            )}
          </motion.div>
        </AnimatePresence>
      </main>

      <AuthModal
        open={authOpen}
        onClose={() => setAuthOpen(false)}
        onSuccess={(u) => setUser(u)}
      />

      <BottomNavbar activeTab={activeTab} onChange={setActiveTab} />
    </div>
  );
}
