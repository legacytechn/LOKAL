"use client";

import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ArrowLeft, Send } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import Light from "@/components/light/Page";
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

  if (state === "loading") return <p className="mt-12 text-[#6b7a70]">Loading...</p>;
  if (state === "loggedout")
    return (
      <p className="mt-12 text-[#4a5a50]">
        <Link href="/login" className="border-b border-[#13372d] text-[#13372d]">Log in</Link> to see your messages.
      </p>
    );

  const o = active ? other(active) : null;

  return (
    <div className="mt-12 grid h-[72vh] gap-6 lg:grid-cols-[360px_1fr]">
      {/* conversation list */}
      <aside className={`overflow-y-auto border-t border-[#13372d] ${activeId ? "hidden lg:block" : "block"}`}>
        {convs.length === 0 && <p className="py-6 text-[15px] leading-7 text-[#6b7a70]">No conversations yet. Tap Send a message on any listing to start one.</p>}
        {convs.map((c) => {
          const p = other(c);
          const un = unread(c);
          return (
            <Link key={c.id} href={`/messages?c=${c.id}`} className={`flex items-center gap-4 border-b border-[#e0d8c6] px-3 py-5 ${c.id === activeId ? "bg-[#faf7ef]" : "hover:bg-[#faf7ef]/60"}`}>
              <Avatar src={p?.avatar_url} name={p?.full_name} tone="light" className="h-12 w-12 text-sm" />
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <p className="serif truncate text-[20px] text-[#13372d]">{p?.full_name ?? "User"}</p>
                  <span className="shrink-0 text-[12px] text-[#6b7a70]">{c.last_message_at && stamp(c.last_message_at)}</span>
                </div>
                <p className="truncate text-[11px] font-semibold uppercase tracking-[0.14em] text-[#3d6b50]">{c.listing?.title ?? "Listing no longer available"}</p>
                <p className={`truncate text-[14px] ${un ? "font-semibold text-[#13372d]" : "text-[#6b7a70]"}`}>{c.last_message_preview}</p>
              </div>
              {un && <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-[#13372d]" />}
            </Link>
          );
        })}
      </aside>

      {/* chat */}
      <section className={`flex-col overflow-hidden border border-[#e4dccb] bg-[#faf7ef] ${activeId ? "flex" : "hidden lg:flex"}`}>
        {!active ? (
          <div className="grid flex-1 place-items-center text-[#6b7a70]">Select a conversation</div>
        ) : (
          <>
            <div className="flex items-center gap-4 border-b border-[#e0d8c6] p-5">
              <Link href="/messages" className="text-[#13372d] lg:hidden"><ArrowLeft size={20} /></Link>
              <Avatar src={o?.avatar_url} name={o?.full_name} tone="light" className="h-11 w-11 text-sm" />
              <div className="min-w-0">
                {meId === active.user_id ? (
                  <Link href={`/agent/${active.agent_id}`} className="serif text-[22px] text-[#13372d] hover:underline">{o?.full_name}</Link>
                ) : (
                  <p className="serif text-[22px] text-[#13372d]">{o?.full_name}</p>
                )}
                {active.listing ? (
                  <Link href={`/listing/${active.listing.id}`} className="block truncate text-[13px] text-[#3d6b50]">{active.listing.title} · {active.listing.area}</Link>
                ) : (
                  <p className="text-[13px] text-[#6b7a70]">Listing no longer available</p>
                )}
              </div>
            </div>

            <div className="flex-1 space-y-3 overflow-y-auto p-5">
              {msgs.length === 0 && <p className="text-center text-[14px] text-[#6b7a70]">No messages yet. Say hello and ask if the home is still available.</p>}
              {msgs.map((m) => {
                const mine = m.sender_id === meId;
                const seen = seenAt && new Date(seenAt) >= new Date(m.created_at);
                return (
                  <div key={m.id} className={`flex ${mine ? "justify-end" : "justify-start"}`}>
                    <div className={`max-w-[80%] px-4 py-3 ${mine ? "bg-[#13372d] text-[#f3ede0]" : "border border-[#e4dccb] bg-[#f3ede0] text-[#1a2b24]"}`}>
                      <p className="whitespace-pre-line break-words text-[15px] leading-6">{m.body}</p>
                      <p className={`mt-1 text-right text-[11px] ${mine ? "text-[#b9c7bd]" : "text-[#6b7a70]"}`}>
                        {stamp(m.created_at)}
                        {mine && <span className="ml-2 uppercase tracking-[0.12em]">{seen ? "Seen" : "Sent"}</span>}
                      </p>
                    </div>
                  </div>
                );
              })}
              <div ref={bottom} />
            </div>

            <form onSubmit={send} className="border-t border-[#e0d8c6] p-4">
              {err && <p className="mb-2 text-sm text-[#a4472f]">{err}</p>}
              <div className="flex gap-3">
                <input value={text} onChange={(e) => setText(e.target.value)} maxLength={2000} placeholder="Type a message" className="field h-12 flex-1 rounded-[3px] px-4 placeholder:text-[#8a958d]" />
                <button className="btn-dark grid h-12 w-14 place-items-center rounded-[3px]" aria-label="Send"><Send size={16} /></button>
              </div>
              <p className="mt-3 text-[12px] text-[#6b7a70]">Never pay before you inspect the home. Keep your conversation on Abode NG.</p>
            </form>
          </>
        )}
      </section>
    </div>
  );
}

export default function MessagesPage() {
  return (
    <Light>
      <div className="wrap pb-28 pt-6">
        <p className="eyebrow mb-5">Inbox</p>
        <h1 className="serif text-6xl leading-none text-[#13372d] md:text-8xl">
          Your <span className="acc">messages</span>
        </h1>
        <Suspense fallback={null}>
          <Inbox />
        </Suspense>
      </div>
    </Light>
  );
}
