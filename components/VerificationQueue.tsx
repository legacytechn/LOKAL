"use client";

import { useCallback, useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";

const when = (d: string) => new Date(d).toLocaleDateString("en-NG", { day: "numeric", month: "short", year: "numeric" });

export default function VerificationQueue({ onDone }: { onDone?: () => void }) {
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState("");

  const load = useCallback(async () => {
    const supabase = createClient();
    const { data, error } = await supabase
      .from("verification_requests")
      .select("id,agent_id,id_type,id_path,selfie_path,created_at,agent:profiles!verification_requests_agent_id_fkey(full_name,phone)")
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

  async function decide(r: any, status: "approved" | "rejected", reason?: string) {
    const supabase = createClient();
    if (status === "approved") {
      const { error } = await supabase.from("profiles").update({ is_verified: true }).eq("id", r.agent_id);
      if (error) return setErr(error.message);
    }
    await supabase.storage.from("verification-docs").remove([r.id_path, r.selfie_path].filter(Boolean));
    const { error } = await supabase.from("verification_requests").update({ status, reject_reason: reason ?? null, reviewed_at: new Date().toISOString(), id_path: null, selfie_path: null }).eq("id", r.id);
    if (error) return setErr(error.message);
    setItems((cur) => cur.filter((x) => x.id !== r.id));
    onDone?.();
  }

  if (loading) return <p className="text-[#6b7a70]">Loading...</p>;

  return (
    <>
      {err && <p className="border border-[#a4472f]/40 bg-[#a4472f]/5 p-4 text-sm text-[#a4472f]">{err}</p>}
      {items.length === 0 && <p className="py-10 text-[#6b7a70]">No pending verifications.</p>}
      {items.map((r) => (
        <div key={r.id} className="border border-[#e4dccb] bg-[#faf7ef] p-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="serif text-[24px] text-[#13372d]">{r.agent?.full_name} <span className="font-[family-name:var(--font-inter)] text-[14px] text-[#6b7a70]">· {r.id_type} · {when(r.created_at)}</span></p>
              <p className="text-[14px] text-[#6b7a70]">{r.agent?.phone}</p>
            </div>
            <div className="flex gap-2 text-[11px] font-medium uppercase tracking-[0.16em]">
              <button onClick={() => decide(r, "approved")} className="btn-dark h-11 rounded-[2px] px-6">Approve</button>
              <button onClick={() => { const reason = window.prompt("Reason for rejecting (the agent will see this):"); if (reason) decide(r, "rejected", reason); }} className="h-11 rounded-[2px] border border-[#a4472f] px-6 text-[#a4472f]">Reject</button>
            </div>
          </div>
          <div className="mt-5 grid gap-5 md:grid-cols-2">
            {[["ID document", r.idUrl], ["Selfie holding ID", r.selfieUrl]].map(([t, u]) => (
              <div key={t as string}>
                <p className="label mb-2">{t}</p>
                {u ? (
                  <a href={u as string} target="_blank" rel="noreferrer">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={u as string} alt={t as string} className="max-h-96 w-full bg-[#e8e1d0] object-contain" />
                  </a>
                ) : (
                  <p className="text-sm text-[#a4472f]">Could not load image.</p>
                )}
              </div>
            ))}
          </div>
          <p className="mt-4 text-[12px] text-[#6b7a70]">Both images are deleted as soon as you decide.</p>
        </div>
      ))}
    </>
  );
}
