"use client";

import { useState } from "react";
import Link from "next/link";
import { Plus, Minus } from "lucide-react";
import Light from "@/components/light/Page";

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
    <Light>
      <div className="wrap pb-28 pt-6">
        <p className="eyebrow mb-5">Help centre</p>
        <h1 className="serif text-6xl leading-none text-[#13372d] md:text-8xl">
          How can we <span className="acc">help?</span>
        </h1>
        <p className="mt-8 text-[17px] text-[#6b7a70]">Answers to common questions, and tips to keep you safe from scams.</p>

        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search for help, for example “caution deposit”"
          className="field mt-12 h-16 w-full max-w-[820px] rounded-[3px] px-7 text-[16px] placeholder:text-[#8a958d]"
        />

        <div className="mt-12 flex gap-9 border-b border-[#e0d8c6]">
          {CATS.map((c) => (
            <button
              key={c}
              onClick={() => setCat(c)}
              className={`-mb-px pb-4 text-[12px] font-medium uppercase tracking-[0.18em] ${cat === c ? "border-b-2 border-[#13372d] text-[#13372d]" : "text-[#6b7a70] hover:text-[#13372d]"}`}
            >
              {c}
            </button>
          ))}
        </div>

        <div className="mt-10 grid gap-14 lg:grid-cols-[1fr_480px]">
          <div>
            {shown.length === 0 && (
              <p className="py-10 text-[#6b7a70]">
                Nothing found. Try the <Link href="/contact" className="border-b border-[#13372d] text-[#13372d]">Contact page</Link>.
              </p>
            )}
            {shown.map((f) => {
              const isOpen = open === f.q;
              return (
                <div key={f.q} className="border-b border-[#e0d8c6]">
                  <button onClick={() => setOpen(isOpen ? null : f.q)} className="flex w-full items-center justify-between gap-6 py-7 text-left">
                    <span className="serif text-[26px] leading-tight text-[#13372d]">{f.q}</span>
                    {isOpen ? <Minus size={16} className="shrink-0 text-[#3d6b50]" /> : <Plus size={16} className="shrink-0 text-[#3d6b50]" />}
                  </button>
                  {isOpen && <p className="-mt-2 mb-8 max-w-[640px] text-[16px] leading-8 text-[#4a5a50]">{f.a}</p>}
                </div>
              );
            })}
          </div>

          <aside className="h-fit bg-[#13372d] p-12 text-[#f3ede0]">
            <h2 className="serif text-[38px] leading-tight">Avoid rental scams</h2>
            <ol className="mt-8 border-t border-[#f3ede0]/20">
              {TIPS.map((t, i) => (
                <li key={t} className="flex gap-6 border-b border-[#f3ede0]/20 py-5 text-[15px] leading-6 text-[#e6e0d0]">
                  <span className="serif w-3 text-[18px] text-[#9db8a4]">{i + 1}</span>
                  {t}
                </li>
              ))}
            </ol>
            <Link href="/browse" className="btn-line mt-10 flex h-[60px] items-center justify-center rounded-[3px]">Report a listing</Link>
          </aside>
        </div>
      </div>
    </Light>
  );
}
