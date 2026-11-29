"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { Phone, MessageCircle, Check, AlertTriangle, Heart } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import Avatar from "@/components/Avatar";

const naira = (n: number) =>
  n >= 1_000_000 ? `₦${+(n / 1_000_000).toFixed(1)}M` : `₦${Number(n).toLocaleString("en-NG")}`;

function AgentPage() {
  const { id } = useParams<{ id: string }>();
  const [state, setState] = useState<"loading" | "ok" | "missing">("loading");
  const [agent, setAgent] = useState<any>(null);
  const [items, setItems] = useState<any[]>([]);
  const [filter, setFilter] = useState<"all" | "rent" | "sale">("all");

  useEffect(() => {
    (async () => {
      const supabase = createClient();
      const { data: a } = await supabase.from("profiles").select("id,full_name,phone,role,is_verified,created_at,avatar_url,bio,company_name").eq("id", id).single();
      if (!a || a.role !== "agent") return setState("missing");
      setAgent(a);
      const { data } = await supabase
        .from("listings")
        .select("id,title,area,address_note,type,bedrooms,bathrooms,price_per_year,agent_fee,legal_fee,agreement_fee,listing_photos(image_url,position)")
        .eq("agent_id", id)
        .eq("status", "available")
        .gte("last_confirmed_at", new Date(Date.now() - 30 * 86400000).toISOString())
        .order("created_at", { ascending: false });
      setItems(data ?? []);
      setState("ok");
    })();
  }, [id]);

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
        This agent profile was not found. <Link href="/browse" className="text-[#19f5c0]">Browse homes</Link>
      </div>
    );

  const digits = (agent.phone ?? "").replace(/\D/g, "");
  const wa = digits.startsWith("0") ? "234" + digits.slice(1) : digits;
  const initials = (agent.full_name ?? "A").split(" ").map((w: string) => w[0]).slice(0, 2).join("").toUpperCase();
  const areas = Array.from(new Set(items.map((l) => l.area)));
  const since = new Date(agent.created_at).getFullYear();
  const shown = filter === "all" ? items : items.filter((l) => l.type === filter);

  const pill = (f: "all" | "rent" | "sale", text: string) => (
    <button key={f} onClick={() => setFilter(f)} className={`rounded-xl border px-5 py-2 text-sm ${filter === f ? "border-[#19f5c0] bg-[#19f5c0] font-semibold text-black" : "border-white/10 text-white/80"}`}>{text}</button>
  );

  return shell(
    <>
      <p className="text-sm text-white/60"><Link href="/browse">Browse Homes</Link> › Agents › <span className="text-white">{agent.full_name}</span></p>

      {/* header card */}
      <div className="mt-4 overflow-hidden rounded-3xl border border-white/10 bg-[#0d1a19]">
        <div className="h-36 bg-gradient-to-r from-[#0f7a64] via-[#0a2e2a] to-[#04100f]" />
        <div className="flex flex-wrap items-end justify-between gap-4 px-6 pb-6">
          <div className="flex items-end gap-5">
            <Avatar src={agent.avatar_url} name={agent.full_name} className="-mt-12 h-28 w-28 border-4 border-[#0d1a19] text-4xl" />
            <div className="pb-1">
              <h1 className="flex flex-wrap items-center gap-3 text-3xl font-extrabold">
                {agent.full_name}
                {agent.is_verified && <span className="flex items-center gap-1 rounded-md bg-[#19f5c0] px-2 py-1 text-xs font-semibold text-black"><Check size={12} /> Verified agent</span>}
              </h1>
              <p className="mt-1 text-white/60">{agent.company_name ? `${agent.company_name} · ` : ""}Abode NG agent since {since}</p>
              {digits && <p className="mt-1 text-white/70">{agent.phone}</p>}
            </div>
          </div>
          {digits && (
            <div className="flex gap-3">
              <a href={`tel:${digits}`} className="flex h-12 items-center gap-2 rounded-xl bg-[#19f5c0] px-5 font-semibold text-black"><Phone size={18} /> Call agent</a>
              <a href={`https://wa.me/${wa}`} target="_blank" rel="noreferrer" className="flex h-12 items-center gap-2 rounded-xl bg-[#25d366] px-5 font-semibold text-black"><MessageCircle size={18} /> WhatsApp</a>
            </div>
          )}
        </div>
        <div className="grid grid-cols-3 border-t border-white/10">
          {[
            [items.length, "Active listings"],
            [areas.length, "Areas covered"],
            [since, "Member since"],
          ].map(([v, t]) => (
            <div key={t as string} className="border-r border-white/10 px-6 py-4 last:border-r-0">
              <p className="text-2xl font-bold">{v}</p>
              <p className="text-sm text-white/60">{t}</p>
            </div>
          ))}
        </div>
      </div>

      <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_380px]">
        <section>
          <h2 className="border-b border-white/10 pb-3 text-lg font-bold text-[#19f5c0]">Active listings ({items.length})</h2>
          <div className="mt-5 flex gap-3">
            {pill("all", "All")}{pill("rent", "For rent")}{pill("sale", "For sale")}
          </div>

          {shown.length === 0 && (
            <div className="mt-6 rounded-2xl border border-white/10 bg-white/5 p-10 text-center text-white/60">No active listings right now.</div>
          )}

          <div className="mt-6 grid gap-5 sm:grid-cols-2">
            {shown.map((l) => {
              const photo = [...(l.listing_photos ?? [])].sort((a: any, b: any) => a.position - b.position)[0];
              return (
                <Link key={l.id} href={`/listing/${l.id}`} className="overflow-hidden rounded-2xl border border-white/10 bg-[#0d1a19] transition hover:border-[#19f5c0]/50">
                  <div className="relative h-44 bg-gradient-to-br from-[#0f4d44] to-[#0a1f2e]">
                    {photo && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={photo.image_url} alt={l.title} className="h-full w-full object-cover" />
                    )}
                    <span className="absolute left-3 top-3 rounded-lg bg-black/70 px-3 py-1 text-xs font-semibold">For {l.type}</span>
                  </div>
                  <div className="p-4">
                    <p className="text-xl font-extrabold">{naira(l.price_per_year)}<span className="ml-1 text-sm font-normal text-white/60">{l.type === "rent" ? "/ year" : ""}</span></p>
                    <p className="mt-1 font-semibold">{l.title}</p>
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

        <aside className="space-y-5">
          <div className="rounded-2xl border border-white/10 bg-white/5 p-6">
            <h3 className="mb-4 text-lg font-bold">Verification</h3>
            {[
              { ok: agent.is_verified, t: "Government ID", s: agent.is_verified ? "Verified by Abode NG" : "Not verified yet" },
              { ok: !!digits, t: "Phone number", s: digits ? "Listed on profile" : "Not provided" },
            ].map((r) => (
              <div key={r.t} className="flex items-center gap-3 border-t border-white/10 py-3 first:border-t-0">
                <span className={`grid h-8 w-8 place-items-center rounded-full ${r.ok ? "bg-[#19f5c0]/15 text-[#19f5c0]" : "bg-white/10 text-white/40"}`}><Check size={16} /></span>
                <div><p className="font-semibold">{r.t}</p><p className="text-sm text-white/50">{r.s}</p></div>
              </div>
            ))}
          </div>

          {agent.bio && (
            <div className="rounded-2xl border border-white/10 bg-white/5 p-6">
              <h3 className="mb-3 text-lg font-bold">About {agent.full_name.split(" ")[0]}</h3>
              <p className="whitespace-pre-line text-sm leading-relaxed text-white/70">{agent.bio}</p>
            </div>
          )}

          {areas.length > 0 && (
            <div className="rounded-2xl border border-white/10 bg-white/5 p-6">
              <h3 className="mb-3 text-lg font-bold">Areas served</h3>
              <div className="flex flex-wrap gap-2">
                {areas.map((a) => <span key={a} className="rounded-lg border border-white/10 bg-white/5 px-4 py-2 text-sm">{a}</span>)}
              </div>
            </div>
          )}

          <div className="rounded-2xl border border-white/10 bg-white/5 p-6">
            <h3 className="mb-3 text-lg font-bold">Stay safe</h3>
            {[
              "Inspect the home in person before paying anything.",
              "Pay only to a named business account, never to a personal one you can't confirm.",
              "Report a listing or agent that feels wrong.",
            ].map((t) => (
              <p key={t} className="flex gap-3 py-2 text-sm text-white/80"><AlertTriangle size={16} className="mt-0.5 shrink-0 text-amber-300" />{t}</p>
            ))}
          </div>
        </aside>
      </div>
    </>
  );
}

export default function Page() {
  return (
    <Suspense fallback={null}>
      <AgentPage />
    </Suspense>
  );
}
