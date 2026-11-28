import React from "react";
import { Compass, Database, Code2, Calculator, Mail } from "lucide-react";

const TABS = [
  { id: "portal", label: "Portal", icon: Compass },
  { id: "catalog", label: "Catalog", icon: Database },
  { id: "api", label: "API & SKU", icon: Code2 },
  { id: "finances", label: "Finances", icon: Calculator },
  { id: "contact", label: "Contact", icon: Mail },
];

export default function BottomNavbar({ activeTab, onChange }) {
  return (
    <nav
      aria-label="Primary Bottom Navigation"
      className="fixed bottom-0 inset-x-0 z-50 border-t border-slate-800/90 bg-slate-950/95 backdrop-blur-lg pb-[env(safe-area-inset-bottom)]"
    >
      <div className="mx-auto grid max-w-5xl grid-cols-5">
        {TABS.map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onChange(tab.id)}
              className={`flex flex-col items-center justify-center gap-0.5 py-2.5 text-[11px] font-medium transition ${
                active
                  ? "text-amber-400"
                  : "text-slate-400 hover:text-slate-200"
              }`}
            >
              <div
                className={`flex h-7 w-12 items-center justify-center rounded-full transition ${
                  active ? "bg-amber-500/15" : ""
                }`}
              >
                <Icon className="h-4 w-4" />
              </div>
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
