"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import Shell, { Scene, R } from "@/components/v2/Shell";

type Filter = "all" | "available" | "taken" | "expired";
const DAY = 86_400_000;
const money = (n: number) => `₦${Number(n).toLocaleString("en-NG")}`;
const daysLeft = (l: any) => 30 - Math.floor((Date.now() - new Date(l.last_confirmed_at).getTime()) / DAY);
const effStatus = (l: any): "available" | "taken" | "expired" => (l.status === "available" && daysLeft(l) <= 0 ? "expired" : l.status);
const tone = { available: "text-[#3e6b52]", taken: "text-[#14372e]", expired: "text-[#a4472f]" };
const btn = "flex h-12 items-center justify-center border border-[#ddd6c4] bg-[#faf7ef] text-[11px] font-medium uppercase tracking-[0.16em] text-[#14372e]";

export default function NewDashboard() {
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
      className={`-mb-px shrink-0 whitespace-nowrap pb-4 text-[12px] uppercase tracking-[0.18em] ${filter === f ? "border-b-2 border-[#14372e] font-medium text-[#14372e]" : "text-[#5f6f64]"}`}
    >
      {text}
    </button>
  );

  return (
    <Shell>
      <main className="mx-auto max-w-[1240px] px-6 pb-10">
        {state === "checking" && <p className="py-10 text-[#5f6f64]">Loading your dashboard…</p>}
        {(state === "loggedout" || state === "notagent") && (
          <div className="border border-[#e1dbca] bg-[#faf7ef] p-8 text-[#5f6f64]">
            {state === "loggedout" ? (
              <>You are not logged in. <Link href={R.login} className="border-b border-[#14372e] text-[#14372e]">Log in</Link>, then come back.</>
            ) : (
              "This area is for agents only."
            )}
          </div>
        )}

        {state === "ok" && (
          <>
            {!verified && (
              <div className="mb-10 flex flex-col items-start justify-between gap-5 border border-l-[3px] border-[#e1dbca] border-l-[#3e6b52] bg-[#faf7ef] p-6 sm:flex-row sm:items-center sm:px-9 sm:py-7">
                <div>
                  <p className="font-[family-name:var(--font-serif)] text-[26px]">Verify your account</p>
                  <p className="mt-1 text-[15px] text-[#5f6f64]">Upload a valid government ID to earn the verified badge. We review within 24 hours.</p>
                </div>
                <Link href="/dashboard/verify" className="flex h-14 w-full shrink-0 items-center justify-center bg-[#14372e] px-8 text-[12px] uppercase tracking-[0.2em] text-[#f3ede0] sm:w-auto">
                  Submit your ID →
                </Link>
              </div>
            )}

            <div className="flex flex-wrap items-end justify-between gap-6">
              <div>
                <p className="text-[12px] font-medium uppercase tracking-[0.2em] text-[#3e6b52]">Agent dashboard</p>
                <h1 className="mt-4 font-[family-name:var(--font-serif)] text-[48px] leading-none sm:text-[72px]">
                  Your <em className="text-[#3e6b52]">listings</em>
                </h1>
                <p className="mt-5 max-w-[460px] text-[16px] leading-relaxed text-[#5f6f64]">Listings expire after 30 days unless you confirm they are still available.</p>
              </div>
              <Link href="/dashboard/new" className="flex h-14 w-full items-center justify-center bg-[#14372e] px-10 text-[12px] uppercase tracking-[0.2em] text-[#f3ede0] sm:w-auto">
                + &nbsp;Add listing
              </Link>
            </div>

            <div className="mt-10 grid grid-cols-3 border-t border-[#14372e]">
              {([[counts.available, "Active"], [counts.taken, "Taken"], [counts.expired, "Expired"]] as const).map(([n, t], i) => (
                <div key={t} className={`border-b border-[#ddd6c4] py-6 ${i > 0 ? "border-l pl-4 sm:pl-8" : ""}`}>
                  <p className="font-[family-name:var(--font-serif)] text-[40px] leading-none sm:text-[48px]">{n}</p>
                  <p className="mt-3 text-[10px] uppercase tracking-[0.16em] text-[#5f6f64]">{t}</p>
                </div>
              ))}
            </div>

            <div className="mt-8 flex gap-7 overflow-x-auto border-b border-[#ddd6c4]">
              {tab("all", `All (${items.length})`)}
              {tab("available", `Available (${counts.available})`)}
              {tab("taken", `Taken (${counts.taken})`)}
              {tab("expired", `Expired (${counts.expired})`)}
            </div>

            {err && <p className="mt-6 border border-[#b3261e]/40 bg-[#b3261e]/5 p-4 text-[14px] text-[#b3261e]">{err}</p>}

            <div>
              {shown.length === 0 && <p className="py-14 text-center text-[#5f6f64]">No listings here yet.</p>}
              {shown.map((l, i) => {
                const st = effStatus(l);
                const photo = [...(l.listing_photos ?? [])].sort((a: any, b: any) => a.position - b.position)[0];
                const left = daysLeft(l);
                const expiry =
                  st === "available" ? `Expires in ${left} day${left === 1 ? "" : "s"}`
                  : st === "expired" ? (l.status === "expired" ? "Expired" : `Expired ${-left} day${-left === 1 ? "" : "s"} ago`)
                  : "Marked as taken";
                const expiryTone = st === "expired" ? "text-[#a4472f]" : st === "available" && left <= 7 ? "text-[#b0761f]" : "text-[#5f6f64]";
                return (
                  <div key={l.id} className="grid gap-5 border-b border-[#ddd6c4] py-8 lg:grid-cols-[208px_1fr_220px_280px] lg:items-center lg:gap-6">
                    <div className="relative aspect-[16/9] overflow-hidden lg:aspect-auto lg:h-[140px]">
                      {photo ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={photo.image_url} alt={l.title} className="h-full w-full object-cover" />
                      ) : (
                        <Scene tone={i} />
                      )}
                      <span className={`absolute left-3 top-3 bg-[#faf7ef] px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.16em] lg:hidden ${tone[st]}`}>{st}</span>
                    </div>

                    <div>
                      <Link href={R.listing(l.id)} className="font-[family-name:var(--font-serif)] text-[28px] leading-tight hover:underline">{l.title}</Link>
                      <p className="mt-1 text-[14px] text-[#5f6f64]">{[l.address_note, l.area].filter(Boolean).join(", ")}</p>
                      <div className="mt-3 flex items-baseline justify-between gap-3">
                        <p className="text-[17px] font-medium">
                          {money(l.price_per_year)}
                          <span className="ml-1 text-[14px] font-normal text-[#5f6f64]">{l.type === "rent" ? "/ year" : ""}</span>
                        </p>
                        <span className={`text-[13px] lg:hidden ${expiryTone}`}>{expiry}</span>
                      </div>
                    </div>

                    <div className="hidden lg:block lg:text-right">
                      <span className={`inline-block border border-current px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.18em] ${tone[st]}`}>{st}</span>
                      <p className={`mt-3 text-[14px] ${expiryTone}`}>{expiry}</p>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <Link href={`/dashboard/edit/${l.id}`} className={btn}>Edit</Link>
                      <button disabled={st === "taken"} onClick={() => update(l.id, { status: "taken" })} className={`${btn} disabled:text-[#a9b3ab]`}>Mark as taken</button>
                      <button
                        onClick={() => update(l.id, { status: "available", last_confirmed_at: new Date().toISOString() })}
                        className={`col-span-2 flex h-12 items-center justify-center border text-[11px] font-medium uppercase tracking-[0.16em] ${st === "expired" ? "border-[#14372e] bg-[#14372e] text-[#f3ede0]" : "border-[#3e6b52] text-[#3e6b52]"}`}
                      >
                        ↻ &nbsp;Confirm still available
                      </button>
                      <button onClick={() => remove(l.id)} className={`${btn} col-span-2 text-[#a4472f]`}>Delete</button>
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}
      </main>
    </Shell>
  );
}
