"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { Heart } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import Light from "@/components/light/Page";
import HomeCard from "@/components/light/HomeCard";
import Avatar from "@/components/Avatar";

const naira = (n: number) => `₦${Number(n).toLocaleString("en-NG")}`;
const sortPhotos = (p: any[] = []) => [...p].sort((a, b) => a.position - b.position);
const REASONS = ["Fake listing", "Already taken", "Wrong price or details", "Suspicious agent", "Other"];
const FALLBACK = "/house-illustration.svg";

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
        .select("*, profiles!listings_agent_id_fkey(id,full_name,phone,is_verified,avatar_url,company_name), listing_photos(image_url,position)")
        .eq("id", id)
        .single();
      if (error || !data) return setState("missing");
      setL(data);
      setState("ok");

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

  async function startChat() {
    if (!userId) return router.push("/login?tab=register");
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
    if (!userId) return router.push("/login?tab=register");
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
    if (!userId) { setReporting(false); return router.push("/login?tab=register"); }
    const { error } = await createClient().from("reports").insert({ listing_id: id, reporter_id: userId, reason });
    setReporting(false);
    setMsg(error ? error.message : "Thanks. We will review this listing.");
  }

  if (state === "loading") return <Light><div className="wrap py-20 text-[#6b7a70]">Loading...</div></Light>;
  if (state === "missing")
    return (
      <Light>
        <div className="wrap py-20 text-[#4a5a50]">
          This listing is not available anymore. <Link href="/browse" className="border-b border-[#13372d] text-[#13372d]">Browse homes</Link>
        </div>
      </Light>
    );

  const photos = sortPhotos(l.listing_photos);
  const main = photos[active]?.image_url ?? FALLBACK;
  const side = photos.map((p, i) => ({ p, i })).filter((x) => x.i !== active).slice(0, 2);
  const agent = l.profiles;
  const fees = [
    { label: l.type === "rent" ? "Annual rent" : "Sale price", v: Number(l.price_per_year) },
    { label: "Agent fee", v: Number(l.agent_fee) },
    { label: "Legal fee", v: Number(l.legal_fee) },
    { label: "Agreement and other fee", v: Number(l.agreement_fee) },
  ].filter((r, i) => i === 0 || r.v > 0);
  const total = fees.reduce((a, r) => a + r.v, 0);
  const days = Math.floor((Date.now() - new Date(l.created_at).getTime()) / 86_400_000);
  const digits = (agent?.phone ?? "").replace(/\D/g, "");
  const wa = digits.startsWith("0") ? "234" + digits.slice(1) : digits;
  const outline = "flex h-[56px] items-center justify-center rounded-[3px] border border-[#13372d] text-[12px] font-medium uppercase tracking-[0.18em] text-[#13372d]";

  const stats = [
    [l.bedrooms, "Bedrooms"],
    [l.bathrooms, "Bathrooms"],
    [l.property_type, "Property type"],
    [l.type === "rent" ? "Yearly" : "Sale", l.type === "rent" ? "Rent term" : "Listing"],
  ].filter(([v]) => v != null && v !== "");

  return (
    <Light>
      <div className="wrap pb-28">
        <p className="text-[13px] text-[#6b7a70]">
          <Link href="/browse" className="hover:text-[#13372d]">Browse Homes</Link> / {l.area} / <span className="text-[#13372d]">{l.title}</span>
        </p>

        <div className={`mt-5 grid gap-4 ${side.length ? "lg:grid-cols-[2fr_1fr]" : ""}`}>
          <div className="relative h-[320px] overflow-hidden bg-[#dcddca] lg:h-[540px]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={main} alt={l.title} className="h-full w-full object-cover" />
            {agent?.is_verified && (
              <span className="absolute bottom-4 left-4 bg-[#faf7ef] px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.18em] text-[#3d6b50]">Verified agent</span>
            )}
          </div>
          {side.length > 0 && (
            <div className="hidden grid-rows-2 gap-4 lg:grid">
              {side.map(({ p, i }) => (
                <button key={p.image_url} onClick={() => setActive(i)} className="relative h-full overflow-hidden bg-[#dcddca]">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={p.image_url} alt="" className="h-full w-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>
        {photos.length > 1 && (
          <div className="mt-4 flex gap-3 overflow-x-auto">
            {photos.map((p, i) => (
              <button key={p.image_url} onClick={() => setActive(i)} className={`h-16 w-24 shrink-0 overflow-hidden ${active === i ? "outline outline-2 outline-[#13372d]" : "opacity-70"}`}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={p.image_url} alt="" className="h-full w-full object-cover" />
              </button>
            ))}
          </div>
        )}

        {l.video_url && (
          <div className="mt-10">
            <p className="label mb-3">Video tour</p>
            <video src={l.video_url} controls playsInline preload="metadata" className="max-h-[520px] w-full bg-black" />
          </div>
        )}

        <div className="mt-14 grid gap-14 lg:grid-cols-[1fr_440px]">
          <section>
            <p className="eyebrow mb-5">For {l.type} · Listed {days === 0 ? "today" : `${days} day${days === 1 ? "" : "s"} ago`}</p>
            <h1 className="serif text-5xl leading-none text-[#13372d] md:text-7xl">{l.title}</h1>
            <p className="mt-5 text-[17px] text-[#6b7a70]">{[l.address_note, l.area, l.state].filter(Boolean).join(", ")}</p>

            {stats.length > 0 && (
              <div className="mt-10 grid grid-cols-2 border-y border-[#e0d8c6] md:grid-cols-4">
                {stats.map(([v, t], i) => (
                  <div key={t as string} className={`py-6 ${i > 0 ? "md:border-l md:border-[#e0d8c6] md:pl-6" : ""}`}>
                    <p className="serif text-[34px] capitalize text-[#13372d]">{v}</p>
                    <p className="label mt-2">{t}</p>
                  </div>
                ))}
              </div>
            )}

            {l.description && (
              <>
                <h2 className="serif mt-14 text-[34px] text-[#13372d]">About this home</h2>
                <p className="mt-5 whitespace-pre-line text-[17px] leading-8 text-[#4a5a50]">{l.description}</p>
              </>
            )}
          </section>

          <aside className="space-y-6">
            <div className="border border-[#e4dccb] bg-[#faf7ef] p-9">
              <p className="serif text-[50px] leading-none text-[#13372d]">
                {naira(l.price_per_year)}
                <span className="ml-2 font-[family-name:var(--font-inter)] text-[14px] text-[#6b7a70]">{l.type === "rent" ? "/ year" : ""}</span>
              </p>
              <p className="label mb-3 mt-9">Total move-in cost</p>
              {fees.map((r) => (
                <div key={r.label} className="flex justify-between border-b border-[#e0d8c6] py-3 text-[15px] text-[#1a2b24]">
                  <span>{r.label}</span><span className="font-medium">{naira(r.v)}</span>
                </div>
              ))}
              <div className="mt-7 flex items-baseline justify-between">
                <span className="label">You pay upfront</span>
                <span className="serif text-[36px] text-[#13372d]">{naira(total)}</span>
              </div>
              <p className="mt-5 text-[13px] leading-6 text-[#6b7a70]">
                Fees are set by the agent. Confirm all amounts before paying. Never pay any money before you have seen the home in person and met the agent. Abode NG will never ask you to pay through chat.
              </p>
            </div>

            <div className="border border-[#e4dccb] bg-[#faf7ef] p-9">
              <div className="flex items-center gap-4">
                <Avatar src={agent?.avatar_url} name={agent?.full_name} tone="light" className="h-14 w-14 text-lg" />
                <div>
                  <Link href={`/agent/${agent?.id}`} className="serif text-[26px] leading-tight text-[#13372d] hover:underline">{agent?.full_name ?? "Agent"}</Link>
                  <p className="mt-1 text-[12px] uppercase tracking-[0.14em] text-[#6b7a70]">
                    {agent?.is_verified && <span className="mr-3 font-semibold text-[#3d6b50]">Verified</span>}
                    {agent?.company_name || `${agentCount} active listing${agentCount === 1 ? "" : "s"}`}
                  </p>
                </div>
              </div>

              <div className="mt-7 space-y-3">
                {userId !== l.agent_id && (
                  <button onClick={startChat} className="btn-dark flex h-[64px] w-full items-center justify-center rounded-[3px] !text-[13px] !font-bold">Send a message</button>
                )}
                {digits && (
                  <a href={`tel:${digits}`} className={outline}>Call agent</a>
                )}
                {digits && (
                  <a href={`https://wa.me/${wa}?text=${encodeURIComponent(`Hi, I saw "${l.title}" on Abode NG. Is it still available?`)}`} target="_blank" rel="noreferrer" className={outline}>WhatsApp</a>
                )}
                {!digits && <p className="text-[14px] text-[#6b7a70]">This agent has not added a phone number.</p>}
              </div>

              <div className="mt-6 flex items-center justify-center gap-8 text-[11px] font-medium uppercase tracking-[0.16em] text-[#6b7a70]">
                <button onClick={toggleFav} className="flex items-center gap-2 border-b border-[#6b7a70] pb-0.5">
                  <Heart size={12} className={fav ? "fill-[#13372d] text-[#13372d]" : ""} /> {fav ? "Saved" : "Save"}
                </button>
                <button onClick={share} className="border-b border-[#6b7a70] pb-0.5">Share</button>
                <button onClick={() => setReporting(true)} className="border-b border-[#a4472f] pb-0.5 text-[#a4472f]">Report listing</button>
              </div>
              {msg && <p className="mt-5 text-center text-[14px] text-[#3d6b50]">{msg}</p>}
            </div>

            {reporting && (
              <div className="border border-[#e4dccb] bg-[#faf7ef] p-7">
                <p className="serif mb-4 text-[22px] text-[#13372d]">What is wrong with this listing?</p>
                <select value={reason} onChange={(e) => setReason(e.target.value)} className="field h-14 w-full rounded-[3px] px-4">
                  {REASONS.map((r) => <option key={r}>{r}</option>)}
                </select>
                <div className="mt-4 grid grid-cols-2 gap-3">
                  <button onClick={sendReport} className="btn-dark h-[52px] rounded-[3px]">Send report</button>
                  <button onClick={() => setReporting(false)} className={outline}>Cancel</button>
                </div>
              </div>
            )}
          </aside>
        </div>

        {similar.length > 0 && (
          <section className="mt-28">
            <div className="mb-12 flex items-end justify-between gap-6">
              <h2 className="serif text-5xl text-[#13372d]">Similar homes</h2>
              <Link href="/browse" className="label border-b border-[#13372d] pb-1 !text-[#13372d]">View all</Link>
            </div>
            <div className="grid gap-x-8 gap-y-14 md:grid-cols-3">
              {similar.map((s) => <HomeCard key={s.id} l={s} />)}
            </div>
          </section>
        )}
      </div>
    </Light>
  );
}

export default function Page() {
  return (
    <Suspense fallback={null}>
      <ListingPage />
    </Suspense>
  );
}
