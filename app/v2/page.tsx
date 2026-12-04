"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import Shell, { ListingCard, Scene, R, naira } from "@/components/v2/Shell";

const POPULAR = ["Lekki", "Ikoyi", "Yaba", "Ikeja", "Ajah"];
const BUDGETS = [2_000_000, 5_000_000, 10_000_000, 15_000_000, 25_000_000];

const POINTS = [
  { n: "01", t: "Verified agents", d: "Every agent submits a valid ID that our team reviews before earning the badge." },
  { n: "02", t: "The full cost, upfront", d: "Rent, agency, legal and caution fees are shown as one total before you make a call." },
  { n: "03", t: "Reported and removed", d: "Flag a fake listing in one tap. We review it within 24 hours and act." },
];

const cell = "flex-1 border-b border-[#e1dbca] px-5 py-4 sm:border-b-0 sm:border-r";
const cellLabel = "block text-[10px] uppercase tracking-[0.16em] text-[#5f6f64]";
const cellInput = "mt-1 w-full bg-transparent text-[16px] text-[#14372e] outline-none";

export default function NewHome() {
  const router = useRouter();
  const [homes, setHomes] = useState<any[]>([]);
  const [area, setArea] = useState("");
  const [budget, setBudget] = useState(5_000_000);
  const [beds, setBeds] = useState(3);
  const [idx, setIdx] = useState(0);

  useEffect(() => {
    (async () => {
      const { data } = await createClient()
        .from("listings")
        .select("id,title,area,address_note,type,bedrooms,bathrooms,price_per_year,agent_fee,legal_fee,agreement_fee,profiles!listings_agent_id_fkey(is_verified),listing_photos(image_url,position)")
        .eq("status", "available")
        .gte("last_confirmed_at", new Date(Date.now() - 30 * 86400000).toISOString())
        .eq("type", "rent")
        .order("created_at", { ascending: false })
        .limit(20);
      const list = data ?? [];
      const has = (l: any) => (l.listing_photos ?? []).length > 0;
      setHomes([...list.filter(has), ...list.filter((l: any) => !has(l))].slice(0, 5));
    })();
  }, []);

  // rotate the hero image every 10 seconds
  useEffect(() => {
    if (homes.length < 2) return;
    const t = setInterval(() => setIdx((i) => (i + 1) % homes.length), 10_000);
    return () => clearInterval(t);
  }, [homes.length]);

  function search(e: React.FormEvent) {
    e.preventDefault();
    const q = new URLSearchParams();
    if (area.trim()) q.set("area", area.trim());
    q.set("budget", String(budget));
    q.set("beds", String(beds));
    router.push(`${R.browse}?${q.toString()}`);
  }

  const hero = homes[idx];
  const firstPhoto = (l: any) => [...(l.listing_photos ?? [])].sort((a: any, b: any) => a.position - b.position)[0];

  return (
    <Shell>
      <main>
        {/* hero */}
        <section className="mx-auto grid max-w-[1240px] items-center gap-12 px-6 pt-8 lg:grid-cols-[1.15fr_0.85fr] lg:pt-16">
          <div>
            <p className="text-[12px] font-medium uppercase tracking-[0.2em] text-[#3e6b52]">Nigeria · Verified homes</p>
            <h1 className="mt-6 font-[family-name:var(--font-serif)] text-[46px] leading-[1.05] sm:text-[76px]">
              Find a home you can <em className="text-[#3e6b52]">trust.</em>
            </h1>
            <p className="mt-6 max-w-[460px] text-[17px] leading-relaxed text-[#5f6f64]">
              Honest listings, verified agents, and the full cost of moving in shown upfront. Nothing hidden, nothing rushed.
            </p>

            <form onSubmit={search} className="mt-9 flex flex-col border border-[#e1dbca] bg-[#faf7ef] sm:flex-row">
              <label className={cell}>
                <span className={cellLabel}>Area</span>
                <input className={cellInput} placeholder="Lekki, Lagos" value={area} onChange={(e) => setArea(e.target.value)} />
              </label>
              <label className={cell}>
                <span className={cellLabel}>Yearly budget</span>
                <select className={cellInput} value={budget} onChange={(e) => setBudget(+e.target.value)}>
                  {BUDGETS.map((b) => <option key={b} value={b}>Up to {naira(b)}</option>)}
                </select>
              </label>
              <label className={cell}>
                <span className={cellLabel}>Bedrooms</span>
                <select className={cellInput} value={beds} onChange={(e) => setBeds(+e.target.value)}>
                  {[1, 2, 3, 4].map((b) => <option key={b} value={b}>{b}+</option>)}
                </select>
              </label>
              <button className="bg-[#14372e] px-9 py-5 text-[12px] uppercase tracking-[0.2em] text-[#f3ede0]">Search</button>
            </form>

            <p className="mt-4 text-[13px] text-[#5f6f64]">
              Popular{" "}
              {POPULAR.map((a) => (
                <Link key={a} href={`${R.browse}?area=${a}`} className="mr-3 text-[#14372e] hover:underline">{a}</Link>
              ))}
            </p>
          </div>

          <div className="relative mx-auto w-full max-w-[520px]">
            <div className="relative aspect-[4/5] overflow-hidden rounded-t-[999px]">
              {homes.length === 0 && <Scene tone={0} />}
              {homes.map((l, i) => {
                const ph = firstPhoto(l);
                return (
                  <Link
                    key={l.id}
                    href={R.listing(l.id)}
                    tabIndex={i === idx ? 0 : -1}
                    aria-hidden={i !== idx}
                    className={`absolute inset-0 transition-opacity duration-1000 ${i === idx ? "opacity-100" : "pointer-events-none opacity-0"}`}
                  >
                    {ph ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={ph.image_url} alt={l.title} className="h-full w-full object-cover" />
                    ) : (
                      <Scene tone={i} />
                    )}
                  </Link>
                );
              })}
              {homes.length > 1 && (
                <div className="absolute bottom-4 right-4 flex gap-2">
                  {homes.map((l, i) => (
                    <button
                      key={l.id}
                      onClick={() => setIdx(i)}
                      aria-label={`Show home ${i + 1}`}
                      className={`h-2 w-2 rounded-full ${i === idx ? "bg-[#faf7ef]" : "bg-[#faf7ef]/40"}`}
                    />
                  ))}
                </div>
              )}
            </div>
            <div className="absolute bottom-0 left-0 hidden bg-[#faf7ef] px-6 py-4 sm:block">
              <p className="text-[10px] uppercase tracking-[0.16em] text-[#3e6b52]">✓ Verified agent</p>
              <p className="mt-1 font-[family-name:var(--font-serif)] text-[22px]">
                {hero ? [hero.address_note, hero.area].filter(Boolean).join(", ") : "Chevron Drive, Lekki"}
              </p>
              <p className="text-[13px] text-[#5f6f64]">
                {hero ? `${naira(hero.price_per_year)} per year` : "₦4,500,000 per year"}
              </p>
            </div>
          </div>
        </section>

        {/* promises */}
        <section className="mx-auto mt-24 grid max-w-[1240px] gap-10 px-6 md:grid-cols-3">
          {POINTS.map((p) => (
            <div key={p.n} className="border-t border-[#14372e] pt-6">
              <p className="text-[11px] tracking-[0.2em] text-[#3e6b52]">{p.n}</p>
              <h2 className="mt-5 font-[family-name:var(--font-serif)] text-[30px]">{p.t}</h2>
              <p className="mt-3 max-w-[360px] text-[15px] leading-relaxed text-[#5f6f64]">{p.d}</p>
            </div>
          ))}
        </section>

        {/* selected homes */}
        <section className="mx-auto mt-28 max-w-[1240px] px-6">
          <div className="flex items-end justify-between">
            <h2 className="font-[family-name:var(--font-serif)] text-[34px] sm:text-[44px]">Selected homes</h2>
            <Link href={R.browse} className="border-b border-[#14372e] pb-1 text-[12px] uppercase tracking-[0.18em]">View all homes →</Link>
          </div>
          <div className="mt-10 grid gap-8 md:grid-cols-3">
            {homes.slice(0, 3).map((l, i) => <ListingCard key={l.id} l={l} i={i} />)}
          </div>
          {homes.length === 0 && <p className="mt-6 text-[#5f6f64]">New homes are added every day. Check back soon.</p>}
        </section>

        {/* agent CTA */}
        <section className="mt-28 bg-[#14382f]">
          <div className="mx-auto flex max-w-[1240px] flex-col items-start justify-between gap-8 px-6 py-20 sm:flex-row sm:items-center">
            <div>
              <h2 className="font-[family-name:var(--font-serif)] text-[48px] leading-tight text-[#f3ede0]">
                Are you an <em className="text-[#9cb8a3]">agent?</em>
              </h2>
              <p className="mt-2 text-[16px] text-[#9cb8a3]">List your properties and earn the verified badge.</p>
            </div>
            <Link href={R.register} className="border border-[#9cb8a3] px-9 py-5 text-[12px] uppercase tracking-[0.2em] text-[#f3ede0] hover:bg-white/5">
              List a property
            </Link>
          </div>
        </section>
      </main>
    </Shell>
  );
}
