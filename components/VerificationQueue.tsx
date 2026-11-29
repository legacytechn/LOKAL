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

  if (loading) return <p className="text-white/60">Loading...</p>;

  return (
    <>
      {err && <p className="rounded-xl border border-red-500/40 bg-red-500/10 p-4 text-sm text-red-300">{err}</p>}
      {items.length === 0 && <div className="rounded-2xl border border-white/10 bg-white/5 p-10 text-center text-white/60">No pending verifications.</div>}
      {items.map((r) => (
        <div key={r.id} className="rounded-2xl border border-white/10 bg-[#0d1a19] p-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="font-bold">{r.agent?.full_name} <span className="font-normal text-white/50">· {r.id_type} · {when(r.created_at)}</span></p>
              <p className="text-sm text-white/50">{r.agent?.phone}</p>
            </div>
            <div className="flex gap-2 text-sm">
              <button onClick={() => decide(r, "approved")} className="rounded-lg bg-[#19f5c0] px-5 py-2 font-semibold text-black">Approve</button>
              <button onClick={() => { const reason = window.prompt("Reason for rejecting (the agent will see this):"); if (reason) decide(r, "rejected", reason); }} className="rounded-lg border border-red-400/40 px-5 py-2 text-red-300">Reject</button>
            </div>
          </div>
          <div className="mt-4 grid gap-4 md:grid-cols-2">
            {[["ID document", r.idUrl], ["Selfie holding ID", r.selfieUrl]].map(([t, u]) => (
              <div key={t as string}>
                <p className="mb-2 text-sm text-white/60">{t}</p>
                {u ? (
                  <a href={u as string} target="_blank" rel="noreferrer">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={u as string} alt={t as string} className="max-h-96 w-full rounded-xl bg-black object-contain" />
                  </a>
                ) : (
                  <p className="text-sm text-red-300">Could not load image.</p>
                )}
              </div>
            ))}
          </div>
          <p className="mt-3 text-xs text-white/40">Both images are deleted as soon as you decide.</p>
        </div>
      ))}
    </>
  );
}
