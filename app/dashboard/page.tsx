"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Plus, RefreshCw, ArrowRight } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import Light from "@/components/light/Page";

type Filter = "all" | "available" | "taken" | "expired";
const DAY = 86_400_000;

const naira = (n: number) => `₦${Number(n).toLocaleString("en-NG")}`;
const daysLeft = (l: any) => 30 - Math.floor((Date.now() - new Date(l.last_confirmed_at).getTime()) / DAY);
const effStatus = (l: any): "available" | "taken" | "expired" =>
  l.status === "available" && daysLeft(l) <= 0 ? "expired" : l.status;

const badge = {
  available: "border-[#3d6b50] text-[#3d6b50]",
  taken: "border-[#13372d] text-[#13372d]",
  expired: "border-[#a4472f] text-[#a4472f]",
};

export default function Dashboard() {
  const [state, setState] = useState<"checking" | "ok" | "loggedout" | "notagent">("checking");
  const [items, setItems] = useState<any[]>([]);
  const [verified, setVerified] = useState(true);
  const [filter, setFilter] = useState<Filter>("all");
  const [err, setErr] = useState("");

  const load = useCallback(async () => {
    const supabase = createClient();
    const { data: auth } = await supabase.auth.getUser();
    if (!auth.user) return setState("loggedout");
    const { data: prof } = await supabase.from("profiles").select("role,is_verified").eq("id", auth.user.id).single();
    if (prof?.role !== "agent") return setState("notagent");
    setVerified(!!prof.is_verified);
    const { data, error } = await supabase
      .from("listings")
      .select("id,title,area,address_note,type,price_per_year,status,last_confirmed_at,listing_photos(image_url,position)")
      .eq("agent_id", auth.user.id)
      .order("created_at", { ascending: false });
    setErr(error?.message ?? "");
    setItems(data ?? []);
    setState("ok");
  }, []);

  useEffect(() => { load(); }, [load]);

  async function update(id: string, patch: object) {
    const prev = items;
    setItems((cur) => cur.map((l) => (l.id === id ? { ...l, ...patch } : l)));
    const { error } = await createClient().from("listings").update(patch).eq("id", id);
    if (error) { setItems(prev); setErr(error.message); }
  }

  async function remove(id: string) {
    if (!window.confirm("Delete this listing? This cannot be undone.")) return;
    const prev = items;
    setItems((cur) => cur.filter((l) => l.id !== id));
    const { error } = await createClient().from("listings").delete().eq("id", id);
    if (error) { setItems(prev); setErr(error.message); }
  }

  const counts = {
    available: items.filter((l) => effStatus(l) === "available").length,
    taken: items.filter((l) => effStatus(l) === "taken").length,
    expired: items.filter((l) => effStatus(l) === "expired").length,
  };
  const shown = filter === "all" ? items : items.filter((l) => effStatus(l) === filter);

  const tab = (f: Filter, text: string) => (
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
        {state === "checking" && <p className="py-10 text-[#6b7a70]">Loading your dashboard...</p>}
        {(state === "loggedout" || state === "notagent") && (
          <div className="border border-[#e4dccb] bg-[#faf7ef] p-8 text-[#4a5a50]">
            {state === "loggedout" ? "You are not logged in. Log in on the home page, then come back." : "This area is for agents only."}
          </div>
        )}

        {state === "ok" && (
          <>
            {!verified && (
              <div className="mb-14 flex flex-col items-start justify-between gap-5 border border-[#e4dccb] border-l-[3px] border-l-[#3d6b50] bg-[#faf7ef] px-9 py-7 sm:flex-row sm:items-center">
                <div>
                  <p className="serif text-[26px] text-[#13372d]">Verify your account to earn the verified badge</p>
                  <p className="mt-1 text-[14px] text-[#6b7a70]">Upload a valid government ID and we will review it within 24 hours. Verified agents earn more trust and enquiries.</p>
                </div>
                <Link href="/dashboard/verify" className="btn-dark inline-flex h-[54px] shrink-0 items-center gap-3 rounded-[3px] px-8">
                  Submit your ID <ArrowRight size={14} />
                </Link>
              </div>
            )}

            <div className="flex flex-wrap items-end justify-between gap-6">
              <div>
                <p className="eyebrow mb-5">Agent dashboard</p>
                <h1 className="serif text-6xl leading-none text-[#13372d] md:text-7xl">
                  Your <span className="acc">listings</span>
                </h1>
                <p className="mt-6 text-[16px] text-[#6b7a70]">Listings expire after 30 days unless you confirm they are still available.</p>
              </div>
              <Link href="/dashboard/new" className="btn-dark inline-flex h-[60px] items-center gap-3 rounded-[3px] px-10">
                <Plus size={14} /> Add listing
              </Link>
            </div>

            <div className="mt-14 grid grid-cols-3 border-t border-[#13372d]">
              {[
                [counts.available, "Active listings"],
                [counts.taken, "Taken"],
                [counts.expired, "Expired"],
              ].map(([n, t], i) => (
                <div key={t as string} className={`border-b border-[#e0d8c6] py-8 ${i > 0 ? "border-l pl-4 sm:pl-8" : ""}`}>
                  <p className="serif text-5xl text-[#13372d]">{n}</p>
                  <p className="label mt-3">{t}</p>
                </div>
              ))}
            </div>

            <div className="mt-12 flex flex-wrap gap-x-9 gap-y-2 border-b border-[#e0d8c6]">
              {tab("all", `All (${items.length})`)}
              {tab("available", `Available (${counts.available})`)}
              {tab("taken", `Taken (${counts.taken})`)}
              {tab("expired", `Expired (${counts.expired})`)}
            </div>

            {err && <p className="mt-6 border border-[#a4472f]/40 bg-[#a4472f]/5 p-4 text-sm text-[#a4472f]">{err}</p>}

            <div>
              {shown.length === 0 && <p className="py-14 text-center text-[#6b7a70]">No listings here yet.</p>}
              {shown.map((l) => {
                const st = effStatus(l);
                const photo = [...(l.listing_photos ?? [])].sort((a: any, b: any) => a.position - b.position)[0];
                const left = daysLeft(l);
                return (
                  <div key={l.id} className="grid items-center gap-6 border-b border-[#e0d8c6] py-8 lg:grid-cols-[208px_1fr_220px_280px]">
                    <div className="h-[140px] w-full overflow-hidden bg-[#dcddca] lg:w-[208px]">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={photo ? photo.image_url : "/house-illustration.svg"} alt={l.title} className="h-full w-full object-cover" />
                    </div>

                    <div>
                      <Link href={`/listing/${l.id}`} className="serif text-[28px] leading-tight text-[#13372d] hover:underline">{l.title}</Link>
                      <p className="mt-1 text-[14px] text-[#6b7a70]">{[l.address_note, l.area].filter(Boolean).join(", ")}</p>
                      <p className="mt-3 text-[17px] font-medium text-[#13372d]">
                        {naira(l.price_per_year)}
                        <span className="ml-1 text-[14px] font-normal text-[#6b7a70]">{l.type === "rent" ? "/ year" : ""}</span>
                      </p>
                    </div>

                    <div className="lg:text-right">
                      <span className={`inline-block border px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.18em] ${badge[st]}`}>{st}</span>
                      <p className={`mt-3 text-[14px] ${st === "expired" ? "text-[#a4472f]" : st === "available" && left <= 7 ? "text-[#b0761f]" : "text-[#6b7a70]"}`}>
                        {st === "available" && `Expires in ${left} day${left === 1 ? "" : "s"}`}
                        {st === "expired" && (l.status === "expired" ? "Expired" : `Expired ${-left} day${-left === 1 ? "" : "s"} ago`)}
                        {st === "taken" && "Marked as taken"}
                      </p>
                    </div>

                    <div className="grid grid-cols-2 gap-2 text-[11px] font-medium uppercase tracking-[0.14em]">
                      <Link href={`/dashboard/edit/${l.id}`} className="flex h-11 items-center justify-center rounded-[2px] border border-[#e4dccb] bg-[#faf7ef] text-[#13372d]">Edit</Link>
                      <button disabled={st === "taken"} onClick={() => update(l.id, { status: "taken" })} className="h-11 rounded-[2px] border border-[#e4dccb] bg-[#faf7ef] text-[#13372d] disabled:text-[#a9b3ab]">Mark as taken</button>
                      <button
                        onClick={() => update(l.id, { status: "available", last_confirmed_at: new Date().toISOString() })}
                        className={`col-span-2 flex h-11 items-center justify-center gap-2 rounded-[2px] border ${st === "expired" ? "border-[#13372d] bg-[#13372d] text-[#f3ede0]" : "border-[#3d6b50] text-[#3d6b50]"}`}
                      >
                        <RefreshCw size={12} className="shrink-0" /> Confirm still available
                      </button>
                      <button onClick={() => remove(l.id)} className="col-span-2 h-11 rounded-[2px] border border-[#e4dccb] bg-[#faf7ef] text-[#a4472f]">Delete</button>
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}
      </div>
    </Light>
  );
}
