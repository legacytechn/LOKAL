"use client";

import { useCallback, useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import AdminShell from "@/components/AdminShell";

const ago = (d: string) => {
  const h = Math.floor((Date.now() - new Date(d).getTime()) / 3_600_000);
  if (h < 1) return "Just now";
  if (h < 24) return `${h} hr${h === 1 ? "" : "s"} ago`;
  const days = Math.floor(h / 24);
  return days === 1 ? "Yesterday" : `${days} days ago`;
};

function Queue() {
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [sel, setSel] = useState<string | null>(null);
  const [reason, setReason] = useState("");
  const [err, setErr] = useState("");

  const load = useCallback(async () => {
    const supabase = createClient();
    const { data, error } = await supabase
      .from("verification_requests")
      .select("id,agent_id,id_type,id_path,selfie_path,created_at,agent:profiles!verification_requests_agent_id_fkey(full_name,phone,company_name)")
      .eq("status", "pending")
      .order("created_at", { ascending: true });
    setErr(error?.message ?? "");
    const withUrls = await Promise.all((data ?? []).map(async (x: any) => {
      const [a, b] = await Promise.all([
        supabase.storage.from("verification-docs").createSignedUrl(x.id_path, 600),
        supabase.storage.from("verification-docs").createSignedUrl(x.selfie_path, 600),
      ]);
      return { ...x, idUrl: a.data?.signedUrl, selfieUrl: b.data?.signedUrl };
    }));
    setItems(withUrls);
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);
  useEffect(() => {
    if (!sel && items[0] && window.innerWidth >= 1024) setSel(items[0].id);
  }, [items, sel]);

  const cur = items.find((x) => x.id === sel) ?? null;

  async function decide(r: any, status: "approved" | "rejected") {
    setErr("");
    if (status === "rejected" && !reason.trim()) return setErr("Add a reason first. The agent will see it.");
    const supabase = createClient();
    if (status === "approved") {
      const { error } = await supabase.from("profiles").update({ is_verified: true }).eq("id", r.agent_id);
      if (error) return setErr(error.message);
    }
    await supabase.storage.from("verification-docs").remove([r.id_path, r.selfie_path].filter(Boolean));
    const { error } = await supabase.from("verification_requests").update({ status, reject_reason: status === "rejected" ? reason.trim() : null, reviewed_at: new Date().toISOString(), id_path: null, selfie_path: null }).eq("id", r.id);
    if (error) return setErr(error.message);
    setReason("");
    setSel(null);
    load();
  }

  return (
    <>
      <p className="eyebrow mb-5">Admin</p>
      <h1 className="serif text-5xl leading-none text-[#13372d] md:text-7xl">Agent <span className="acc">verification</span></h1>
      <p className="mb-12 mt-6 text-[17px] text-[#6b7a70]">{loading ? "Loading..." : `${items.length} agent${items.length === 1 ? "" : "s"} waiting. Oldest first.`}</p>

      {err && <p className="mb-6 border border-[#a4472f]/40 bg-[#a4472f]/5 p-4 text-sm text-[#a4472f]">{err}</p>}
      {!loading && items.length === 0 && <p className="py-10 text-[#6b7a70]">No pending verifications.</p>}

      {items.length > 0 && (
        <div className="grid gap-10 lg:grid-cols-[440px_1fr] lg:gap-16">
          <div className={`border-t border-[#13372d] ${cur ? "hidden lg:block" : ""}`}>
            {items.map((r) => (
              <button key={r.id} onClick={() => { setSel(r.id); setReason(""); }} className={`block w-full border-b border-[#e0d8c6] px-4 py-6 text-left ${r.id === sel ? "border-l-[3px] border-l-[#13372d] bg-[#faf7ef]" : "hover:bg-[#faf7ef]/60"}`}>
                <div className="flex items-baseline justify-between gap-4">
                  <span className="serif text-[26px] text-[#13372d]">{r.agent?.full_name}</span>
                  <span className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#8a6d1a]">Pending</span>
                </div>
                <p className="mt-1 text-[15px] text-[#6b7a70]">{r.agent?.company_name || r.agent?.phone}</p>
                <p className="mt-1 text-[11px] font-medium uppercase tracking-[0.12em] text-[#4a5a50]">{r.id_type} · {ago(r.created_at)}</p>
              </button>
            ))}
          </div>

          <div className={cur ? "" : "hidden lg:block"}>
            {cur && (
              <>
                <button onClick={() => setSel(null)} className="label mb-6 border-b border-[#6b7a70] pb-0.5 lg:hidden">Back to list</button>
                <h2 className="serif text-4xl text-[#13372d]">{cur.agent?.full_name}</h2>
                <p className="mt-2 text-[16px] text-[#6b7a70]">{cur.agent?.company_name ? `${cur.agent.company_name} · ` : ""}Submitted {ago(cur.created_at).toLowerCase()}</p>

                <div className="mt-8 grid gap-5 md:grid-cols-2">
                  {[["ID document", cur.idUrl], ["Selfie holding ID", cur.selfieUrl]].map(([t, u]) => (
                    <div key={t as string}>
                      <p className="label mb-2">{t}</p>
                      {u ? (
                        <a href={u as string} target="_blank" rel="noreferrer">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img src={u as string} alt={t as string} className="max-h-96 w-full bg-[#e8e1d0] object-contain" />
                        </a>
                      ) : <p className="text-sm text-[#a4472f]">Could not load image.</p>}
                    </div>
                  ))}
                </div>

                <div className="mt-8 border-t border-[#e0d8c6]">
                  {[["ID type", cur.id_type], ["Phone", cur.agent?.phone ?? "Not provided"], ["Selfie matches ID", "To check"]].map(([k, v]) => (
                    <div key={k} className="flex justify-between border-b border-[#e0d8c6] py-4 text-[16px]">
                      <span className="text-[#6b7a70]">{k}</span><span className="text-[#13372d]">{v}</span>
                    </div>
                  ))}
                </div>

                <label className="label mb-2 mt-8 block">Reason (required if rejecting)</label>
                <textarea value={reason} onChange={(e) => setReason(e.target.value)} rows={4} placeholder="Add a note for the agent" className="field w-full rounded-[3px] px-5 py-4 placeholder:text-[#8a958d]" />

                <div className="mt-6 grid grid-cols-2 gap-3 md:max-w-md">
                  <button onClick={() => decide(cur, "approved")} className="btn-dark h-[60px] rounded-[3px]">Approve</button>
                  <button onClick={() => decide(cur, "rejected")} className="h-[60px] rounded-[3px] border border-[#a4472f] text-[12px] font-medium uppercase tracking-[0.18em] text-[#a4472f]">Reject</button>
                </div>
                <p className="mt-4 text-[12px] text-[#6b7a70]">Both images are deleted as soon as you decide.</p>
              </>
            )}
          </div>
        </div>
      )}
    </>
  );
}

export default function Page() {
  return <AdminShell><Queue /></AdminShell>;
}
