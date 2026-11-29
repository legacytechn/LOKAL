"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Plus, Pencil, RefreshCw, AlertTriangle, MapPin } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";

type Filter = "all" | "available" | "taken" | "expired";
const DAY = 86_400_000;

const naira = (n: number) => `₦${Number(n).toLocaleString("en-NG")}`;
const daysLeft = (l: any) => 30 - Math.floor((Date.now() - new Date(l.last_confirmed_at).getTime()) / DAY);
const effStatus = (l: any): "available" | "taken" | "expired" =>
  l.status === "available" && daysLeft(l) <= 0 ? "expired" : l.status;

const badge = {
  available: "border-[#19f5c0]/40 bg-[#19f5c0]/10 text-[#19f5c0]",
  taken: "border-indigo-400/40 bg-indigo-400/10 text-indigo-300",
  expired: "border-red-400/40 bg-red-400/10 text-red-300",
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

  const pill = (f: Filter, text: string) => (
    <button key={f} onClick={() => setFilter(f)} className={`rounded-xl border px-4 py-2 text-sm ${filter === f ? "border-[#19f5c0] bg-[#19f5c0] font-semibold text-black" : "border-white/10 text-white/80"}`}>
      {text}
    </button>
  );

  return (
    <div className="min-h-screen bg-[#04100f] text-white" style={{ backgroundImage: "radial-gradient(60% 40% at 0% 0%, rgba(25,245,192,0.14), transparent)" }}>
      <Navbar />
      <main className="mx-auto max-w-7xl px-6">
        {state === "checking" && <p className="text-white/60">Loading your dashboard...</p>}
        {(state === "loggedout" || state === "notagent") && (
          <div className="rounded-2xl border border-white/10 bg-white/5 p-8 text-white/70">
            {state === "loggedout" ? "You are not logged in. Log in on the home page, then come back." : "This area is for agents only."}
          </div>
        )}

        {state === "ok" && (
          <>
            {!verified && (
              <div className="mb-8 flex flex-col items-start justify-between gap-4 rounded-2xl border border-amber-400/40 bg-amber-400/5 p-5 sm:flex-row sm:items-center">
                <div className="flex items-center gap-4">
                  <div className="grid h-12 w-12 shrink-0 place-items-center rounded-xl border border-amber-400/40 bg-amber-400/10 text-amber-300"><AlertTriangle size={22} /></div>
                  <div>
                    <p className="text-lg font-bold">Verify your account to earn the ✓ Verified badge</p>
                    <p className="text-sm text-white/60">Verified agents get more trust and enquiries. Upload a valid government ID and we will review it within 24 hours.</p>
                  </div>
                </div>
                <Link href="/dashboard/verify" className="rounded-xl bg-amber-400 px-5 py-3 font-semibold text-black">Submit your ID →</Link>
              </div>
            )}

            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <h1 className="text-5xl font-extrabold">Your <span className="text-[#19f5c0]">listings</span></h1>
                <p className="mt-2 text-white/60">Manage your homes and keep them fresh. Listings expire after 30 days unless you confirm they are still available.</p>
              </div>
              <Link href="/dashboard/new" className="flex items-center gap-2 rounded-xl bg-[#19f5c0] px-6 py-4 font-semibold text-black"><Plus size={18} /> Add listing</Link>
            </div>

            <div className="mt-8 grid gap-4 md:grid-cols-3">
              {[
                { n: counts.available, t: "Active listings", s: "Visible to house seekers", c: "bg-[#19f5c0]" },
                { n: counts.taken, t: "Taken", s: "Rented or sold", c: "bg-indigo-300" },
                { n: counts.expired, t: "Expired", s: "Confirm to bring them back", c: "bg-red-400" },
              ].map((x) => (
                <div key={x.t} className="flex items-center justify-between rounded-2xl border border-white/10 bg-white/5 p-5">
                  <div className="flex items-center gap-4">
                    <span className="text-5xl font-extrabold text-[#19f5c0]">{x.n}</span>
                    <div><p className="font-bold">{x.t}</p><p className="text-sm text-white/60">{x.s}</p></div>
                  </div>
                  <span className={`h-3 w-3 rounded-full ${x.c}`} />
                </div>
              ))}
            </div>

            <div className="mt-8 flex flex-wrap gap-3">
              {pill("all", `All (${items.length})`)}
              {pill("available", `Available (${counts.available})`)}
              {pill("taken", `Taken (${counts.taken})`)}
              {pill("expired", `Expired (${counts.expired})`)}
            </div>

            {err && <p className="mt-4 rounded-xl border border-red-500/40 bg-red-500/10 p-4 text-sm text-red-300">{err}</p>}

            <div className="mt-6 space-y-4">
              {shown.length === 0 && (
                <div className="rounded-2xl border border-white/10 bg-white/5 p-10 text-center text-white/60">No listings here yet.</div>
              )}
              {shown.map((l) => {
                const st = effStatus(l);
                const photo = [...(l.listing_photos ?? [])].sort((a: any, b: any) => a.position - b.position)[0];
                const left = daysLeft(l);
                return (
                  <div key={l.id} className="flex flex-col gap-4 rounded-2xl border border-white/10 bg-[#0d1a19] p-4 lg:flex-row lg:items-center">
                    <div className="h-28 w-full shrink-0 overflow-hidden rounded-xl bg-gradient-to-br from-[#0f4d44] to-[#0a1f2e] lg:w-48">
                      {photo && (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={photo.image_url} alt={l.title} className="h-full w-full object-cover" />
                      )}
                    </div>

                    <div className="flex-1">
                      <Link href={`/listing/${l.id}`} className="text-xl font-bold hover:text-[#19f5c0]">{l.title}</Link>
                      <p className="mt-1 flex items-center gap-1 text-sm text-white/50"><MapPin size={14} />{[l.address_note, l.area].filter(Boolean).join(", ")}</p>
                      <p className="mt-2 text-2xl font-extrabold">{naira(l.price_per_year)}<span className="ml-1 text-sm font-normal text-white/50">{l.type === "rent" ? "/ year" : ""}</span></p>
                    </div>

                    <div className="text-center lg:w-44">
                      <span className={`inline-block rounded-full border px-3 py-1 text-sm font-semibold capitalize ${badge[st]}`}>{st}</span>
                      <p className={`mt-2 text-sm ${st === "expired" ? "text-red-300" : st === "available" && left <= 7 ? "text-amber-300" : "text-white/50"}`}>
                        {st === "available" && `Expires in ${left} day${left === 1 ? "" : "s"}`}
                        {st === "expired" && (l.status === "expired" ? "Expired" : `Expired ${-left} day${-left === 1 ? "" : "s"} ago`)}
                        {st === "taken" && "Marked as taken"}
                      </p>
                    </div>

                    <div className="grid grid-cols-2 gap-2 text-sm lg:w-[26rem]">
                      <Link href={`/dashboard/edit/${l.id}`} className="flex items-center justify-center gap-1 rounded-lg border border-white/15 py-2"><Pencil size={14} /> Edit</Link>
                      <button disabled={st === "taken"} onClick={() => update(l.id, { status: "taken" })} className="rounded-lg border border-white/15 py-2 disabled:opacity-40">Mark as taken</button>
                      <button onClick={() => update(l.id, { status: "available", last_confirmed_at: new Date().toISOString() })} className={`flex items-center justify-center gap-2 whitespace-nowrap rounded-lg border py-2 ${st === "expired" ? "border-[#19f5c0] bg-[#19f5c0] font-semibold text-black" : "border-[#19f5c0]/50 text-[#19f5c0]"}`}><RefreshCw size={14} className="shrink-0" /> Confirm still available</button>
                      <button onClick={() => remove(l.id)} className="rounded-lg border border-red-400/40 py-2 text-red-300">Delete</button>
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}
      </main>
      <Footer />
    </div>
  );
}
