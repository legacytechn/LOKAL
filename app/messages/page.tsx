"use client";

import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ArrowLeft, Send } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import Shell from "@/components/Shell";
import Avatar from "@/components/Avatar";

const SELECT =
  "id,listing_id,user_id,agent_id,last_message_at,last_message_preview,last_sender_id,user_last_read_at,agent_last_read_at," +
  "user:profiles!conversations_user_id_fkey(id,full_name,avatar_url)," +
  "agent:profiles!conversations_agent_id_fkey(id,full_name,avatar_url)," +
  "listing:listings(id,title,area)";

const stamp = (d: string) => {
  const t = new Date(d);
  return t.toDateString() === new Date().toDateString()
    ? t.toLocaleTimeString("en-NG", { hour: "numeric", minute: "2-digit" })
    : t.toLocaleDateString("en-NG", { day: "numeric", month: "short" });
};

function Inbox() {
  const params = useSearchParams();
  const activeId = params.get("c");
  const activeRef = useRef<string | null>(activeId);
  activeRef.current = activeId;

  const [meId, setMeId] = useState<string | null>(null);
  const [state, setState] = useState<"loading" | "ok" | "loggedout">("loading");
  const [convs, setConvs] = useState<any[]>([]);
  const [extra, setExtra] = useState<any>(null);
  const [msgs, setMsgs] = useState<any[]>([]);
  const [text, setText] = useState("");
  const [err, setErr] = useState("");
  const bottom = useRef<HTMLDivElement>(null);

  const loadConvs = useCallback(async () => {
    const { data } = await createClient().from("conversations").select(SELECT).not("last_message_at", "is", null).order("last_message_at", { ascending: false });
    setConvs(data ?? []);
  }, []);

  const markRead = useCallback(async (cid: string) => {
    await createClient().rpc("mark_conversation_read", { cid });
    loadConvs();
  }, [loadConvs]);

  useEffect(() => {
    createClient().auth.getUser().then(async ({ data }) => {
      if (!data.user) return setState("loggedout");
      setMeId(data.user.id);
      await loadConvs();
      setState("ok");
    });
  }, [loadConvs]);

  // a brand new chat has no messages yet, so it is not in the inbox list
  useEffect(() => {
    if (!activeId || convs.some((c) => c.id === activeId)) return setExtra(null);
    createClient().from("conversations").select(SELECT).eq("id", activeId).single().then(({ data }) => setExtra(data));
  }, [activeId, convs]);

  useEffect(() => {
    if (!activeId || !meId) return setMsgs([]);
    createClient().from("messages").select("id,sender_id,body,created_at").eq("conversation_id", activeId).order("created_at", { ascending: true }).then(({ data }) => setMsgs(data ?? []));
    markRead(activeId);
  }, [activeId, meId, markRead]);

  useEffect(() => {
    if (!meId) return;
    const supabase = createClient();
    const ch = supabase
      .channel("inbox-" + meId + "-" + Math.random().toString(36).slice(2))
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "messages" }, (payload: any) => {
        const m = payload.new;
        if (activeRef.current === m.conversation_id) {
          setMsgs((prev) => (prev.some((x) => x.id === m.id) ? prev : [...prev, m]));
          if (m.sender_id !== meId) markRead(m.conversation_id);
        }
        loadConvs();
      })
      .on("postgres_changes", { event: "UPDATE", schema: "public", table: "conversations" }, () => { loadConvs(); })
      .subscribe();
    return () => { supabase.removeChannel(ch); };
  }, [meId, loadConvs, markRead]);

  useEffect(() => { bottom.current?.scrollIntoView({ behavior: "smooth" }); }, [msgs]);

  const active = convs.find((c) => c.id === activeId) ?? (extra?.id === activeId ? extra : null);
  const other = (c: any) => (c.user_id === meId ? c.agent : c.user);
  const seenAt = active ? (meId === active.user_id ? active.agent_last_read_at : active.user_last_read_at) : null;
  const unread = (c: any) =>
    c.last_message_at && c.last_sender_id !== meId &&
    new Date(c.last_message_at) > new Date(meId === c.user_id ? c.user_last_read_at : c.agent_last_read_at);

  async function send(e: React.FormEvent) {
    e.preventDefault();
    const body = text.trim();
    if (!body || !activeId || !meId) return;
    setText("");
    setErr("");
    const { data, error } = await createClient().from("messages").insert({ conversation_id: activeId, sender_id: meId, body }).select("id,sender_id,body,created_at").single();
    if (error) { setErr(error.message); setText(body); return; }
    setMsgs((prev) => (prev.some((x) => x.id === data.id) ? prev : [...prev, data]));
    loadConvs();
  }

  if (state === "loading") return <p className="mt-6 text-white/60">Loading...</p>;
  if (state === "loggedout") return <div className="mt-6 rounded-2xl border border-white/10 bg-white/5 p-8 text-white/70">Log in on the home page to see your messages.</div>;

  const o = active ? other(active) : null;

  return (
    <div className="mt-8 grid h-[72vh] gap-4 lg:grid-cols-[340px_1fr]">
      {/* conversation list */}
      <aside className={`overflow-y-auto rounded-2xl border border-white/10 bg-white/5 ${activeId ? "hidden lg:block" : "block"}`}>
        {convs.length === 0 && <p className="p-6 text-sm text-white/60">No conversations yet. Tap <b>Message agent</b> on any listing to start one.</p>}
        {convs.map((c) => {
          const p = other(c);
          const un = unread(c);
          return (
            <Link key={c.id} href={`/messages?c=${c.id}`} className={`flex items-center gap-3 border-b border-white/10 p-4 hover:bg-white/5 ${c.id === activeId ? "bg-white/10" : ""}`}>
              <Avatar src={p?.avatar_url} name={p?.full_name} className="h-12 w-12 text-sm" />
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <p className="truncate font-semibold">{p?.full_name ?? "User"}</p>
                  <span className="shrink-0 text-xs text-white/50">{c.last_message_at && stamp(c.last_message_at)}</span>
                </div>
                <p className="truncate text-xs text-[#19f5c0]">{c.listing?.title ?? "Listing no longer available"}</p>
                <p className={`truncate text-sm ${un ? "font-semibold text-white" : "text-white/50"}`}>{c.last_message_preview}</p>
              </div>
              {un && <span className="h-3 w-3 shrink-0 rounded-full bg-[#19f5c0]" />}
            </Link>
          );
        })}
      </aside>

      {/* chat */}
      <section className={`flex-col overflow-hidden rounded-2xl border border-white/10 bg-[#0d1a19] ${activeId ? "flex" : "hidden lg:flex"}`}>
        {!active ? (
          <div className="grid flex-1 place-items-center text-white/50">Select a conversation</div>
        ) : (
          <>
            <div className="flex items-center gap-3 border-b border-white/10 p-4">
              <Link href="/messages" className="lg:hidden"><ArrowLeft size={20} /></Link>
              <Avatar src={o?.avatar_url} name={o?.full_name} className="h-11 w-11 text-sm" />
              <div className="min-w-0">
                {meId === active.user_id ? (
                  <Link href={`/agent/${active.agent_id}`} className="font-bold hover:text-[#19f5c0]">{o?.full_name}</Link>
                ) : (
                  <p className="font-bold">{o?.full_name}</p>
                )}
                {active.listing ? (
                  <Link href={`/listing/${active.listing.id}`} className="block truncate text-sm text-[#19f5c0]">{active.listing.title} · {active.listing.area}</Link>
                ) : (
                  <p className="text-sm text-white/50">Listing no longer available</p>
                )}
              </div>
            </div>

            <div className="flex-1 space-y-3 overflow-y-auto p-4">
              {msgs.length === 0 && <p className="text-center text-sm text-white/50">No messages yet. Say hello and ask if the home is still available.</p>}
              {msgs.map((m) => {
                const mine = m.sender_id === meId;
                return (
                  <div key={m.id} className={`flex ${mine ? "justify-end" : "justify-start"}`}>
                    <div className={`max-w-[80%] rounded-2xl px-4 py-2 ${mine ? "bg-[#19f5c0] text-black" : "bg-white/10"}`}>
                      <p className="whitespace-pre-line break-words">{m.body}</p>
                      <p className={`mt-1 text-right text-[11px] ${mine ? "text-black/60" : "text-white/40"}`}>
                        {stamp(m.created_at)}
                        {mine && (seenAt && new Date(seenAt) >= new Date(m.created_at)
                          ? <span className="ml-1 font-bold text-[#1d4ed8]">✓✓</span>
                          : <span className="ml-1">✓</span>)}
                      </p>
                    </div>
                  </div>
                );
              })}
              <div ref={bottom} />
            </div>

            <form onSubmit={send} className="border-t border-white/10 p-3">
              {err && <p className="mb-2 text-sm text-red-400">{err}</p>}
              <div className="flex gap-2">
                <input value={text} onChange={(e) => setText(e.target.value)} maxLength={2000} placeholder="Type a message" className="h-12 flex-1 rounded-xl border border-white/10 bg-white/5 px-4 outline-none placeholder:text-white/40 focus:border-[#19f5c0]" />
                <button className="grid h-12 w-12 place-items-center rounded-xl bg-[#19f5c0] text-black"><Send size={18} /></button>
              </div>
              <p className="mt-2 text-xs text-white/40">Never pay before you inspect the home. Keep your conversation on Abode NG.</p>
            </form>
          </>
        )}
      </section>
    </div>
  );
}

export default function MessagesPage() {
  return (
    <Shell>
      <h1 className="text-5xl font-extrabold">Mes<span className="text-[#19f5c0]">sages</span></h1>
      <Suspense fallback={null}>
        <Inbox />
      </Suspense>
    </Shell>
  );
}
