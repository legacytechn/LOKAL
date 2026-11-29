"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Search, Heart, Check } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";

import { STATES, AREAS_BY_STATE } from "@/lib/locations";
const BEDS = [0, 1, 2, 3, 4];

const naira = (n: number) =>
  n >= 1e12 ? `₦${+(n / 1e12).toFixed(1)}T` : n >= 1e9 ? `₦${+(n / 1e9).toFixed(1)}B` : n >= 1e6 ? `₦${+(n / 1e6).toFixed(1)}M` : `₦${Number(n).toLocaleString("en-NG")}`;

const MIN = { rent: 500_000, sale: 5_000_000 };
const MAX = { rent: 25_000_000, sale: 1_000_000_000_000 };

export default function BrowsePage() {
  const router = useRouter();
  const [authReady, setAuthReady] = useState(false);
  const [type, setType] = useState<"rent" | "sale">("rent");
  const [state, setState] = useState("");
  const [area, setArea] = useState("");
  const [maxBudget, setMaxBudget] = useState(25_000_000);
  const [beds, setBeds] = useState(0);
  const [onlyVerified, setOnlyVerified] = useState(false);
  const [sort, setSort] = useState("newest");
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [listings, setListings] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [favs, setFavs] = useState<Set<string>>(new Set());
  const [userId, setUserId] = useState("");
  const [favMsg, setFavMsg] = useState("");
  const [err, setErr] = useState("");

  useEffect(() => {
    let cancelled = false;
    (async () => {
      await new Promise((r) => setTimeout(r, 250));
      if (cancelled) return;
      setLoading(true);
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

  useEffect(() => { setMaxBudget(MAX[type]); }, [type]);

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

  const shown = onlyVerified ? listings.filter((l) => l.profiles?.is_verified) : listings;

  async function toggleFav(e: React.MouseEvent, id: string) {
    e.preventDefault();
    e.stopPropagation();
    if (!userId) return router.push("/?tab=register");
    setFavMsg("");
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

  function clearAll() {
    setType("rent"); setArea(""); setMaxBudget(15_000_000); setBeds(0);
    setOnlyVerified(false); setSearchInput(""); setSearch("");
  }

  const label = "mb-2 mt-5 text-xs font-medium uppercase tracking-wider text-white/50";

  return (
    <div className="min-h-screen bg-[#04100f] text-white" style={{ backgroundImage: "radial-gradient(60% 40% at 0% 0%, rgba(25,245,192,0.14), transparent)" }}>
      <Navbar />
      <main className="mx-auto max-w-7xl px-6">
        <h1 className="text-5xl font-extrabold">Browse <span className="text-[#19f5c0]">Homes</span></h1>
        <p className="mt-2 text-white/60">Find verified homes across Nigeria, at the best prices.</p>

        <form
          onSubmit={(e) => { e.preventDefault(); setSearch(searchInput); }}
          className="mt-6 flex items-center gap-3 rounded-2xl border border-white/10 bg-white/5 p-2 pl-4"
        >
          <Search size={20} className="text-[#19f5c0]" />
          <input
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Search by area, street or keyword"
            className="flex-1 bg-transparent outline-none placeholder:text-white/50"
          />
          <button className="rounded-xl bg-[#19f5c0] px-6 py-3 font-semibold text-black">Search</button>
        </form>

        <div className="mt-6 grid gap-6 lg:grid-cols-[300px_1fr]">
          {/* filters */}
          <aside className="h-fit rounded-2xl border border-white/10 bg-white/5 p-5">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold">Filters</h2>
              <button onClick={clearAll} className="text-sm text-[#19f5c0]">Clear all</button>
            </div>

            <p className={label}>Listing type</p>
            <div className="grid grid-cols-2 rounded-xl border border-white/10 p-1">
              {(["rent", "sale"] as const).map((t) => (
                <button key={t} onClick={() => setType(t)} className={`rounded-lg py-2 font-medium capitalize ${type === t ? "bg-[#19f5c0] text-black" : "text-white/70"}`}>{t}</button>
              ))}
            </div>

            <p className={label}>Area</p>
            <div className={state === "" ? "rounded-xl ring-2 ring-[#19f5c0]/60 animate-pulse" : ""}>
              <select className="w-full rounded-xl border border-white/10 bg-[#0d1a19] px-4 py-3 outline-none" value={state} onChange={(e) => { setState(e.target.value); setArea(""); }}>
              <option value="">All states</option>
              {STATES.map((t) => <option key={t} value={t}>{t}</option>)}
            </select>
            </div>
            {state === "" && <p className="mt-1 text-xs text-[#19f5c0]">New: pick a state to see homes in other cities</p>}
            <select value={area} onChange={(e) => setArea(e.target.value)} className="w-full rounded-xl border border-white/10 bg-[#0d1a19] px-4 py-3 outline-none">
              <option value="">All areas</option>
              {(AREAS_BY_STATE[state] ?? []).map((a) => <option key={a} value={a}>{a}</option>)}
            </select>

            <p className={label}>Max yearly budget</p>
            <input type="range" min={0} max={1000} step={1}
              value={Math.round(1000 * Math.log(maxBudget / MIN[type]) / Math.log(MAX[type] / MIN[type]))}
              onChange={(e) => { const v = +e.target.value; setMaxBudget(v >= 1000 ? MAX[type] : Math.round(MIN[type] * Math.pow(MAX[type] / MIN[type], v / 1000))); }}
              className="w-full accent-[#19f5c0]" />
            <div className="mt-1 flex justify-between text-sm font-semibold">
              <span>{naira(MIN[type])}</span><span>Up to {naira(maxBudget)}</span>
            </div>

            <p className={label}>Bedrooms</p>
            <div className="flex flex-wrap gap-2">
              {BEDS.map((b) => (
                <button key={b} onClick={() => setBeds(b)} className={`rounded-xl border px-4 py-2 text-sm ${beds === b ? "border-[#19f5c0] bg-[#19f5c0] font-semibold text-black" : "border-white/10 text-white/80"}`}>
                  {b === 0 ? "Any" : `${b}+`}
                </button>
              ))}
            </div>

            <label className="mt-5 flex cursor-pointer items-center gap-2 text-xs uppercase tracking-wider text-white/60">
              <input type="checkbox" checked={onlyVerified} onChange={(e) => setOnlyVerified(e.target.checked)} className="h-4 w-4 accent-[#19f5c0]" />
              Verified agents only
            </label>
          </aside>

          {/* results */}
          <section>
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-xl font-bold">{loading ? "Searching..." : `${shown.length} home${shown.length === 1 ? "" : "s"} found`}</h2>
              <select value={sort} onChange={(e) => setSort(e.target.value)} className="rounded-xl border border-white/10 bg-[#0d1a19] px-4 py-2 outline-none">
                <option value="newest">Newest</option>
                <option value="low">Price: low to high</option>
                <option value="high">Price: high to low</option>
              </select>
            </div>

            {favMsg && <p className="mb-4 text-sm text-[#19f5c0]">{favMsg}</p>}

            {err && <p className="mb-4 rounded-xl border border-red-500/40 bg-red-500/10 p-4 text-sm text-red-300">{err}</p>}

            {!loading && shown.length === 0 && (
              <div className="rounded-2xl border border-white/10 bg-white/5 p-10 text-center text-white/60">
                No homes match yet. Try widening your filters.
              </div>
            )}

            <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
              {shown.map((l) => {
                const photo = [...(l.listing_photos ?? [])].sort((a: any, b: any) => a.position - b.position)[0];
                const total = Number(l.price_per_year) + Number(l.agent_fee) + Number(l.legal_fee) + Number(l.agreement_fee);
                return (
                  <Link key={l.id} href={`/listing/${l.id}`} onClick={(e) => { if (authReady && !userId) { e.preventDefault(); router.push("/?tab=register"); } }} className="overflow-hidden rounded-2xl border border-white/10 bg-[#0d1a19] transition hover:border-[#19f5c0]/50">
                    <div className="relative h-48 bg-gradient-to-br from-[#0f4d44] to-[#0a1f2e]">
                      {photo && (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={photo.image_url} alt={l.title} className="h-full w-full object-cover" />
                      )}
                      <span className="absolute left-3 top-3 rounded-lg bg-black/70 px-3 py-1 text-xs font-semibold">For {l.type}</span>
                      <button onClick={(e) => toggleFav(e, l.id)} className="absolute right-3 top-3 grid h-10 w-10 place-items-center rounded-full bg-black/60"><Heart size={18} className={favs.has(l.id) ? "fill-[#19f5c0] text-[#19f5c0]" : ""} /></button>
                      {l.profiles?.is_verified && (
                        <span className="absolute bottom-3 left-3 flex items-center gap-1 rounded-lg bg-[#19f5c0] px-3 py-1 text-xs font-semibold text-black"><Check size={14} /> Verified agent</span>
                      )}
                    </div>
                    <div className="p-4">
                      <p className="text-2xl font-extrabold">{naira(l.price_per_year)}<span className="ml-1 text-sm font-normal text-white/60">{l.type === "rent" ? "/ year" : ""}</span></p>
                      <p className="text-xs text-[#19f5c0]">Total move-in: ≈ {naira(total)}</p>
                      <p className="mt-2 font-semibold">{l.title}</p>
                      <p className="text-sm text-white/50">{[l.address_note, l.area].filter(Boolean).join(", ")}</p>
                      <div className="mt-3 flex gap-4 border-t border-white/10 pt-3 text-sm text-white/70">
                        <span><b className="text-white">{l.bedrooms ?? "-"}</b> bed</span>
                        <span><b className="text-white">{l.bathrooms ?? "-"}</b> bath</span>
                      </div>
                    </div>
                  </Link>
                );
              })}
            </div>
          </section>
        </div>
      </main>
      <Footer />
    </div>
  );
}
