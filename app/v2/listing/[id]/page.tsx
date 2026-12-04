"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import Shell, { ListingCard, Scene, VerifiedTag, R } from "@/components/v2/Shell";

const naira = (n: number) => `₦${Number(n).toLocaleString("en-NG")}`;
const sortPhotos = (p: any[] = []) => [...p].sort((a, b) => a.position - b.position);
const REASONS = ["Fake listing", "Already taken", "Wrong price or details", "Suspicious agent", "Other"];

const solid = "flex h-14 w-full items-center justify-center bg-[#14372e] text-[12px] uppercase tracking-[0.2em] text-[#f3ede0]";
const outline = "flex h-14 w-full items-center justify-center border border-[#14372e] text-[12px] uppercase tracking-[0.2em] hover:bg-[#14372e]/5";

function ListingPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [status, setStatus] = useState<"loading" | "ok" | "missing">("loading");
  const [l, setL] = useState<any>(null);
  const [agentCount, setAgentCount] = useState(0);
  const [similar, setSimilar] = useState<any[]>([]);
  const [active, setActive] = useState(0);
  const [gallery, setGallery] = useState(false);
  const [userId, setUserId] = useState<string | null>(null);
  const [fav, setFav] = useState(false);
  const [msg, setMsg] = useState("");
  const [reporting, setReporting] = useState(false);
  const [reason, setReason] = useState(REASONS[0]);

  useEffect(() => {
    (async () => {
      const supabase = createClient();
      const { data, error } = await supabase
        .from("listings")
        .select("*, profiles!listings_agent_id_fkey(id,full_name,phone,is_verified,avatar_url), listing_photos(image_url,position)")
        .eq("id", id)
        .single();
      if (error || !data) return setStatus("missing");
      setL(data);
      setStatus("ok");

      const { count } = await supabase.from("listings").select("id", { count: "exact", head: true }).eq("agent_id", data.agent_id).eq("status", "available");
      setAgentCount(count ?? 0);

      const { data: sim } = await supabase
        .from("listings")
        .select("id,title,area,address_note,type,bedrooms,bathrooms,price_per_year,agent_fee,legal_fee,agreement_fee,profiles!listings_agent_id_fkey(is_verified),listing_photos(image_url,position)")
        .eq("area", data.area).eq("status", "available").neq("id", data.id).limit(3);
      setSimilar(sim ?? []);

      const { data: auth } = await supabase.auth.getUser();
      if (auth.user) {
        setUserId(auth.user.id);
        const { data: f } = await supabase.from("favorites").select("listing_id").eq("user_id", auth.user.id).eq("listing_id", id);
        setFav(!!f?.length);
      }
    })();
  }, [id]);

  useEffect(() => {
    if (!gallery) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setGallery(false); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [gallery]);

  async function startChat() {
    if (!userId) return router.push(R.register);
    const supabase = createClient();
    const { data: existing } = await supabase.from("conversations").select("id").eq("listing_id", id).eq("user_id", userId).maybeSingle();
    let cid = existing?.id;
    if (!cid) {
      const { data, error } = await supabase.from("conversations").insert({ listing_id: id, user_id: userId, agent_id: l.agent_id }).select("id").single();
      if (error) return setMsg(error.message);
      cid = data.id;
    }
    router.push(`${R.messages}?c=${cid}`);
  }

  async function toggleFav() {
    if (!userId) return router.push(R.register);
    const supabase = createClient();
    if (fav) await supabase.from("favorites").delete().eq("user_id", userId).eq("listing_id", id);
    else await supabase.from("favorites").insert({ user_id: userId, listing_id: id });
    setFav(!fav);
  }

  async function share() {
    try {
      if (navigator.share) await navigator.share({ title: l.title, url: window.location.href });
      else { await navigator.clipboard.writeText(window.location.href); setMsg("Link copied."); }
    } catch {}
  }

  async function sendReport() {
    if (!userId) { setReporting(false); return router.push(R.register); }
    const { error } = await createClient().from("reports").insert({ listing_id: id, reporter_id: userId, reason });
    setReporting(false);
    setMsg(error ? error.message : "Thanks. We will review this listing.");
  }

  if (status === "loading") return <Shell><p className="mx-auto max-w-[1240px] px-6 text-[#5f6f64]">Loading…</p></Shell>;
  if (status === "missing")
    return (
      <Shell>
        <div className="mx-auto max-w-[1240px] px-6">
          <div className="border border-[#e1dbca] bg-[#faf7ef] p-12 text-center text-[#5f6f64]">
            This listing is not available anymore. <Link href={R.browse} className="border-b border-[#14372e] text-[#14372e]">Browse homes</Link>
          </div>
        </div>
      </Shell>
    );

  const photos = sortPhotos(l.listing_photos);
  const main = photos[active];
  const side = photos.map((p, i) => ({ p, i })).filter(({ i }) => i !== active).slice(0, 2);
  const agent = l.profiles;
  const state = l.state || "Kaduna";
  const fees = [
    { label: l.type === "rent" ? "Annual rent" : "Sale price", v: Number(l.price_per_year) },
    { label: "Agent fee", v: Number(l.agent_fee) },
    { label: "Legal fee", v: Number(l.legal_fee) },
    { label: "Agreement / other fee", v: Number(l.agreement_fee) },
  ].filter((r, i) => i === 0 || r.v > 0);
  const total = fees.reduce((a, r) => a + r.v, 0);
  const days = Math.floor((Date.now() - new Date(l.created_at).getTime()) / 86_400_000);
  const listed = days === 0 ? "today" : `${days} day${days === 1 ? "" : "s"} ago`;
  const digits = (agent?.phone ?? "").replace(/\D/g, "");
  const wa = digits.startsWith("0") ? "234" + digits.slice(1) : digits;
  const initials = (agent?.full_name ?? "A").split(" ").map((w: string) => w[0]).slice(0, 2).join("").toUpperCase();
  const mapQ = encodeURIComponent([l.address_note, l.area, state, "Nigeria"].filter(Boolean).join(", "));

  const stats: [string, string][] = [
    [String(l.bedrooms ?? "-"), "Bedrooms"],
    [String(l.bathrooms ?? "-"), "Bathrooms"],
    [l.property_type ?? "-", "Property type"],
    [l.type === "rent" ? "Yearly" : "For sale", l.type === "rent" ? "Rent term" : "Listing"],
  ];

  return (
    <Shell>
      <main className="mx-auto max-w-[1240px] px-6">
        <div className="flex items-center justify-between lg:hidden">
          <button onClick={() => router.back()} aria-label="Back" className="text-[24px]">←</button>
          <div className="flex gap-6 text-[22px]">
            <button onClick={toggleFav} aria-label="Save">{fav ? "♥" : "♡"}</button>
            <button onClick={share} aria-label="Share">⇪</button>
          </div>
        </div>
        <p className="hidden text-[13px] text-[#5f6f64] lg:block">
          <Link href={R.browse} className="hover:underline">Browse Homes</Link> &nbsp;/&nbsp;{" "}
          <Link href={`${R.browse}?area=${encodeURIComponent(l.area)}`} className="hover:underline">{l.area}</Link> &nbsp;/&nbsp;{" "}
          <span className="text-[#14372e]">{l.title}</span>
        </p>

        {/* gallery */}
        <div className="mt-5 grid gap-3 lg:h-[520px] lg:grid-cols-[1.9fr_1fr]">
          <div className="relative h-72 overflow-hidden lg:h-full">
            {main ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={main.image_url} alt={l.title} className="h-full w-full object-cover" />
            ) : (
              <Scene tone={0} />
            )}
            {agent?.is_verified && <div className="absolute bottom-3 left-3"><VerifiedTag /></div>}
            {photos.length > 1 && <span className="absolute bottom-3 right-3 bg-[#faf7ef] px-3 py-1 text-[12px] lg:hidden">{active + 1} / {photos.length}</span>}
          </div>
          <div className="hidden grid-rows-2 gap-3 lg:grid">
            {[0, 1].map((n) => {
              const s = side[n];
              return (
                <div key={n} className="relative overflow-hidden">
                  {s ? (
                    <button onClick={() => setActive(s.i)} className="h-full w-full">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={s.p.image_url} alt="" className="h-full w-full object-cover" />
                    </button>
                  ) : (
                    <Scene tone={n + 1} />
                  )}
                  {n === 1 && photos.length > 1 && (
                    <button
                      onClick={() => setGallery(true)}
                      className="absolute bottom-3 right-3 bg-[#faf7ef] px-4 py-2 text-[11px] font-medium uppercase tracking-[0.16em]"
                    >
                      View all {photos.length} photos
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>
        {photos.length > 1 && (
          <button onClick={() => setGallery(true)} className="mt-3 border-b border-[#14372e] text-[12px] uppercase tracking-[0.16em] lg:hidden">
            View all {photos.length} photos
          </button>
        )}

        {l.video_url && (
          <div className="mt-10">
            <h2 className="mb-4 font-[family-name:var(--font-serif)] text-[28px]">Video tour</h2>
            <video src={l.video_url} controls playsInline preload="metadata" className="max-h-[520px] w-full bg-black" />
          </div>
        )}

        <div className="mt-12 grid gap-12 lg:grid-cols-[1fr_400px]">
          {/* left */}
          <section>
            <p className="text-[12px] font-medium uppercase tracking-[0.2em] text-[#3e6b52]">
              For {l.type} · Listed {listed}
            </p>
            <h1 className="mt-4 font-[family-name:var(--font-serif)] text-[40px] leading-none sm:text-[68px]">{l.title}</h1>
            <p className="mt-4 text-[17px] text-[#5f6f64]">{[l.address_note, l.area, state].filter(Boolean).join(", ")}</p>

            <div className="mt-8 grid grid-cols-2 border-y border-[#ddd6c4] md:grid-cols-4">
              {stats.map(([v, t], i) => (
                <div key={t} className={`px-5 py-6 ${i > 0 ? "md:border-l md:border-[#ddd6c4]" : "pl-0"}`}>
                  <p className="font-[family-name:var(--font-serif)] text-[30px] leading-none">{v}</p>
                  <p className="mt-3 text-[11px] uppercase tracking-[0.16em] text-[#5f6f64]">{t}</p>
                </div>
              ))}
            </div>

            {l.description && (
              <>
                <h2 className="mt-12 font-[family-name:var(--font-serif)] text-[32px]">About this home</h2>
                <p className="mt-4 max-w-[680px] whitespace-pre-line text-[16px] leading-[1.8] text-[#5f6f64]">{l.description}</p>
              </>
            )}

            <h2 className="mt-12 font-[family-name:var(--font-serif)] text-[32px]">Location</h2>
            <div className="mt-4 h-[280px] overflow-hidden border border-[#ddd6c4]">
              <iframe
                title="Map"
                src={`https://www.google.com/maps?q=${mapQ}&output=embed`}
                loading="lazy"
                className="h-full w-full border-0"
              />
            </div>
          </section>

          {/* right */}
          <aside className="space-y-6 lg:self-start">
            <div className="border border-[#ddd6c4] bg-[#faf7ef] p-7">
              <p className="font-[family-name:var(--font-serif)] text-[40px] leading-none">
                {naira(l.price_per_year)}
                <span className="ml-2 font-sans text-[14px] text-[#5f6f64]">{l.type === "rent" ? "/ year" : ""}</span>
              </p>
              <p className="mb-2 mt-7 text-[11px] uppercase tracking-[0.16em] text-[#5f6f64]">Total move-in cost</p>
              {fees.map((r) => (
                <div key={r.label} className="flex justify-between border-b border-[#ddd6c4] py-3 text-[14px]">
                  <span>{r.label}</span><span>{naira(r.v)}</span>
                </div>
              ))}
              <div className="mt-5 flex items-baseline justify-between">
                <span className="text-[11px] uppercase tracking-[0.16em]">You pay upfront</span>
                <span className="font-[family-name:var(--font-serif)] text-[30px] text-[#3e6b52]">{naira(total)}</span>
              </div>
              <p className="mt-4 text-[12px] text-[#5f6f64]">Fees are set by the agent. Confirm all amounts before paying.</p>
              <div className="mt-5 border-t border-[#ddd6c4] pt-4 text-[13px] leading-relaxed text-[#5f6f64]">
                <p className="font-medium text-[#14372e]">Stay safe</p>
                <p className="mt-1">Never pay any money before you have seen the home in person and met the agent. Abode NG will never ask you to pay through chat, and fees are only paid in person at signing. See something suspicious? Use Report listing.</p>
              </div>
            </div>

            <div className="border border-[#ddd6c4] bg-[#faf7ef] p-7">
              <div className="flex items-center gap-4">
                {agent?.avatar_url ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={agent.avatar_url} alt="" className="h-14 w-14 rounded-full object-cover" />
                ) : (
                  <div className="grid h-14 w-14 place-items-center rounded-full bg-[#14372e] font-[family-name:var(--font-serif)] text-[20px] text-[#f3ede0]">{initials}</div>
                )}
                <div>
                  <Link href={R.agent(agent?.id)} className="font-[family-name:var(--font-serif)] text-[22px] hover:underline">{agent?.full_name ?? "Agent"}</Link>
                  <p className="text-[12px] text-[#5f6f64]">
                    {agent?.is_verified && <span className="mr-2 uppercase tracking-[0.14em] text-[#3e6b52]">✓ Verified</span>}
                    {agentCount} active listing{agentCount === 1 ? "" : "s"}
                  </p>
                </div>
              </div>

              <div className="mt-6 space-y-3">
                {digits ? (
                  <>
                    <a href={`tel:${digits}`} className={solid}>Call agent</a>
                    <a
                      href={`https://wa.me/${wa}?text=${encodeURIComponent(`Hi, I saw "${l.title}" on Abode NG. Is it still available?`)}`}
                      target="_blank"
                      rel="noreferrer"
                      className={outline}
                    >
                      WhatsApp
                    </a>
                  </>
                ) : (
                  <p className="text-[14px] text-[#5f6f64]">This agent has not added a phone number.</p>
                )}
                {userId !== l.agent_id && <button onClick={startChat} className={outline}>Send a message</button>}
              </div>

              <div className="mt-5 flex justify-center gap-6 text-[11px] uppercase tracking-[0.16em] text-[#5f6f64]">
                <button onClick={toggleFav} className="border-b border-[#5f6f64]/50">{fav ? "♥ Saved" : "♡ Save"}</button>
                <button onClick={share} className="border-b border-[#5f6f64]/50">Share</button>
                <button onClick={() => setReporting(true)} className="border-b border-[#5f6f64]/50">Report listing</button>
              </div>
              {msg && <p className="mt-4 text-center text-[13px] text-[#3e6b52]">{msg}</p>}
            </div>

            {reporting && (
              <div className="border border-[#ddd6c4] bg-[#faf7ef] p-6">
                <p className="mb-3 font-[family-name:var(--font-serif)] text-[20px]">What is wrong with this listing?</p>
                <select value={reason} onChange={(e) => setReason(e.target.value)} className="h-12 w-full border border-[#e1dbca] bg-[#f3ede0] px-4 outline-none">
                  {REASONS.map((r) => <option key={r}>{r}</option>)}
                </select>
                <div className="mt-3 grid grid-cols-2 gap-3">
                  <button onClick={sendReport} className="h-12 bg-[#b3261e] text-[12px] uppercase tracking-[0.16em] text-white">Send report</button>
                  <button onClick={() => setReporting(false)} className="h-12 border border-[#14372e] text-[12px] uppercase tracking-[0.16em]">Cancel</button>
                </div>
              </div>
            )}
          </aside>
        </div>

        {similar.length > 0 && (
          <section className="mt-24">
            <div className="flex items-end justify-between">
              <h2 className="font-[family-name:var(--font-serif)] text-[44px]">Similar homes</h2>
              <Link href={`${R.browse}?area=${encodeURIComponent(l.area)}`} className="border-b border-[#14372e] pb-1 text-[12px] uppercase tracking-[0.18em]">View all →</Link>
            </div>
            <div className="mt-8 grid gap-8 md:grid-cols-3">
              {similar.map((s, i) => <ListingCard key={s.id} l={s} i={i} ratio="aspect-[5/4]" />)}
            </div>
          </section>
        )}
      </main>

      {/* mobile action bar */}
      <div className="fixed inset-x-0 bottom-0 z-50 flex gap-2 border-t border-[#ddd6c4] bg-[#faf7ef] p-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] lg:hidden">
        {digits && (
          <>
            <a href={`tel:${digits}`} className="flex h-12 flex-1 items-center justify-center bg-[#14372e] text-[11px] uppercase tracking-[0.16em] text-[#f3ede0]">Call</a>
            <a href={`https://wa.me/${wa}?text=${encodeURIComponent(`Hi, I saw "${l.title}" on Abode NG. Is it still available?`)}`} target="_blank" rel="noreferrer" className="flex h-12 flex-1 items-center justify-center border border-[#14372e] text-[11px] uppercase tracking-[0.16em]">WhatsApp</a>
          </>
        )}
        {userId !== l.agent_id && <button onClick={startChat} className="flex h-12 flex-1 items-center justify-center border border-[#14372e] text-[11px] uppercase tracking-[0.16em]">Message</button>}
      </div>

      {/* all photos */}
      {gallery && (
        <div className="fixed inset-0 z-50 overflow-auto bg-[#14382f]/95 p-6" onClick={() => setGallery(false)}>
          <div className="mx-auto max-w-[1100px]" onClick={(e) => e.stopPropagation()}>
            <div className="mb-6 flex items-center justify-between text-[#f3ede0]">
              <p className="font-[family-name:var(--font-serif)] text-[24px]">{l.title}</p>
              <button onClick={() => setGallery(false)} className="text-[12px] uppercase tracking-[0.18em]">Close ✕</button>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              {photos.map((p, i) => (
                <button key={p.image_url} onClick={() => { setActive(i); setGallery(false); }} className="aspect-[4/3] overflow-hidden">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={p.image_url} alt="" className="h-full w-full object-cover" />
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </Shell>
  );
}

export default function Page() {
  return (
    <Suspense fallback={null}>
      <ListingPage />
    </Suspense>
  );
}
