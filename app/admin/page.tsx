"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Check, Flag, Mail, ShieldCheck, Users } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import Shell from "@/components/AdminShell";

type Tab = "verify" | "reports" | "agents" | "messages";
const when = (d: string) => new Date(d).toLocaleDateString("en-NG", { day: "numeric", month: "short", year: "numeric" });

export default function Admin() {
  const [state, setState] = useState<"loading" | "ok" | "denied">("loading");
  const [tab, setTab] = useState<Tab>("reports");
  const [reports, setReports] = useState<any[]>([]);
  const [agents, setAgents] = useState<any[]>([]);
  const [messages, setMessages] = useState<any[]>([]);
  const [requests, setRequests] = useState<any[]>([]);
  const [err, setErr] = useState("");

  const load = useCallback(async () => {
    const supabase = createClient();
    const { data: auth } = await supabase.auth.getUser();
    if (!auth.user) return setState("denied");
    const { data: me } = await supabase.from("profiles").select("is_admin").eq("id", auth.user.id).single();
    if (!me?.is_admin) return setState("denied");

    const [r, a, m] = await Promise.all([
      supabase.from("reports").select("id,reason,created_at,listing_id,listings(id,title,area,profiles!listings_agent_id_fkey(full_name)),reporter:profiles!reports_reporter_id_fkey(full_name)").order("created_at", { ascending: false }),
      supabase.from("profiles").select("id,full_name,phone,is_verified,is_suspended,created_at").eq("role", "agent").order("created_at", { ascending: false }),
      supabase.from("contact_messages").select("*").order("created_at", { ascending: false }),
    ]);
    setErr([r.error, a.error, m.error].filter(Boolean).map((e: any) => e.message).join(" | "));
    const { data: vr } = await supabase
      .from("verification_requests")
      .select("id,agent_id,id_type,id_path,selfie_path,created_at,agent:profiles!verification_requests_agent_id_fkey(full_name,phone)")
      .eq("status", "pending")
      .order("created_at", { ascending: true });
    const withUrls = await Promise.all((vr ?? []).map(async (x: any) => {
      const [a, b] = await Promise.all([
        supabase.storage.from("verification-docs").createSignedUrl(x.id_path, 600),
        supabase.storage.from("verification-docs").createSignedUrl(x.selfie_path, 600),
      ]);
      return { ...x, idUrl: a.data?.signedUrl, selfieUrl: b.data?.signedUrl };
    }));
    setRequests(withUrls);
    setReports(r.data ?? []);
    setAgents(a.data ?? []);
    setMessages(m.data ?? []);
    setState("ok");
  }, []);

  useEffect(() => { load(); }, [load]);

  async function run(p: PromiseLike<{ error: any }>) {
    const { error } = await p;
    if (error) setErr(error.message); else load();
  }

  const supabase = createClient();
  const dismiss = (id: string) => run(supabase.from("reports").delete().eq("id", id));
  const removeListing = (listingId: string) => window.confirm("Delete this listing for good?") && run(supabase.from("listings").delete().eq("id", listingId));
  const toggleVerify = (id: string, v: boolean) => run(supabase.from("profiles").update({ is_verified: !v }).eq("id", id));
  const toggleSuspend = (id: string, v: boolean) => (v || window.confirm("Suspend this agent? All their listings will be hidden from the public.")) && run(supabase.from("profiles").update({ is_suspended: !v }).eq("id", id));
  const delMessage = (id: string) => run(supabase.from("contact_messages").delete().eq("id", id));
  const decide = async (r: any, status: "approved" | "rejected", reason?: string) => {
    if (status === "approved") {
      const { error } = await supabase.from("profiles").update({ is_verified: true }).eq("id", r.agent_id);
      if (error) return setErr(error.message);
    }
    await supabase.storage.from("verification-docs").remove([r.id_path, r.selfie_path].filter(Boolean));
    const { error } = await supabase.from("verification_requests").update({ status, reject_reason: reason ?? null, reviewed_at: new Date().toISOString(), id_path: null, selfie_path: null }).eq("id", r.id);
    if (error) setErr(error.message); else load();
  };

  const tabBtn = (t: Tab, icon: React.ReactNode, text: string, n: number) => (
    <button key={t} onClick={() => setTab(t)} className={`flex items-center gap-2 rounded-xl border px-5 py-2 text-sm ${tab === t ? "border-[#19f5c0] bg-[#19f5c0] font-semibold text-black" : "border-white/10 text-white/80"}`}>
      {icon}{text} ({n})
    </button>
  );

  return (
    <Shell>
      <h1 className="text-5xl font-extrabold">Admin <span className="text-[#19f5c0]">panel</span></h1>
      {state === "loading" && <p className="mt-6 text-white/60">Loading...</p>}
      {state === "denied" && <div className="mt-6 rounded-2xl border border-white/10 bg-white/5 p-8 text-white/70">This area is for Abode NG admins only. <Link href="/admin/login" className="text-[#19f5c0]">Admin login</Link></div>}

      {state === "ok" && (
        <>
          <div className="mt-6 flex flex-wrap gap-3">
            {tabBtn("verify", <ShieldCheck size={14} />, "Verifications", requests.length)}
            {tabBtn("reports", <Flag size={14} />, "Reports", reports.length)}
            {tabBtn("agents", <Users size={14} />, "Agents", agents.length)}
            {tabBtn("messages", <Mail size={14} />, "Messages", messages.length)}
          </div>
          {err && <p className="mt-4 rounded-xl border border-red-500/40 bg-red-500/10 p-4 text-sm text-red-300">{err}</p>}

          <div className="mt-6 space-y-3">
            {tab === "reports" && (reports.length === 0 ? <Empty text="No reports. All clear." /> : reports.map((r) => (
              <div key={r.id} className="flex flex-col gap-4 rounded-2xl border border-white/10 bg-[#0d1a19] p-5 lg:flex-row lg:items-center">
                <div className="flex-1">
                  <p className="font-bold text-red-300">{r.reason}</p>
                  {r.listings ? (
                    <p className="mt-1">
                      <Link href={`/listing/${r.listings.id}`} className="font-semibold hover:text-[#19f5c0]">{r.listings.title}</Link>
                      <span className="text-white/50"> · {r.listings.area} · agent {r.listings.profiles?.full_name ?? "unknown"}</span>
                    </p>
                  ) : <p className="mt-1 text-white/50">Listing already removed</p>}
                  <p className="mt-1 text-sm text-white/50">Reported by {r.reporter?.full_name ?? "a user"} on {when(r.created_at)}</p>
                </div>
                <div className="flex gap-2 text-sm">
                  {r.listings && <button onClick={() => removeListing(r.listings.id)} className="rounded-lg border border-red-400/40 px-4 py-2 text-red-300">Remove listing</button>}
                  <button onClick={() => dismiss(r.id)} className="rounded-lg border border-white/15 px-4 py-2">Dismiss</button>
                </div>
              </div>
            )))}

            {tab === "verify" && (requests.length === 0 ? <Empty text="No pending verifications." /> : requests.map((r) => (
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
                      {u ? <a href={u as string} target="_blank" rel="noreferrer"><img src={u as string} alt={t as string} className="max-h-96 w-full rounded-xl bg-black object-contain" /></a> : <p className="text-sm text-red-300">Could not load image.</p>}
                    </div>
                  ))}
                </div>
                <p className="mt-3 text-xs text-white/40">Both images are deleted as soon as you decide.</p>
              </div>
            )))}

            {tab === "agents" && (agents.length === 0 ? <Empty text="No agents yet." /> : agents.map((a) => (
              <div key={a.id} className="flex items-center justify-between gap-4 rounded-2xl border border-white/10 bg-[#0d1a19] p-5">
                <div>
                  <p className="flex items-center gap-2 font-bold">
                    <Link href={`/agent/${a.id}`} className="hover:text-[#19f5c0]">{a.full_name}</Link>
                    {a.is_verified && <span className="flex items-center gap-1 rounded-md bg-[#19f5c0] px-2 py-0.5 text-xs font-semibold text-black"><Check size={12} /> Verified</span>}
                  </p>
                  <p className="text-sm text-white/50">{a.phone} · joined {when(a.created_at)}</p>
                </div>
                <button onClick={() => toggleVerify(a.id, a.is_verified)} className={`rounded-lg px-5 py-2 text-sm font-semibold ${a.is_verified ? "border border-white/15" : "bg-[#19f5c0] text-black"}`}>
                  {a.is_verified ? "Remove badge" : "Verify agent"}
                </button>
                <button onClick={() => toggleSuspend(a.id, a.is_suspended)} className={`rounded-lg px-5 py-2 text-sm font-semibold ${a.is_suspended ? "bg-red-500 text-white" : "border border-red-400/40 text-red-300"}`}>
                  {a.is_suspended ? "Suspended: tap to restore" : "Suspend agent"}
                </button>
              </div>
            )))}

            {tab === "messages" && (messages.length === 0 ? <Empty text="No messages yet." /> : messages.map((m) => (
              <div key={m.id} className="rounded-2xl border border-white/10 bg-[#0d1a19] p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="font-bold">{m.full_name} <span className="font-normal text-white/50">· {m.topic || "No topic"} · {when(m.created_at)}</span></p>
                    <p className="text-sm text-white/50"><a href={`mailto:${m.email}`} className="text-[#19f5c0]">{m.email}</a>{m.phone && ` · ${m.phone}`}</p>
                  </div>
                  <button onClick={() => delMessage(m.id)} className="rounded-lg border border-white/15 px-4 py-2 text-sm">Delete</button>
                </div>
                <p className="mt-3 whitespace-pre-line text-white/80">{m.message}</p>
              </div>
            )))}
          </div>
        </>
      )}
    </Shell>
  );
}

function Empty({ text }: { text: string }) {
  return <div className="rounded-2xl border border-white/10 bg-white/5 p-10 text-center text-white/60">{text}</div>;
}
