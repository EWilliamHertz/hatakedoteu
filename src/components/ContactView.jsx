import React, { useState } from "react";
import { Mail, Copy, Check, Globe, ExternalLink } from "lucide-react";

export default function ContactView({ contacts, portals }) {
  const [copiedEmail, setCopiedEmail] = useState("");

  function copyEmail(email) {
    navigator.clipboard?.writeText(email);
    setCopiedEmail(email);
    setTimeout(() => setCopiedEmail(""), 1500);
  }

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-bold text-white">Contact &amp; Onboarding</h1>
        <p className="text-xs text-slate-400">
          Reach the <span className="text-amber-400 font-semibold">https://hatake.eu</span>{" "}
          team for B2B catalog API keys, shop onboarding, and Glimmerfall
          partnerships.
        </p>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        {contacts.map((c) => (
          <div
            key={c.email}
            className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4 space-y-3"
          >
            <div>
              <div className="text-base font-bold text-white">{c.name}</div>
              <div className="text-xs text-slate-400">{c.role}</div>
            </div>
            <div className="rounded-xl border border-slate-800 bg-slate-950 px-3 py-2 font-mono text-xs text-amber-300">
              {c.email}
            </div>
            <div className="flex gap-2">
              <a
                href={`mailto:${c.email}`}
                className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-amber-400 py-2 text-xs font-bold text-slate-950 hover:bg-amber-300"
              >
                <Mail className="h-3.5 w-3.5" />
                Email {c.name}
              </a>
              <button
                type="button"
                onClick={() => copyEmail(c.email)}
                className="inline-flex items-center gap-1 rounded-xl border border-slate-700 px-3 py-2 text-xs text-slate-300 hover:bg-slate-800"
              >
                {copiedEmail === c.email ? (
                  <Check className="h-3.5 w-3.5 text-emerald-400" />
                ) : (
                  <Copy className="h-3.5 w-3.5" />
                )}
              </button>
            </div>
          </div>
        ))}
      </div>

      <section className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4 space-y-2.5">
        <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-300">
          <Globe className="h-4 w-4 text-amber-400" />
          All Hatake &amp; Glimmerfall Destinations
        </div>
        <div className="grid gap-2 sm:grid-cols-2">
          {portals.map((site) => (
            <a
              key={site.id}
              href={site.url}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-between rounded-xl border border-slate-800 bg-slate-950/70 px-3 py-2 text-xs hover:border-amber-500/40"
            >
              <div>
                <div className="font-semibold text-white">{site.name}</div>
                <div className="text-[11px] text-slate-400">{site.domain}</div>
              </div>
              <ExternalLink className="h-3.5 w-3.5 text-slate-500" />
            </a>
          ))}
        </div>
      </section>
    </div>
  );
}
