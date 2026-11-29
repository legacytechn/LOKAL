"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { Heart, Share2, MapPin, Phone, MessageCircle, MessageSquare, Check, Flag } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import Avatar from "@/components/Avatar";

const naira = (n: number) => `₦${Number(n).toLocaleString("en-NG")}`;
const sortPhotos = (p: any[] = []) => [...p].sort((a, b) => a.position - b.position);
const REASONS = ["Fake listing", "Already taken", "Wrong price or details", "Suspicious agent", "Other"];

function ListingPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [state, setState] = useState<"loading" | "ok" | "missing">("loading");
  const [l, setL] = useState<any>(null);
  const [agentCount, setAgentCount] = useState(0);
  const [similar, setSimilar] = useState<any[]>([]);
  const [active, setActive] = useState(0);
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
      if (error || !data) return setState("missing");
      setL(data);
      setState("ok");

      const { count } = await supabase.from("listings").select("id", { count: "exact", head: true }).eq("agent_id", data.agent_id).eq("status", "available");
      setAgentCount(count ?? 0);

      const { data: sim } = await supabase
        .from("listings")
        .select("id,title,area,type,price_per_year,listing_photos(image_url,position)")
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

  async function startChat() {
    if (!userId) return router.push("/?tab=register");
    const supabase = createClient();
    const { data: existing } = await supabase.from("conversations").select("id").eq("listing_id", id).eq("user_id", userId).maybeSingle();
    let cid = existing?.id;
    if (!cid) {
      const { data, error } = await supabase.from("conversations").insert({ listing_id: id, user_id: userId, agent_id: l.agent_id }).select("id").single();
      if (error) return setMsg(error.message);
      cid = data.id;
    }
    router.push(`/messages?c=${cid}`);
  }

  async function toggleFav() {
    if (!userId) return router.push("/?tab=register");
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
    if (!userId) { setReporting(false); return router.push("/?tab=register"); }
    const { error } = await createClient().from("reports").insert({ listing_id: id, reporter_id: userId, reason });
    setReporting(false);
    setMsg(error ? error.message : "Thanks. We will review this listing.");
  }

  const shell = (children: React.ReactNode) => (
    <div className="min-h-screen bg-[#04100f] text-white" style={{ backgroundImage: "radial-gradient(60% 40% at 0% 0%, rgba(25,245,192,0.14), transparent)" }}>
      <Navbar />
      <main className="mx-auto max-w-7xl px-6">{children}</main>
      <Footer />
    </div>
  );

  if (state === "loading") return shell(<p className="text-white/60">Loading...</p>);
  if (state === "missing")
    return shell(
      <div className="rounded-2xl border border-white/10 bg-white/5 p-10 text-center text-white/70">
        This listing is not available anymore. <Link href="/browse" className="text-[#19f5c0]">Browse homes</Link>
      </div>
    );

  const photos = sortPhotos(l.listing_photos);
  const main = photos[active];
  const agent = l.profiles;
  const fees = [
    { label: l.type === "rent" ? "Annual rent" : "Sale price", v: Number(l.price_per_year) },
    { label: "Agent fee", v: Number(l.agent_fee) },
    { label: "Legal fee", v: Number(l.legal_fee) },
    { label: "Agreement / other fee", v: Number(l.agreement_fee) },
  ].filter((r, i) => i === 0 || r.v > 0);
  const total = fees.reduce((a, r) => a + r.v, 0);
  const days = Math.floor((Date.now() - new Date(l.created_at).getTime()) / 86_400_000);
  const digits = (agent?.phone ?? "").replace(/\D/g, "");
  const wa = digits.startsWith("0") ? "234" + digits.slice(1) : digits;
  const initials = (agent?.full_name ?? "A").split(" ").map((w: string) => w[0]).slice(0, 2).join("").toUpperCase();

  return shell(
    <>
      <p className="text-sm text-white/60">
        <Link href="/browse">Browse Homes</Link> › {l.area} › <span className="text-white">{l.title}</span>
      </p>

      {/* gallery */}
      <div className="mt-4 grid gap-3 lg:grid-cols-[2fr_1fr_1fr]">
        <div className="relative h-72 overflow-hidden rounded-2xl bg-gradient-to-br from-[#0f4d44] to-[#0a1f2e] lg:row-span-2 lg:h-[472px]">
          {main && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={main.image_url} alt={l.title} className="h-full w-full object-cover" />
          )}
          <div className="absolute left-4 top-4 flex gap-2">
            <span className="rounded-lg bg-black/70 px-3 py-1 text-sm font-semibold">For {l.type}</span>
            {agent?.is_verified && <span className="flex items-center gap-1 rounded-lg bg-[#19f5c0] px-3 py-1 text-sm font-semibold text-black"><Check size={14} /> Verified agent</span>}
          </div>
        </div>
        {photos.slice(0, 4).map((p, i) => (
          <button key={p.image_url} onClick={() => setActive(i)} className={`hidden h-[230px] overflow-hidden rounded-2xl lg:block ${active === i ? "ring-2 ring-[#19f5c0]" : ""}`}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={p.image_url} alt="" className="h-full w-full object-cover" />
          </button>
        ))}
      </div>
      {photos.length > 1 && (
        <div className="mt-3 flex gap-2 overflow-x-auto lg:hidden">
          {photos.map((p, i) => (
            <button key={p.image_url} onClick={() => setActive(i)} className={`h-16 w-24 shrink-0 overflow-hidden rounded-lg ${active === i ? "ring-2 ring-[#19f5c0]" : ""}`}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={p.image_url} alt="" className="h-full w-full object-cover" />
            </button>
          ))}
        </div>
      )}

      {l.video_url && (
        <div className="mt-6">
          <p className="mb-3 text-lg font-bold text-[#19f5c0]">Video tour</p>
          <video src={l.video_url} controls playsInline preload="metadata" className="max-h-[520px] w-full rounded-2xl bg-black" />
        </div>
      )}

      <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_380px]">
        {/* left */}
        <section>
          <div className="flex items-start justify-between gap-4">
            <div>
              <h1 className="text-4xl font-extrabold">{l.title}</h1>
              <p className="mt-2 flex items-center gap-2 text-white/60"><MapPin size={16} className="text-[#19f5c0]" />{[l.address_note, l.area, "Kaduna"].filter(Boolean).join(", ")}</p>
            </div>
            <div className="flex gap-2">
              <button onClick={toggleFav} className="grid h-12 w-12 place-items-center rounded-xl border border-white/15"><Heart size={20} className={fav ? "fill-[#19f5c0] text-[#19f5c0]" : ""} /></button>
              <button onClick={share} className="grid h-12 w-12 place-items-center rounded-xl border border-white/15"><Share2 size={20} /></button>
            </div>
          </div>
          {msg && <p className="mt-3 text-sm text-[#19f5c0]">{msg}</p>}

          <div className="mt-6 grid grid-cols-2 gap-3 md:grid-cols-4">
            {[
              [l.bedrooms ?? "-", "Bedrooms"],
              [l.bathrooms ?? "-", "Bathrooms"],
              [l.property_type ?? "-", "Property type"],
              [days === 0 ? "Today" : `${days} day${days === 1 ? "" : "s"}`, "Listed"],
            ].map(([v, t]) => (
              <div key={t as string} className="rounded-2xl border border-white/10 bg-white/5 p-4">
                <p className="text-2xl font-bold">{v}</p>
                <p className="text-sm text-white/60">{t}</p>
              </div>
            ))}
          </div>

          {l.description && (
            <>
              <h2 className="mt-8 text-xl font-bold">About this home</h2>
              <p className="mt-2 whitespace-pre-line leading-relaxed text-white/70">{l.description}</p>
            </>
          )}
        </section>

        {/* right */}
        <aside className="space-y-5">
          <div className="rounded-2xl border border-white/10 bg-white/5 p-6">
            <p className="text-4xl font-extrabold">{naira(l.price_per_year)}<span className="ml-2 text-base font-normal text-white/60">{l.type === "rent" ? "/ year" : ""}</span></p>
            <p className="mb-3 mt-5 font-semibold">Total move-in cost</p>
            {fees.map((r) => (
              <div key={r.label} className="flex justify-between border-b border-white/10 py-2 text-sm">
                <span className="text-white/70">{r.label}</span><span className="font-semibold">{naira(r.v)}</span>
              </div>
            ))}
            <div className="mt-4 flex items-center justify-between rounded-xl border border-[#19f5c0]/40 bg-[#19f5c0]/10 px-4 py-3">
              <span>You pay upfront</span><span className="text-xl font-bold text-[#19f5c0]">{naira(total)}</span>
            </div>
            <div className="mt-4 rounded-xl border border-amber-400/40 bg-amber-400/10 p-4 text-sm text-amber-100">
              <p className="font-semibold">Stay safe</p>
              <p className="mt-1 text-amber-100/80">Never pay any money before you have seen the home in person and met the agent. Abode NG will never ask you to pay through chat, and fees are only paid in person at signing. See something suspicious? Use Report this listing.</p>
            </div>

            <p className="mt-3 text-xs text-white/50">Fees are set by the agent. Confirm all amounts before paying.</p>
          </div>

          <div className="rounded-2xl border border-white/10 bg-white/5 p-6">
            <div className="flex items-center gap-4">
              <Avatar src={agent?.avatar_url} name={agent?.full_name} className="h-14 w-14 text-lg" />
              <div>
                <p className="flex items-center gap-2 font-bold"><Link href={`/agent/${agent?.id}`} className="hover:text-[#19f5c0]">{agent?.full_name ?? "Agent"}</Link>{agent?.is_verified && <span className="rounded-md bg-[#19f5c0] px-2 py-0.5 text-xs font-semibold text-black">Verified</span>}</p>
                <p className="text-sm text-white/60">{agentCount} active listing{agentCount === 1 ? "" : "s"}</p>
              </div>
            </div>
            {userId !== l.agent_id && (
              <button onClick={startChat} className="mt-5 flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#19f5c0] font-semibold text-black"><MessageSquare size={18} /> Message agent</button>
            )}
            {digits ? (
              <div className="mt-5 space-y-3">
                <a href={`tel:${digits}`} className="flex h-12 items-center justify-center gap-2 rounded-xl border border-white/20 font-semibold"><Phone size={18} /> Call agent</a>
                <a href={`https://wa.me/${wa}?text=${encodeURIComponent(`Hi, I saw "${l.title}" on Abode NG. Is it still available?`)}`} target="_blank" rel="noreferrer" className="flex h-12 items-center justify-center gap-2 rounded-xl bg-[#25d366] font-semibold text-black"><MessageCircle size={18} /> WhatsApp agent</a>
              </div>
            ) : (
              <p className="mt-5 text-sm text-white/60">This agent has not added a phone number.</p>
            )}
            <Link href={`/agent/${agent?.id}`} className="mt-3 flex h-12 items-center justify-center rounded-xl border border-white/15">View agent profile</Link>
            <p className="mt-4 text-center text-xs text-white/50">
              Never pay before you inspect.{" "}
              <button onClick={() => setReporting(true)} className="inline-flex items-center gap-1 text-red-300 underline"><Flag size={12} /> Report this listing</button>
            </p>
          </div>

          {reporting && (
            <div className="rounded-2xl border border-white/10 bg-[#0d1a19] p-5">
              <p className="mb-3 font-semibold">What is wrong with this listing?</p>
              <select value={reason} onChange={(e) => setReason(e.target.value)} className="w-full rounded-xl border border-white/10 bg-[#0d1a19] px-4 py-3 outline-none">
                {REASONS.map((r) => <option key={r}>{r}</option>)}
              </select>
              <div className="mt-3 flex gap-2">
                <button onClick={sendReport} className="flex-1 rounded-xl bg-red-400 py-3 font-semibold text-black">Send report</button>
                <button onClick={() => setReporting(false)} className="flex-1 rounded-xl border border-white/15 py-3">Cancel</button>
              </div>
            </div>
          )}
        </aside>
      </div>

      {similar.length > 0 && (
        <section className="mt-14">
          <h2 className="mb-4 text-2xl font-bold">Similar homes in {l.area}</h2>
          <div className="grid gap-5 md:grid-cols-3">
            {similar.map((s) => {
              const ph = sortPhotos(s.listing_photos)[0];
              return (
                <Link key={s.id} href={`/listing/${s.id}`} className="overflow-hidden rounded-2xl border border-white/10 bg-[#0d1a19] hover:border-[#19f5c0]/50">
                  <div className="h-40 bg-gradient-to-br from-[#0f4d44] to-[#0a1f2e]">
                    {ph && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={ph.image_url} alt="" className="h-full w-full object-cover" />
                    )}
                  </div>
                  <div className="p-4">
                    <p className="text-xl font-extrabold">{naira(s.price_per_year)}<span className="ml-1 text-sm font-normal text-white/60">{s.type === "rent" ? "/ year" : ""}</span></p>
                    <p className="mt-1 font-semibold">{s.title}</p>
                    <p className="text-sm text-white/50">{s.area}</p>
                  </div>
                </Link>
              );
            })}
          </div>
        </section>
      )}
    </>
  );
}

export default function Page() {
  return (
    <Suspense fallback={null}>
      <ListingPage />
    </Suspense>
  );
}
