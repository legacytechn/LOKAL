"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Heart } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { STATES, AREAS_BY_STATE } from "@/lib/locations";
import Shell, { Scene, VerifiedTag, R, naira } from "@/components/v2/Shell";

const BEDS = [0, 1, 2, 3, 4];
const MAX = { rent: 25_000_000, sale: 1_000_000_000_000 };
const BUDGETS = {
  rent: [1_000_000, 2_000_000, 3_000_000, 5_000_000, 10_000_000, 15_000_000, 25_000_000],
  sale: [20_000_000, 50_000_000, 100_000_000, 250_000_000, 500_000_000, 1_000_000_000, 1_000_000_000_000],
};
const PAGE = 9;

const cell = "border-b border-[#e1dbca] px-5 py-3 lg:border-b-0 lg:border-r";
const cellLabel = "block text-[10px] uppercase tracking-[0.16em] text-[#5f6f64]";
const cellSelect = "mt-1 w-full bg-transparent text-[15px] text-[#14372e] outline-none";

export default function NewBrowse() {
  const router = useRouter();
  const resultsRef = useRef<HTMLDivElement>(null);
  const [authReady, setAuthReady] = useState(false);
  const [type, setType] = useState<"rent" | "sale">("rent");
  const [state, setState] = useState("");
  const [area, setArea] = useState("");
  const [maxBudget, setMaxBudget] = useState(MAX.rent);
  const [beds, setBeds] = useState(0);
  const [onlyVerified, setOnlyVerified] = useState(false);
  const [sort, setSort] = useState("newest");
  const [search, setSearch] = useState("");
  const [listings, setListings] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [visible, setVisible] = useState(PAGE);
  const [favs, setFavs] = useState<Set<string>>(new Set());
  const [userId, setUserId] = useState("");
  const [err, setErr] = useState("");
  const [sheet, setSheet] = useState(false);

  // read filters sent from the home page, e.g. ?area=Lekki&budget=5000000&beds=3
  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    const t = q.get("type") === "sale" ? "sale" : "rent";
    setType(t);
    const b = Number(q.get("budget"));
    setMaxBudget(b > 0 ? b : MAX[t]);
    const bd = Number(q.get("beds"));
    if (bd > 0 && bd <= 4) setBeds(bd);
    const a = (q.get("area") ?? "").split(",")[0].trim();
    if (a) setSearch(a);
  }, []);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      await new Promise((r) => setTimeout(r, 250));
      if (cancelled) return;
      setLoading(true);
      setVisible(PAGE);
      const supabase = createClient();
      let query = supabase
        .from("listings")
        .select("id,title,area,address_note,type,bedrooms,bathrooms,price_per_year,agent_fee,legal_fee,agreement_fee,created_at,profiles!listings_agent_id_fkey(is_verified),listing_photos(image_url,position)")
        .eq("status", "available")
        .gte("last_confirmed_at", new Date(Date.now() - 30 * 86400000).toISOString())
        .eq("type", type)
        .lte("price_per_year", maxBudget);
      if (state) query = query.eq("state", state);
      if (area) query = query.ilike("area", area);
      if (beds > 0) query = query.gte("bedrooms", beds);
      const q = search.replace(/[,()%]/g, "").trim();
      if (q) query = query.or(`title.ilike.%${q}%,area.ilike.%${q}%,address_note.ilike.%${q}%`);
      query =
        sort === "newest"
          ? query.order("created_at", { ascending: false })
          : query.order("price_per_year", { ascending: sort === "low" });
      const { data, error } = await query;
      if (!cancelled) {
        setListings(data ?? []);
        setErr(error ? error.message : "");
        setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, [type, state, area, maxBudget, beds, search, sort]);

  useEffect(() => {
    (async () => {
      const supabase = createClient();
      const { data: a } = await supabase.auth.getUser();
      if (!a.user) { setAuthReady(true); return; }
      setUserId(a.user.id);
      const { data } = await supabase.from("favorites").select("listing_id").eq("user_id", a.user.id);
      setFavs(new Set((data ?? []).map((f: any) => f.listing_id)));
      setAuthReady(true);
    })();
  }, []);

  function changeType(t: "rent" | "sale") {
    setType(t);
    setMaxBudget(MAX[t]);
  }

  async function toggleFav(e: React.MouseEvent, id: string) {
    e.preventDefault();
    e.stopPropagation();
    if (!userId) return router.push(R.register);
    const supabase = createClient();
    const next = new Set(favs);
    if (next.has(id)) {
      next.delete(id);
      await supabase.from("favorites").delete().eq("user_id", userId).eq("listing_id", id);
    } else {
      next.add(id);
      await supabase.from("favorites").insert({ user_id: userId, listing_id: id });
    }
    setFavs(next);
  }

  const shown = onlyVerified ? listings.filter((l) => l.profiles?.is_verified) : listings;
  const budgetOptions = BUDGETS[type].includes(maxBudget) ? BUDGETS[type] : [...BUDGETS[type], maxBudget].sort((a, b) => a - b);

  return (
    <Shell>
      <main className="mx-auto max-w-[1240px] px-6 pt-6">
        <p className="text-[12px] font-medium uppercase tracking-[0.2em] text-[#3e6b52]">
          {loading ? "Searching…" : `${shown.length} home${shown.length === 1 ? "" : "s"} available`}
        </p>
        <h1 className="mt-4 font-[family-name:var(--font-serif)] text-[48px] leading-none sm:text-[80px]">
          Browse <em className="text-[#3e6b52]">homes</em>
        </h1>
        <p className="mt-6 max-w-[520px] text-[17px] leading-relaxed text-[#5f6f64]">
          Verified listings across Nigeria, with the full cost shown before you call.
        </p>

        {/* mobile search + chips */}
        <div className="mt-8 lg:hidden">
          <div className="flex gap-3">
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search area or street"
              className="h-14 min-w-0 flex-1 border border-[#e1dbca] bg-[#faf7ef] px-5 text-[15px] outline-none"
            />
            <button onClick={() => setSheet(true)} className="h-14 bg-[#14372e] px-6 text-[12px] uppercase tracking-[0.18em] text-[#f3ede0]">Filters</button>
          </div>
          <div className="mt-4 flex flex-wrap gap-2 text-[14px]">
            <span className="bg-[#14372e] px-4 py-2 capitalize text-[#f3ede0]">{type}</span>
            {(area || state) && <button onClick={() => { setState(""); setArea(""); }} className="border border-[#e1dbca] bg-[#faf7ef] px-4 py-2">{area || state} ✕</button>}
            {beds > 0 && <button onClick={() => setBeds(0)} className="border border-[#e1dbca] bg-[#faf7ef] px-4 py-2">{beds}+ beds ✕</button>}
            {maxBudget < MAX[type] && <button onClick={() => setMaxBudget(MAX[type])} className="border border-[#e1dbca] bg-[#faf7ef] px-4 py-2">Up to {naira(maxBudget)} ✕</button>}
            {onlyVerified && <button onClick={() => setOnlyVerified(false)} className="border border-[#e1dbca] bg-[#faf7ef] px-4 py-2">Verified ✕</button>}
          </div>
        </div>

        {/* filters */}
        <form
          onSubmit={(e) => { e.preventDefault(); resultsRef.current?.scrollIntoView({ behavior: "smooth" }); }}
          className="mt-10 hidden border border-[#e1dbca] bg-[#faf7ef] lg:grid lg:grid-cols-[auto_1fr_1fr_1.3fr_0.8fr_0.8fr_auto]"
        >
          <div className="flex items-center gap-1 border-b border-[#e1dbca] p-3 lg:border-b-0 lg:border-r">
            {(["rent", "sale"] as const).map((t) => (
              <button
                type="button"
                key={t}
                onClick={() => changeType(t)}
                className={`px-5 py-3 text-[12px] uppercase tracking-[0.18em] ${type === t ? "bg-[#14372e] text-[#f3ede0]" : "text-[#5f6f64]"}`}
              >
                {t}
              </button>
            ))}
          </div>

          <label className={cell}>
            <span className={cellLabel}>State</span>
            <select className={cellSelect} value={state} onChange={(e) => { setState(e.target.value); setArea(""); }}>
              <option value="">All states</option>
              {STATES.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
          </label>

          <label className={cell}>
            <span className={cellLabel}>Area</span>
            <select className={cellSelect} value={area} onChange={(e) => setArea(e.target.value)}>
              <option value="">All areas</option>
              {(AREAS_BY_STATE[state] ?? []).map((a) => <option key={a} value={a}>{a}</option>)}
            </select>
          </label>

          <label className={cell}>
            <span className={cellLabel}>Max yearly budget</span>
            <select className={cellSelect} value={maxBudget} onChange={(e) => setMaxBudget(+e.target.value)}>
              {budgetOptions.map((b) => (
                <option key={b} value={b}>{b >= MAX[type] ? "Any budget" : `₦${b.toLocaleString("en-NG")}`}</option>
              ))}
            </select>
          </label>

          <label className={cell}>
            <span className={cellLabel}>Bedrooms</span>
            <select className={cellSelect} value={beds} onChange={(e) => setBeds(+e.target.value)}>
              {BEDS.map((b) => <option key={b} value={b}>{b === 0 ? "Any" : `${b}+`}</option>)}
            </select>
          </label>

          <div className={cell}>
            <span className={cellLabel}>Verified only</span>
            <button type="button" onClick={() => setOnlyVerified(!onlyVerified)} className="mt-1 text-[15px]">
              {onlyVerified ? "✓ On" : "Off"}
            </button>
          </div>

          <button className="bg-[#14372e] px-10 py-5 text-[12px] uppercase tracking-[0.2em] text-[#f3ede0]">Search</button>
        </form>

        {search && (
          <p className="mt-4 hidden text-[14px] text-[#5f6f64] lg:block">
            Showing results for “{search}”{" "}
            <button onClick={() => setSearch("")} className="ml-2 border-b border-[#14372e] text-[#14372e]">Clear</button>
          </p>
        )}

        {/* results */}
        <div ref={resultsRef} className="mt-12 flex items-center justify-between scroll-mt-6">
          <h2 className="font-[family-name:var(--font-serif)] text-[26px]">
            {loading ? "Searching…" : `${shown.length} home${shown.length === 1 ? "" : "s"}`}
          </h2>
          <label className="flex items-center gap-2 border-b border-[#14372e] pb-1 text-[12px] uppercase tracking-[0.16em]">
            Sort:
            <select value={sort} onChange={(e) => setSort(e.target.value)} className="bg-transparent uppercase outline-none">
              <option value="newest">Newest</option>
              <option value="low">Price: low to high</option>
              <option value="high">Price: high to low</option>
            </select>
          </label>
        </div>

        {err && <p className="mt-6 border border-[#b3261e]/40 bg-[#b3261e]/5 p-4 text-[14px] text-[#b3261e]">{err}</p>}

        {!loading && shown.length === 0 && (
          <div className="mt-8 border border-[#e1dbca] bg-[#faf7ef] p-12 text-center text-[#5f6f64]">
            No homes match yet. Try a higher budget or fewer filters.
          </div>
        )}

        <div className="mt-8 grid gap-x-8 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
          {shown.slice(0, visible).map((l, i) => {
            const photo = [...(l.listing_photos ?? [])].sort((a: any, b: any) => a.position - b.position)[0];
            const total = Number(l.price_per_year) + Number(l.agent_fee) + Number(l.legal_fee) + Number(l.agreement_fee);
            const saved = favs.has(l.id);
            return (
              <Link
                key={l.id}
                href={R.listing(l.id)}
                onClick={(e) => { if (authReady && !userId) { e.preventDefault(); router.push(R.register); } }}
                className="group block"
              >
                <div className="relative aspect-[5/4] overflow-hidden">
                  {photo ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={photo.image_url} alt={l.title} className="h-full w-full object-cover" />
                  ) : (
                    <Scene tone={i} />
                  )}
                  <button
                    onClick={(e) => toggleFav(e, l.id)}
                    aria-label={saved ? "Remove from saved" : "Save home"}
                    className="absolute right-3 top-3 grid h-10 w-10 place-items-center rounded-full bg-[#faf7ef]"
                  >
                    <Heart size={17} className={saved ? "fill-[#14372e] text-[#14372e]" : "text-[#14372e]"} />
                  </button>
                  {l.profiles?.is_verified && <div className="absolute bottom-3 left-3"><VerifiedTag /></div>}
                </div>
                <div className="mt-4 flex items-baseline justify-between gap-4 border-b border-[#ddd6c4] pb-3">
                  <div>
                    <h3 className="font-[family-name:var(--font-serif)] text-[24px] leading-tight group-hover:underline">{l.title}</h3>
                    <p className="mt-1 text-[14px] text-[#5f6f64]">{[l.address_note, l.area].filter(Boolean).join(", ")}</p>
                  </div>
                  <p className="whitespace-nowrap text-[15px] font-medium">
                    {naira(l.price_per_year)}<span className="text-[#5f6f64]">{l.type === "rent" ? " / yr" : ""}</span>
                  </p>
                </div>
                <p className="mt-3 text-[13px] text-[#5f6f64]">{l.bedrooms ?? "-"} beds &nbsp;&nbsp; {l.bathrooms ?? "-"} baths</p>
                <p className="mt-1 text-[13px] font-medium text-[#3e6b52]">Total move-in ≈ {naira(total)}</p>
              </Link>
            );
          })}
        </div>

        {shown.length > visible && (
          <div className="mt-16 text-center">
            <button
              onClick={() => setVisible(visible + PAGE)}
              className="border border-[#14372e] px-10 py-5 text-[12px] uppercase tracking-[0.2em] hover:bg-[#14372e] hover:text-[#f3ede0]"
            >
              Load more homes
            </button>
          </div>
        )}
      {sheet && (
          <div className="fixed inset-0 z-50 flex flex-col bg-[#f3ede0] lg:hidden">
            <div className="flex-1 overflow-auto px-6 pt-8">
              <div className="flex items-center justify-between">
                <h2 className="font-[family-name:var(--font-serif)] text-[34px]">Filters</h2>
                <button
                  onClick={() => { setState(""); setArea(""); setMaxBudget(MAX[type]); setBeds(0); setOnlyVerified(false); setSearch(""); }}
                  className="border-b border-[#14372e] text-[12px] uppercase tracking-[0.18em]"
                >
                  Clear all
                </button>
              </div>

              <p className="mb-3 mt-8 text-[11px] uppercase tracking-[0.16em] text-[#5f6f64]">Listing type</p>
              <div className="grid grid-cols-2 border border-[#e1dbca] bg-[#faf7ef]">
                {(["rent", "sale"] as const).map((t) => (
                  <button key={t} onClick={() => changeType(t)} className={`h-14 text-[13px] uppercase tracking-[0.18em] ${type === t ? "bg-[#14372e] text-[#f3ede0]" : "text-[#5f6f64]"}`}>{t}</button>
                ))}
              </div>

              <p className="mb-3 mt-8 text-[11px] uppercase tracking-[0.16em] text-[#5f6f64]">State</p>
              <select className="h-14 w-full border border-[#e1dbca] bg-[#faf7ef] px-4 text-[15px] outline-none" value={state} onChange={(e) => { setState(e.target.value); setArea(""); }}>
                <option value="">All states</option>
                {STATES.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>

              <p className="mb-3 mt-6 text-[11px] uppercase tracking-[0.16em] text-[#5f6f64]">Area</p>
              <select className="h-14 w-full border border-[#e1dbca] bg-[#faf7ef] px-4 text-[15px] outline-none" value={area} onChange={(e) => setArea(e.target.value)}>
                <option value="">All areas</option>
                {(AREAS_BY_STATE[state] ?? []).map((a) => <option key={a} value={a}>{a}</option>)}
              </select>

              <p className="mb-3 mt-8 text-[11px] uppercase tracking-[0.16em] text-[#5f6f64]">Max yearly budget</p>
              <input
                type="range"
                min={0}
                max={budgetOptions.length - 1}
                step={1}
                value={Math.max(0, budgetOptions.indexOf(maxBudget))}
                onChange={(e) => setMaxBudget(budgetOptions[+e.target.value])}
                className="w-full accent-[#14372e]"
              />
              <p className="mt-2 text-center text-[15px] font-medium">{maxBudget >= MAX[type] ? "Any budget" : "Up to " + naira(maxBudget)}</p>

              <p className="mb-3 mt-8 text-[11px] uppercase tracking-[0.16em] text-[#5f6f64]">Bedrooms</p>
              <div className="flex flex-wrap gap-2">
                {BEDS.map((b) => (
                  <button key={b} onClick={() => setBeds(b)} className={`h-12 min-w-[56px] border px-4 text-[15px] ${beds === b ? "border-[#14372e] bg-[#14372e] text-[#f3ede0]" : "border-[#e1dbca] bg-[#faf7ef]"}`}>
                    {b === 0 ? "Any" : `${b}+`}
                  </button>
                ))}
              </div>

              <p className="mb-3 mt-8 text-[11px] uppercase tracking-[0.16em] text-[#5f6f64]">Verified agents only</p>
              <div className="flex items-center justify-between pb-8">
                <span className="text-[16px]">Show only verified listings</span>
                <button
                  role="switch"
                  aria-checked={onlyVerified}
                  onClick={() => setOnlyVerified(!onlyVerified)}
                  className={`relative h-8 w-14 rounded-full ${onlyVerified ? "bg-[#14372e]" : "bg-[#ddd6c4]"}`}
                >
                  <span className={`absolute top-1 h-6 w-6 rounded-full bg-[#faf7ef] transition-all ${onlyVerified ? "left-7" : "left-1"}`} />
                </button>
              </div>
            </div>
            <div className="border-t border-[#ddd6c4] bg-[#faf7ef] p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))]">
              <button onClick={() => setSheet(false)} className="h-14 w-full bg-[#14372e] text-[12px] uppercase tracking-[0.2em] text-[#f3ede0]">
                {loading ? "Searching…" : `Show ${shown.length} home${shown.length === 1 ? "" : "s"}`}
              </button>
            </div>
          </div>
        )}
      </main>
    </Shell>
  );
}
