"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import Light from "@/components/light/Page";
import HomeCard, { naira } from "@/components/light/HomeCard";
import { STATES, AREAS_BY_STATE } from "@/lib/locations";

const BEDS = [0, 1, 2, 3, 4];
const MIN = { rent: 500_000, sale: 5_000_000 };
const MAX = { rent: 25_000_000, sale: 1_000_000_000_000 };
const PAGE = 9;

const cell = "bg-[#faf7ef] px-5 py-4";
const sel = "mt-1 w-full bg-transparent text-[16px] text-[#1a2b24] outline-none";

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
  const [err, setErr] = useState("");
  const [limit, setLimit] = useState(PAGE);
  const first = useRef(true);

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
        setLimit(PAGE);
        setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, [type, state, area, maxBudget, beds, search, sort]);

  useEffect(() => {
    if (first.current) { first.current = false; return; }
    setMaxBudget(MAX[type]);
  }, [type]);

  useEffect(() => {
    const p = new URLSearchParams(window.location.search);
    const s = p.get("state");
    if (s && STATES.includes(s)) setState(s);
    const a = p.get("area");
    if (a) setArea(a);
    const m = Number(p.get("max"));
    if (m > 0) setMaxBudget(m);
    const b = Number(p.get("beds"));
    if (b > 0) setBeds(b);
    const q = p.get("q");
    if (q) { setSearchInput(q); setSearch(q); }
  }, []);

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
    if (!userId) return router.push("/login?tab=register");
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
    setType("rent"); setState(""); setArea(""); setMaxBudget(MAX.rent); setBeds(0);
    setOnlyVerified(false); setSearchInput(""); setSearch("");
  }

  const slider = Math.round(1000 * Math.log(maxBudget / MIN[type]) / Math.log(MAX[type] / MIN[type]));
  const count = shown.length;

  return (
    <Light>
      <div className="wrap pb-28 pt-6">
        <p className="eyebrow mb-5">{loading ? "Searching" : `${count} home${count === 1 ? "" : "s"} available`}</p>
        <h1 className="serif text-6xl leading-none text-[#13372d] md:text-8xl">
          Browse <span className="acc">homes</span>
        </h1>
        <p className="mt-8 max-w-xl text-[17px] leading-8 text-[#6b7a70]">
          Verified listings across Nigeria, with the full cost shown before you call.
        </p>

        <form
          onSubmit={(e) => { e.preventDefault(); setSearch(searchInput); }}
          className="mt-12 grid grid-cols-2 gap-px border border-[#e4dccb] bg-[#e4dccb] lg:grid-cols-4"
        >
          <div className={cell}>
            <p className="label">Listing type</p>
            <div className="mt-2 flex gap-2">
              {(["rent", "sale"] as const).map((t) => (
                <button
                  type="button"
                  key={t}
                  onClick={() => setType(t)}
                  className={`h-10 flex-1 text-[12px] font-medium uppercase tracking-[0.18em] ${type === t ? "bg-[#13372d] text-[#f3ede0]" : "text-[#6b7a70]"}`}
                >
                  {t}
                </button>
              ))}
            </div>
          </div>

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
            <p className="label">Keyword</p>
            <input className={`${sel} placeholder:text-[#8a958d]`} value={searchInput} onChange={(e) => setSearchInput(e.target.value)} placeholder="Area, street or keyword" />
          </div>

          <div className={cell}>
            <p className="label">Max yearly budget</p>
            <p className="mt-1 text-[16px] text-[#1a2b24]">Up to {naira(maxBudget)}</p>
            <input
              type="range" min={0} max={1000} step={1} value={slider}
              onChange={(e) => { const v = +e.target.value; setMaxBudget(v >= 1000 ? MAX[type] : Math.round(MIN[type] * Math.pow(MAX[type] / MIN[type], v / 1000))); }}
              className="mt-1 w-full accent-[#13372d]"
            />
          </div>

          <div className={cell}>
            <p className="label">Bedrooms</p>
            <select className={sel} value={beds} onChange={(e) => setBeds(+e.target.value)}>
              {BEDS.map((b) => <option key={b} value={b}>{b === 0 ? "Any" : `${b}+`}</option>)}
            </select>
          </div>

          <div className={cell}>
            <p className="label">Verified only</p>
            <button type="button" onClick={() => setOnlyVerified(!onlyVerified)} className="mt-1 text-[16px] text-[#1a2b24]">
              {onlyVerified ? "On" : "Off"}
            </button>
          </div>

          <button className="btn-dark col-span-2 min-h-[76px] lg:col-span-1">Search</button>
        </form>

        <div className="mt-14 flex items-center justify-between gap-6">
          <h2 className="serif text-[28px] text-[#13372d]">
            {loading ? "Searching..." : `${count} home${count === 1 ? "" : "s"}`}
            <button onClick={clearAll} className="label ml-6 border-b border-[#6b7a70] pb-0.5 align-middle">Clear filters</button>
          </h2>
          <label className="label flex items-center gap-2 border-b border-[#13372d] pb-1 text-[#13372d]">
            Sort
            <select value={sort} onChange={(e) => setSort(e.target.value)} className="bg-transparent uppercase tracking-[0.12em] outline-none">
              <option value="newest">Newest</option>
              <option value="low">Price: low to high</option>
              <option value="high">Price: high to low</option>
            </select>
          </label>
        </div>

        {err && <p className="mt-6 border border-[#a4472f]/40 bg-[#a4472f]/5 p-4 text-sm text-[#a4472f]">{err}</p>}

        {!loading && count === 0 && (
          <p className="py-20 text-center text-[#6b7a70]">No homes match yet. Try widening your filters.</p>
        )}

        <div className="mt-8 grid gap-x-8 gap-y-14 sm:grid-cols-2 lg:grid-cols-3">
          {shown.slice(0, limit).map((l) => (
            <HomeCard
              key={l.id}
              l={l}
              fav={favs.has(l.id)}
              onFav={(e) => toggleFav(e, l.id)}
              onClick={(e) => { if (authReady && !userId) { e.preventDefault(); router.push("/login?tab=register"); } }}
            />
          ))}
        </div>

        {shown.length > limit && (
          <div className="mt-16 text-center">
            <button onClick={() => setLimit(limit + PAGE)} className="btn-line inline-block border-[#13372d] px-10 py-5 !text-[#13372d]" style={{ borderColor: "#13372d" }}>
              Load more homes
            </button>
          </div>
        )}
      </div>
    </Light>
  );
}
