"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import Light from "@/components/light/Page";
import HomeCard from "@/components/light/HomeCard";
import Avatar from "@/components/Avatar";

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

  if (state === "loading") return <Light><div className="wrap py-20 text-[#6b7a70]">Loading...</div></Light>;
  if (state === "missing")
    return (
      <Light>
        <div className="wrap py-20 text-[#4a5a50]">
          This agent profile was not found. <Link href="/browse" className="border-b border-[#13372d] text-[#13372d]">Browse homes</Link>
        </div>
      </Light>
    );

  const digits = (agent.phone ?? "").replace(/\D/g, "");
  const wa = digits.startsWith("0") ? "234" + digits.slice(1) : digits;
  const areas = Array.from(new Set(items.map((l) => l.area)));
  const since = new Date(agent.created_at).getFullYear();
  const shown = filter === "all" ? items : items.filter((l) => l.type === filter);
  const first = (agent.full_name ?? "Agent").split(" ")[0];

  const tab = (f: "all" | "rent" | "sale", text: string) => (
    <button
      key={f}
      onClick={() => setFilter(f)}
      className={`-mb-px pb-4 text-[12px] font-medium uppercase tracking-[0.18em] ${filter === f ? "border-b-2 border-[#13372d] text-[#13372d]" : "text-[#6b7a70] hover:text-[#13372d]"}`}
    >
      {text}
    </button>
  );

  return (
    <Light>
      <div className="wrap pb-28">
        <div className="flex flex-wrap items-center justify-between gap-8">
          <div className="flex items-center gap-8">
            <Avatar src={agent.avatar_url} name={agent.full_name} tone="light" className="h-[130px] w-[130px] text-5xl sm:h-[156px] sm:w-[156px]" />
            <div>
              <p className="eyebrow mb-3">Agent since {since}</p>
              <h1 className="serif flex flex-wrap items-center gap-4 text-5xl leading-none text-[#13372d] md:text-7xl">
                {agent.full_name}
                {agent.is_verified && (
                  <span className="border border-[#3d6b50] px-3 py-1.5 font-[family-name:var(--font-inter)] text-[10px] font-semibold uppercase tracking-[0.18em] text-[#3d6b50]">Verified</span>
                )}
              </h1>
              {agent.company_name && <p className="mt-4 text-[17px] text-[#6b7a70]">{agent.company_name}</p>}
            </div>
          </div>
          {digits && (
            <div className="flex gap-3">
              <a href={`tel:${digits}`} className="btn-dark flex h-[54px] items-center rounded-[3px] px-10">Call</a>
              <a href={`https://wa.me/${wa}`} target="_blank" rel="noreferrer" className="flex h-[54px] items-center rounded-[3px] border border-[#13372d] px-8 text-[12px] font-medium uppercase tracking-[0.18em] text-[#13372d]">WhatsApp</a>
            </div>
          )}
        </div>

        <div className="mt-14 grid grid-cols-3 border-t border-[#13372d]">
          {[
            [items.length, "Active listings"],
            [areas.length, "Areas covered"],
            [since, "Member since"],
          ].map(([v, t], i) => (
            <div key={t as string} className={`border-b border-[#e0d8c6] py-8 ${i > 0 ? "border-l pl-4 sm:pl-8" : ""}`}>
              <p className="serif text-5xl text-[#13372d]">{v}</p>
              <p className="label mt-3">{t}</p>
            </div>
          ))}
        </div>

        <div className="mt-14 grid gap-16 lg:grid-cols-[1fr_400px]">
          <section>
            <div className="flex gap-9 border-b border-[#e0d8c6]">
              {tab("all", `Active listings (${items.length})`)}
              {tab("rent", "For rent")}
              {tab("sale", "For sale")}
            </div>

            {shown.length === 0 && <p className="py-14 text-[#6b7a70]">No active listings right now.</p>}

            <div className="mt-10 grid gap-x-8 gap-y-14 sm:grid-cols-2">
              {shown.map((l) => (
                <HomeCard key={l.id} l={{ ...l, profiles: { is_verified: agent.is_verified } }} />
              ))}
            </div>
          </section>

          <aside className="space-y-12">
            <div>
              <h3 className="serif mb-5 text-[32px] text-[#13372d]">Verification</h3>
              <div className="border-t border-[#e0d8c6]">
                {[
                  { ok: agent.is_verified, t: "Government ID", s: agent.is_verified ? "Verified by Abode NG" : "Not verified yet" },
                  { ok: !!digits, t: "Phone number", s: digits ? "Listed on profile" : "Not provided" },
                ].map((r) => (
                  <div key={r.t} className="flex items-center gap-4 border-b border-[#e0d8c6] py-4">
                    <span className={`h-5 w-5 shrink-0 rounded-full ${r.ok ? "bg-[#13372d]" : "border border-[#a9b3ab]"}`} />
                    <div>
                      <p className="text-[15px] text-[#1a2b24]">{r.t}</p>
                      <p className="text-[13px] text-[#6b7a70]">{r.s}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {agent.bio && (
              <div>
                <h3 className="serif mb-4 text-[32px] text-[#13372d]">About {first}</h3>
                <p className="whitespace-pre-line text-[15px] leading-7 text-[#4a5a50]">{agent.bio}</p>
              </div>
            )}

            {areas.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {areas.map((a) => <span key={a} className="border border-[#e4dccb] bg-[#faf7ef] px-4 py-2 text-[14px] text-[#1a2b24]">{a}</span>)}
              </div>
            )}

            <div>
              <h3 className="serif mb-5 text-[32px] text-[#13372d]">Stay safe</h3>
              <div className="border-t border-[#e0d8c6]">
                {[
                  "Inspect the home in person before paying anything.",
                  "Pay only to a named business account you can confirm.",
                  "Report a listing or agent that feels wrong.",
                ].map((t) => (
                  <p key={t} className="flex gap-4 border-b border-[#e0d8c6] py-4 text-[15px] leading-6 text-[#4a5a50]">
                    <span className="mt-2.5 h-1.5 w-1.5 shrink-0 bg-[#3d6b50]" />{t}
                  </p>
                ))}
              </div>
            </div>
          </aside>
        </div>
      </div>
    </Light>
  );
}

export default function Page() {
  return (
    <Suspense fallback={null}>
      <AgentPage />
    </Suspense>
  );
}
