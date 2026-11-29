"use client";

import { useState } from "react";
import Link from "next/link";
import { Search, Plus, Minus, AlertTriangle } from "lucide-react";
import Shell from "@/components/Shell";

const CATS = ["All", "House seekers", "Agents", "Safety"] as const;
const FAQS = [
  { c: "House seekers", q: "How do I know a listing is real?", a: "Look for the Verified agent badge. Verified agents have submitted a valid ID that our team has reviewed. You should still inspect the home in person before paying." },
  { c: "House seekers", q: "What is the total move-in cost?", a: "It is the amount you pay upfront: annual rent plus agency fee, legal fee, caution deposit and any other charge. Fees are set by the agent, so confirm them first." },
  { c: "House seekers", q: "How do I contact an agent?", a: "Open any listing and tap Call agent or WhatsApp agent. You can also open the agent's profile to see all their homes." },
  { c: "House seekers", q: "How do I save a home?", a: "Log in, then tap the heart on any home. Your saved homes are on the Saved page." },
  { c: "Agents", q: "I am an agent. How do I get verified?", a: "Register as an agent, then submit a valid government ID from your dashboard. Our team reviews it and adds the Verified badge once approved." },
  { c: "Agents", q: "Why did my listing expire?", a: "Listings expire after 30 days unless you confirm they are still available. Open your dashboard and tap Confirm still available to bring it back." },
  { c: "Agents", q: "A listing is already taken. What should I do?", a: "Open your dashboard and tap Mark as taken. It disappears from search straight away." },
  { c: "Safety", q: "A listing looks fake. What should I do?", a: "Open the listing and tap Report this listing. We review reports and remove fake listings." },
] as const;

const TIPS = [
  "Never pay before you inspect the home in person.",
  "Be careful if the price looks too good to be true.",
  "Pay only to a named business account you can confirm.",
  "Look for the verified badge, and check the agent's profile.",
  "Report any listing that feels wrong.",
];

export default function Help() {
  const [q, setQ] = useState("");
  const [cat, setCat] = useState<(typeof CATS)[number]>("All");
  const [open, setOpen] = useState<string | null>(FAQS[0].q);

  const shown = FAQS.filter((f) => (cat === "All" || f.c === cat) && (f.q + f.a).toLowerCase().includes(q.toLowerCase()));

  return (
    <Shell>
      <h1 className="text-5xl font-extrabold">How can we <span className="text-[#19f5c0]">help</span>?</h1>
      <p className="mt-3 text-white/60">Answers to common questions, plus tips to keep you safe from scams.</p>

      <div className="mt-8 flex max-w-2xl items-center gap-3 rounded-2xl border border-white/10 bg-white/5 px-4 py-3">
        <Search size={18} className="text-white/50" />
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder='Search for help, e.g. "caution deposit"' className="flex-1 bg-transparent outline-none placeholder:text-white/50" />
      </div>

      <div className="mt-5 flex flex-wrap gap-3">
        {CATS.map((c) => (
          <button key={c} onClick={() => setCat(c)} className={`rounded-xl border px-5 py-2 text-sm ${cat === c ? "border-[#19f5c0] bg-[#19f5c0] font-semibold text-black" : "border-white/10 text-white/80"}`}>{c}</button>
        ))}
      </div>

      <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_380px]">
        <div className="space-y-3">
          {shown.length === 0 && <p className="rounded-2xl border border-white/10 bg-white/5 p-8 text-center text-white/60">Nothing found. Try the <Link href="/contact" className="text-[#19f5c0]">Contact page</Link>.</p>}
          {shown.map((f) => {
            const isOpen = open === f.q;
            return (
              <div key={f.q} className="rounded-2xl border border-white/10 bg-[#0d1a19] p-5">
                <button onClick={() => setOpen(isOpen ? null : f.q)} className="flex w-full items-center justify-between gap-4 text-left text-lg font-semibold">
                  {f.q}{isOpen ? <Minus size={18} className="shrink-0 text-[#19f5c0]" /> : <Plus size={18} className="shrink-0 text-[#19f5c0]" />}
                </button>
                {isOpen && <p className="mt-3 leading-relaxed text-white/70">{f.a}</p>}
              </div>
            );
          })}
        </div>

        <aside className="h-fit rounded-2xl border border-amber-400/40 bg-amber-400/5 p-6">
          <h2 className="flex items-center gap-2 text-xl font-bold text-amber-300"><AlertTriangle size={20} /> Avoid rental scams</h2>
          <ol className="mt-4 space-y-3">
            {TIPS.map((t, i) => (
              <li key={t} className="flex gap-3 text-sm text-white/80"><span className="font-bold text-amber-300">{i + 1}</span>{t}</li>
            ))}
          </ol>
          <Link href="/browse" className="mt-5 flex h-12 items-center justify-center rounded-xl border border-white/15">Report a listing</Link>
        </aside>
      </div>
    </Shell>
  );
}
