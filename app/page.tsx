"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { useMe } from "@/lib/useMe";
import { STATES, AREAS_BY_STATE } from "@/lib/locations";
import Light from "@/components/light/Page";
import HomeCard from "@/components/light/HomeCard";

const POPULAR = ["Lekki", "Ikoyi", "Yaba", "Ikeja", "Ajah"];
const BUDGETS = [1_000_000, 2_000_000, 3_000_000, 5_000_000, 10_000_000, 15_000_000, 25_000_000];

const FEATURES = [
  ["01", "Verified agents", "Every agent submits a valid ID that our team reviews before earning the badge."],
  ["02", "The full cost, upfront", "Rent, agency, legal and caution fees are shown as one total before you make a call."],
  ["03", "Reported and removed", "Flag a fake listing in one tap. We review it within 24 hours and act."],
];

const cell = "bg-[#faf7ef] px-5 py-4";
const sel = "mt-1 w-full bg-transparent text-[16px] text-[#1a2b24] outline-none";

export default function Home() {
  const router = useRouter();
  const { ready, me } = useMe();
  const [items, setItems] = useState<any[]>([]);
  const [state, setState] = useState("Lagos");
  const [area, setArea] = useState("");
  const [max, setMax] = useState("5000000");
  const [beds, setBeds] = useState("0");
  const [idx, setIdx] = useState(0);

  useEffect(() => {
    const n = items.filter((l) => (l.listing_photos ?? []).length > 0).slice(0, 5).length;
    if (n < 2) return;
    const t = setInterval(() => setIdx((i) => (i + 1) % n), 5000);
    return () => clearInterval(t);
  }, [items]);

  useEffect(() => {
    createClient()
      .from("listings")
      .select("id,title,area,address_note,type,bedrooms,bathrooms,price_per_year,agent_fee,legal_fee,agreement_fee,created_at,profiles!listings_agent_id_fkey(is_verified),listing_photos(image_url,position)")
      .eq("status", "available")
      .gte("last_confirmed_at", new Date(Date.now() - 30 * 86400000).toISOString())
      .order("created_at", { ascending: false })
      .limit(12)
      .then(({ data }: any) => setItems(data ?? []));
  }, []);

  function go(e: React.FormEvent) {
    e.preventDefault();
    const p = new URLSearchParams();
    if (state) p.set("state", state);
    if (area) p.set("area", area);
    p.set("max", max);
    if (beds !== "0") p.set("beds", beds);
    router.push(`/browse?${p.toString()}`);
  }

  function gate(e: React.MouseEvent) {
    if (ready && !me) { e.preventDefault(); router.push("/login?tab=register"); }
  }

  const has = (l: any) => (l.listing_photos ?? []).length > 0;
  const slides = items.filter(has).slice(0, 5);
  const top = slides[idx] ?? items[0];
  const heroPhoto = top ? [...(top.listing_photos ?? [])].sort((a: any, b: any) => a.position - b.position)[0] : null;
  const homes = items.slice(0, 3);
  const agentHref = me?.role === "agent" ? "/dashboard/new" : "/login?tab=register";

  return (
    <Light>
      <section className="wrap grid items-center gap-14 pb-20 pt-6 lg:grid-cols-[1.1fr_0.9fr]">
        <div>
          <p className="eyebrow mb-8">Nigeria · Verified homes</p>
          <h1 className="serif text-6xl leading-[1.05] text-[#13372d] md:text-8xl">
            Find a home<br />you can <span className="acc">trust.</span>
          </h1>
          <p className="mt-8 max-w-md text-[17px] leading-8 text-[#6b7a70]">
            Honest listings, verified agents, and the full cost of moving in shown upfront. Nothing hidden, nothing rushed.
          </p>

          <form onSubmit={go} className="mt-12 grid max-w-[720px] grid-cols-2 gap-px border border-[#e4dccb] bg-[#e4dccb]">
            <div className={cell}>
              <p className="label">State</p>
              <select className={sel} value={state} onChange={(e) => { setState(e.target.value); setArea(""); }}>
                <option value="">All states</option>
                {STATES.map((t) => <option key={t} value={t}>{t}</option>)}
              </select>
            </div>
            <div className={cell}>
              <p className="label">Area</p>
              <select className={sel} value={area} onChange={(e) => setArea(e.target.value)}>
                <option value="">All areas</option>
                {(AREAS_BY_STATE[state] ?? []).map((a) => <option key={a} value={a}>{a}</option>)}
              </select>
            </div>
            <div className={cell}>
              <p className="label">Yearly budget</p>
              <select className={sel} value={max} onChange={(e) => setMax(e.target.value)}>
                {BUDGETS.map((b) => <option key={b} value={b}>Up to ₦{b.toLocaleString("en-NG")}</option>)}
              </select>
            </div>
            <div className={cell}>
              <p className="label">Bedrooms</p>
              <select className={sel} value={beds} onChange={(e) => setBeds(e.target.value)}>
                <option value="0">Any</option>
                {[1, 2, 3, 4].map((b) => <option key={b} value={b}>{b}+</option>)}
              </select>
            </div>
            <button className="btn-dark col-span-2 min-h-[68px]">Search</button>
          </form>

          <p className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 text-[13px] text-[#6b7a70]">
            Popular
            {POPULAR.map((a) => (
              <Link key={a} href={`/browse?state=Lagos&area=${a}`} className="text-[#13372d] hover:underline">{a}</Link>
            ))}
          </p>
        </div>

        <div className="relative mx-auto w-full max-w-[560px] lg:ml-auto">
          {heroPhoto ? (
            <div className="relative aspect-[4/5] overflow-hidden rounded-t-[999px]">
              {slides.map((l, i) => {
                const p = [...(l.listing_photos ?? [])].sort((a: any, b: any) => a.position - b.position)[0];
                return (
                  <Link
                    key={l.id}
                    href={`/listing/${l.id}`}
                    onClick={gate}
                    tabIndex={i === idx ? 0 : -1}
                    className={`absolute inset-0 transition-opacity duration-1000 ${i === idx ? "opacity-100" : "pointer-events-none opacity-0"}`}
                  >
                    <img src={p.image_url} alt={l.title} className="h-full w-full object-cover" />
                  </Link>
                );
              })}
            </div>
          ) : (
            <img src="/house-illustration.svg" alt="" className="w-full" />
          )}
          {top && (
            <div className="absolute bottom-6 left-0 bg-[#faf7ef] px-6 py-5">
              <p className="label !text-[#3d6b50]">{top.profiles?.is_verified ? "Verified agent" : "New listing"}</p>
              <p className="serif mt-1 text-[24px] text-[#13372d]">{[top.address_note, top.area].filter(Boolean).join(", ")}</p>
              <p className="mt-1 text-[13px] text-[#6b7a70]">₦{Number(top.price_per_year).toLocaleString("en-NG")}{top.type === "rent" ? " per year" : ""}</p>
            </div>
          )}
        </div>
      </section>

      <section className="wrap grid gap-10 pb-24 md:grid-cols-3">
        {FEATURES.map(([n, t, d]) => (
          <div key={n} className="border-t border-[#13372d] pt-6">
            <p className="eyebrow mb-6">{n}</p>
            <h3 className="serif text-[30px] text-[#13372d]">{t}</h3>
            <p className="mt-4 max-w-sm text-[15px] leading-7 text-[#6b7a70]">{d}</p>
          </div>
        ))}
      </section>

      <section className="wrap pb-28">
        <div className="mb-12 flex items-end justify-between gap-6">
          <h2 className="serif text-5xl text-[#13372d] md:text-6xl">Selected homes</h2>
          <Link href="/browse" className="label flex items-center gap-2 border-b border-[#13372d] pb-1 !text-[#13372d]">
            View all homes <ArrowRight size={13} />
          </Link>
        </div>
        {homes.length === 0 ? (
          <p className="text-[#6b7a70]">New homes will appear here soon.</p>
        ) : (
          <div className="grid gap-x-8 gap-y-14 md:grid-cols-3">
            {homes.map((l) => <HomeCard key={l.id} l={l} tall onClick={gate} />)}
          </div>
        )}
      </section>

      <section className="bg-[#13372d]">
        <div className="wrap flex flex-col items-start justify-between gap-8 py-20 md:flex-row md:items-center">
          <div>
            <h2 className="serif text-5xl text-[#f3ede0] md:text-6xl">
              Are you an <span className="italic text-[#9db8a4]">agent?</span>
            </h2>
            <p className="mt-4 text-[#b9c7bd]">List your properties and earn the verified badge.</p>
          </div>
          <Link href={agentHref} className="btn-line px-9 py-5">List a property</Link>
        </div>
      </section>
    </Light>
  );
}
