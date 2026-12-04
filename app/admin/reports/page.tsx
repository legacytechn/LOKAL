"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import AdminShell from "@/components/AdminShell";

const naira = (n: number) => `₦${Number(n).toLocaleString("en-NG")}`;
const when = (d: string) => new Date(d).toLocaleDateString("en-NG", { day: "numeric", month: "short", year: "numeric" });
const age = (d: string) => {
  const n = Math.floor((Date.now() - new Date(d).getTime()) / 86_400_000);
  return `${n} day${n === 1 ? "" : "s"}`;
};

function Reports() {
  const [rows, setRows] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [sel, setSel] = useState<string | null>(null);
  const [err, setErr] = useState("");

  const load = useCallback(async () => {
    const { data, error } = await createClient()
      .from("reports")
      .select("id,reason,created_at,listing_id,listings(id,title,area,agent_id,price_per_year,created_at,listing_photos(image_url,position),profiles!listings_agent_id_fkey(full_name,is_verified,company_name)),reporter:profiles!reports_reporter_id_fkey(full_name)")
      .order("created_at", { ascending: false });
    setErr(error?.message ?? "");
    setRows(data ?? []);
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);

  const groups = useMemo(() => {
    const m = new Map<string, any>();
    rows.filter((r) => r.listings).forEach((r) => {
      const g = m.get(r.listing_id) ?? { id: r.listing_id, listing: r.listings, reports: [] };
      g.reports.push(r);
      m.set(r.listing_id, g);
    });
    return Array.from(m.values()).sort((a, b) => b.reports.length - a.reports.length);
  }, [rows]);

  useEffect(() => {
    if (!sel && groups[0] && window.innerWidth >= 1024) setSel(groups[0].id);
  }, [groups, sel]);

  const cur = groups.find((g) => g.id === sel) ?? null;

  async function run(p: PromiseLike<{ error: any }>) {
    const { error } = await p;
    if (error) setErr(error.message);
    else { setSel(null); load(); }
  }

  const supabase = createClient();
  const removeListing = (g: any) => window.confirm("Delete this listing for good?") && run(supabase.from("listings").delete().eq("id", g.listing.id));
  const suspend = (g: any) => window.confirm("Suspend this agent? All their listings will be hidden from the public.") && run(supabase.from("profiles").update({ is_suspended: true }).eq("id", g.listing.agent_id));
  const dismiss = (g: any) => run(supabase.from("reports").delete().eq("listing_id", g.id));

  const tag = (n: number) => (
    <span className={`text-[11px] font-semibold uppercase tracking-[0.16em] ${n > 1 ? "text-[#a4472f]" : "text-[#8a6d1a]"}`}>{n} report{n === 1 ? "" : "s"}</span>
  );

  return (
    <>
      <p className="eyebrow mb-5">Admin</p>
      <h1 className="serif text-5xl leading-none text-[#13372d] md:text-7xl">Reported <span className="acc">listings</span></h1>
      <p className="mb-12 mt-6 text-[17px] text-[#6b7a70]">{loading ? "Loading..." : `${groups.length} with open reports. Most reported first.`}</p>

      {err && <p className="mb-6 border border-[#a4472f]/40 bg-[#a4472f]/5 p-4 text-sm text-[#a4472f]">{err}</p>}
      {!loading && groups.length === 0 && <p className="py-10 text-[#6b7a70]">No reports. All clear.</p>}

      {groups.length > 0 && (
        <div className="grid gap-10 lg:grid-cols-[440px_1fr] lg:gap-16">
          <div className={`border-t border-[#13372d] ${cur ? "hidden lg:block" : ""}`}>
            {groups.map((g) => (
              <button key={g.id} onClick={() => setSel(g.id)} className={`block w-full border-b border-[#e0d8c6] px-4 py-6 text-left ${g.id === sel ? "border-l-[3px] border-l-[#13372d] bg-[#faf7ef]" : "hover:bg-[#faf7ef]/60"}`}>
                <div className="flex items-baseline justify-between gap-4">
                  <span className="serif text-[26px] leading-tight text-[#13372d]">{g.listing.title}</span>
                  {tag(g.reports.length)}
                </div>
                <p className="mt-1 text-[15px] text-[#6b7a70]">{g.reports[0].reason}</p>
                <p className="mt-1 text-[11px] font-medium uppercase tracking-[0.12em] text-[#4a5a50]">{g.listing.profiles?.full_name ?? "Unknown agent"} · {g.reports.length} report{g.reports.length === 1 ? "" : "s"}</p>
              </button>
            ))}
          </div>

          <div className={cur ? "" : "hidden lg:block"}>
            {cur && (() => {
              const l = cur.listing;
              const photo = [...(l.listing_photos ?? [])].sort((a: any, b: any) => a.position - b.position)[0];
              const others = rows.filter((r) => r.listings && r.listings.agent_id === l.agent_id && r.listing_id !== l.id).length;
              return (
                <>
                  <button onClick={() => setSel(null)} className="label mb-6 border-b border-[#6b7a70] pb-0.5 lg:hidden">Back to list</button>
                  <Link href={`/listing/${l.id}`} className="serif text-4xl text-[#13372d] hover:underline">{l.title}</Link>
                  <p className="mt-2 text-[16px] text-[#6b7a70]">{l.area} · {naira(l.price_per_year)} / year</p>

                  <div className="mt-8 aspect-[2/1] max-w-2xl overflow-hidden bg-[#dcddca]">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={photo ? photo.image_url : "/house-illustration.svg"} alt={l.title} className="h-full w-full object-cover" />
                  </div>

                  <div className="mt-8 max-w-2xl border-t border-[#e0d8c6]">
                    {[
                      ["Agent", `${l.profiles?.full_name ?? "Unknown"} · ${l.profiles?.is_verified ? "verified" : "not verified"}`],
                      ["Listing age", age(l.created_at)],
                      ["Agent's other reports", String(others)],
                    ].map(([k, v]) => (
                      <div key={k} className="flex justify-between gap-6 border-b border-[#e0d8c6] py-4 text-[16px]">
                        <span className="text-[#6b7a70]">{k}</span><span className="text-right text-[#13372d]">{v}</span>
                      </div>
                    ))}
                  </div>

                  <div className="mt-8 max-w-2xl space-y-5">
                    {cur.reports.map((r: any) => (
                      <div key={r.id}>
                        <p className="label !text-[#13372d]">{r.reason} · {when(r.created_at)}</p>
                        <p className="mt-1 text-[14px] text-[#6b7a70]">Reported by {r.reporter?.full_name ?? "a user"}</p>
                      </div>
                    ))}
                  </div>

                  <div className="mt-10 grid max-w-md gap-3">
                    <button onClick={() => removeListing(cur)} className="btn-dark h-[60px] rounded-[3px]">Remove listing</button>
                    <button onClick={() => suspend(cur)} className="h-[60px] rounded-[3px] border border-[#a4472f] text-[12px] font-medium uppercase tracking-[0.18em] text-[#a4472f]">Suspend agent</button>
                    <button onClick={() => dismiss(cur)} className="h-[60px] rounded-[3px] border border-[#13372d] text-[12px] font-medium uppercase tracking-[0.18em] text-[#13372d]">Dismiss reports</button>
                  </div>
                </>
              );
            })()}
          </div>
        </div>
      )}
    </>
  );
}

export default function Page() {
  return <AdminShell><Reports /></AdminShell>;
}
