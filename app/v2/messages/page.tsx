"use client";

import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import Shell, { Scene, R } from "@/components/v2/Shell";

const SELECT =
  "id,listing_id,user_id,agent_id,last_message_at,last_message_preview,last_sender_id,user_last_read_at,agent_last_read_at," +
  "user:profiles!conversations_user_id_fkey(id,full_name,avatar_url,phone)," +
  "agent:profiles!conversations_agent_id_fkey(id,full_name,avatar_url,phone)," +
  "listing:listings(id,title,area,address_note,type,status,last_confirmed_at,price_per_year,agent_fee,legal_fee,agreement_fee,listing_photos(image_url,position))";

const money = (n: number) => `₦${Number(n).toLocaleString("en-NG")}`;
const stamp = (d: string) => {
  const t = new Date(d);
  return t.toDateString() === new Date().toDateString()
    ? t.toLocaleTimeString("en-NG", { hour: "numeric", minute: "2-digit" })
    : t.toLocaleDateString("en-NG", { day: "numeric", month: "short" });
};
const dayLabel = (d: string) => {
  const t = new Date(d);
  const now = new Date();
  if (t.toDateString() === now.toDateString()) return "Today";
  if (t.toDateString() === new Date(now.getTime() - 86_400_000).toDateString()) return "Yesterday";
  return t.toLocaleDateString("en-NG", { day: "numeric", month: "short" });
};
const thumb = (l: any) => [...(l?.listing_photos ?? [])].sort((a: any, b: any) => a.position - b.position)[0]?.image_url as string | undefined;

function Person({ p, size = 48 }: { p: any; size?: number }) {
  const name: string = p?.full_name ?? "?";
  const ini = name.split(" ").map((w) => w[0]).slice(0, 2).join("").toUpperCase();
  const tint = ["#c9d8cb", "#e4dcc0", "#d9d3c1", "#bfd0c3"][name.charCodeAt(0) % 4];
  return (
    <div
      style={{ width: size, height: size, background: p?.avatar_url ? `center / cover url(${p.avatar_url})` : tint }}
      className="grid shrink-0 place-items-center rounded-full font-[family-name:var(--font-serif)] text-[#14372e]"
    >
      {!p?.avatar_url && <span style={{ fontSize: size * 0.38 }}>{ini}</span>}
    </div>
  );
}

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
  const [search, setSearch] = useState("");
  const [tab, setTab] = useState<"all" | "unread">("all");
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
  const unreadCount = convs.filter(unread).length;
  const list = convs.filter((c) => {
    if (tab === "unread" && !unread(c)) return false;
    const q = search.trim().toLowerCase();
    if (!q) return true;
    const p = other(c);
    return [p?.full_name, c.listing?.title, c.last_message_preview].some((x) => (x ?? "").toLowerCase().includes(q));
  });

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

  async function markTaken() {
    if (!active?.listing) return;
    const { error } = await createClient().from("listings").update({ status: "taken" }).eq("id", active.listing.id);
    if (error) return setErr(error.message);
    setExtra((x: any) => (x ? { ...x, listing: { ...x.listing, status: "taken" } } : x));
    loadConvs();
  }

  if (state === "loading") return <main className="mx-auto max-w-[1240px] px-6"><p className="text-[#5f6f64]">Loading…</p></main>;
  if (state === "loggedout")
    return (
      <main className="mx-auto max-w-[1240px] px-6">
        <p className="text-[#5f6f64]"><Link href={R.login} className="border-b border-[#14372e] text-[#14372e]">Log in</Link> to see your messages.</p>
      </main>
    );

  const o = active ? other(active) : null;
  const L = active?.listing;
  const isAgent = !!active && meId === active.agent_id;
  const left = L ? 30 - Math.floor((Date.now() - new Date(L.last_confirmed_at).getTime()) / 86_400_000) : 0;
  const lst = L ? (L.status === "available" && left <= 0 ? "expired" : L.status) : "";
  const total = L ? Number(L.price_per_year) + Number(L.agent_fee) + Number(L.legal_fee) + Number(L.agreement_fee) : 0;
  const chips = isAgent && L ? ["Yes, still available", "Come at 2pm tomorrow", `Total is ${money(total)}`] : [];

  return (
    <main className="mx-auto max-w-[1240px] px-6">
      <div className={activeId ? "hidden lg:block" : ""}>
        <p className="text-[12px] font-medium uppercase tracking-[0.2em] text-[#3e6b52]">Inbox</p>
        <h1 className="mt-4 font-[family-name:var(--font-serif)] text-[48px] leading-none sm:text-[72px]">Messages</h1>
      </div>

      <div className="mt-6 grid border-[#ddd6c4] lg:mt-10 lg:h-[680px] lg:grid-cols-[340px_1fr] lg:border xl:grid-cols-[340px_1fr_320px]">
        {/* conversation list */}
        <aside className={`flex-col lg:min-h-0 lg:border-r lg:border-[#ddd6c4] lg:bg-[#faf7ef] ${activeId ? "hidden lg:flex" : "flex"}`}>
          <div className="lg:p-5 lg:pb-0">
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search conversations"
              className="h-14 w-full border border-[#e1dbca] bg-[#faf7ef] px-5 text-[15px] outline-none lg:h-12 lg:bg-[#f3ede0]"
            />
            <div className="mt-5 flex gap-7 border-b border-[#ddd6c4] text-[12px] uppercase tracking-[0.18em]">
              {(["all", "unread"] as const).map((t) => (
                <button key={t} onClick={() => setTab(t)} className={`-mb-px pb-3 ${tab === t ? "border-b-2 border-[#14372e] font-medium" : "text-[#5f6f64]"}`}>
                  {t === "all" ? "All" : `Unread (${unreadCount})`}
                </button>
              ))}
            </div>
          </div>
          <div className="lg:min-h-0 lg:flex-1 lg:overflow-y-auto">
            {list.length === 0 && (
              <p className="py-8 text-[15px] leading-7 text-[#5f6f64] lg:px-5">
                {convs.length === 0 ? "No conversations yet. Tap Send a message on any listing to start one." : "Nothing matches."}
              </p>
            )}
            {list.map((c) => {
              const p = other(c);
              const un = unread(c);
              return (
                <Link
                  key={c.id}
                  href={`${R.messages}?c=${c.id}`}
                  className={`flex items-start gap-4 border-b border-[#ddd6c4] py-5 lg:px-5 ${c.id === activeId ? "lg:border-l-[3px] lg:border-l-[#14372e] lg:bg-[#ece5d3]" : ""}`}
                >
                  <Person p={p} />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-baseline justify-between gap-3">
                      <p className="truncate font-[family-name:var(--font-serif)] text-[21px] leading-tight">{p?.full_name ?? "User"}</p>
                      <span className="shrink-0 text-[12px] text-[#5f6f64]">{c.last_message_at && stamp(c.last_message_at)}</span>
                    </div>
                    <p className={`mt-1 truncate text-[14px] ${un ? "font-semibold text-[#14372e]" : "text-[#5f6f64]"}`}>{c.last_message_preview}</p>
                    <p className="mt-1 truncate text-[11px] font-semibold uppercase tracking-[0.14em] text-[#3e6b52]">{c.listing?.title ?? "Listing no longer available"}</p>
                  </div>
                  {un && <span className="mt-2 h-2.5 w-2.5 shrink-0 rounded-full bg-[#14372e]" />}
                </Link>
              );
            })}
          </div>
        </aside>

        {/* chat (full screen on phones) */}
        <section className={`${activeId ? "fixed inset-0 z-50 flex" : "hidden lg:flex"} flex-col bg-[#f3ede0] lg:static lg:z-auto lg:min-h-0 lg:bg-[#faf7ef]`}>
          {!active ? (
            <div className="grid flex-1 place-items-center text-[#5f6f64]">Select a conversation</div>
          ) : (
            <>
              <div className="flex items-center gap-3 border-b border-[#ddd6c4] px-4 py-3 lg:px-6 lg:py-5">
                <Link href={R.messages} aria-label="Back" className="text-[24px] lg:hidden">←</Link>
                <Person p={o} size={48} />
                <div className="min-w-0 flex-1">
                  {meId === active.user_id ? (
                    <Link href={R.agent(active.agent_id)} className="block truncate font-[family-name:var(--font-serif)] text-[22px] leading-tight hover:underline">{o?.full_name}</Link>
                  ) : (
                    <p className="truncate font-[family-name:var(--font-serif)] text-[22px] leading-tight">{o?.full_name}</p>
                  )}
                  <p className="truncate text-[13px] text-[#5f6f64]">
                    <span className="hidden lg:inline">Interested in </span>{L ? L.title : "Listing no longer available"}
                  </p>
                </div>
                {o?.phone && (
                  <a href={`tel:${o.phone}`} className="px-2 text-[22px] lg:border lg:border-[#14372e] lg:px-6 lg:py-3 lg:text-[11px] lg:uppercase lg:tracking-[0.2em]">
                    <span className="lg:hidden">☎</span><span className="hidden lg:inline">Call</span>
                  </a>
                )}
              </div>

              <div className="min-h-0 flex-1 space-y-3 overflow-y-auto px-4 py-5 lg:px-6">
                {L && (
                  <Link href={R.listing(L.id)} className="flex items-center gap-4 border border-[#ddd6c4] bg-[#faf7ef] p-2 lg:bg-[#f3ede0]">
                    <div className="h-14 w-16 shrink-0 overflow-hidden">
                      {thumb(L) ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={thumb(L)} alt="" className="h-full w-full object-cover" />
                      ) : (
                        <Scene tone={0} />
                      )}
                    </div>
                    <div className="min-w-0">
                      <p className="truncate font-[family-name:var(--font-serif)] text-[20px] leading-tight">{L.title}</p>
                      <p className="truncate text-[13px] text-[#5f6f64]">{money(L.price_per_year)}{L.type === "rent" ? " / year" : ""} · {L.area}</p>
                    </div>
                  </Link>
                )}

                {msgs.length === 0 && <p className="pt-4 text-center text-[14px] text-[#5f6f64]">No messages yet. Say hello and ask if the home is still available.</p>}
                {msgs.map((m, i) => {
                  const mine = m.sender_id === meId;
                  const seen = seenAt && new Date(seenAt) >= new Date(m.created_at);
                  const newDay = i === 0 || new Date(msgs[i - 1].created_at).toDateString() !== new Date(m.created_at).toDateString();
                  return (
                    <div key={m.id}>
                      {newDay && <p className="py-2 text-center text-[11px] uppercase tracking-[0.2em] text-[#5f6f64]">{dayLabel(m.created_at)}</p>}
                      <div className={`flex ${mine ? "justify-end" : "justify-start"}`}>
                        <div className={`max-w-[82%] px-4 py-3 lg:max-w-[75%] ${mine ? "bg-[#14372e] text-[#f3ede0]" : "bg-[#ebe4d1] text-[#14372e]"}`}>
                          <p className="whitespace-pre-line break-words text-[15px] leading-6">{m.body}</p>
                          <p className={`mt-1 text-[11px] ${mine ? "text-[#b9c7bd]" : "text-[#5f6f64]"}`}>
                            {stamp(m.created_at)}{mine && <> · {seen ? "Read" : "Sent"}</>}
                          </p>
                        </div>
                      </div>
                    </div>
                  );
                })}
                <div ref={bottom} />
              </div>

              <form onSubmit={send} className="border-t border-[#ddd6c4] bg-[#faf7ef] p-4 pb-[calc(1rem+env(safe-area-inset-bottom))]">
                {chips.length > 0 && (
                  <div className="mb-3 flex gap-2 overflow-x-auto">
                    {chips.map((c) => (
                      <button type="button" key={c} onClick={() => setText(c)} className="shrink-0 border border-[#14372e] px-4 py-2 text-[13px]">{c}</button>
                    ))}
                  </div>
                )}
                {err && <p className="mb-2 text-[13px] text-[#b3261e]">{err}</p>}
                <div className="flex">
                  <input
                    value={text}
                    onChange={(e) => setText(e.target.value)}
                    maxLength={2000}
                    placeholder="Type a message"
                    className="h-14 min-w-0 flex-1 border border-[#e1dbca] bg-[#faf7ef] px-5 text-[15px] outline-none lg:h-12"
                  />
                  <button aria-label="Send" className="h-14 w-14 bg-[#14372e] text-[20px] text-[#f3ede0] lg:h-12">→</button>
                </div>
                <p className="mt-3 hidden text-[12px] text-[#5f6f64] lg:block xl:hidden">Never pay before you inspect the home. Keep your conversation on Abode NG.</p>
              </form>
            </>
          )}
        </section>

        {/* listing panel (wide screens) */}
        {L && (
          <aside className="hidden overflow-y-auto border-l border-[#ddd6c4] bg-[#faf7ef] p-6 xl:block">
            <div className="aspect-[4/3] overflow-hidden">
              {thumb(L) ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={thumb(L)} alt={L.title} className="h-full w-full object-cover" />
              ) : (
                <Scene tone={0} />
              )}
            </div>
            <h2 className="mt-5 font-[family-name:var(--font-serif)] text-[30px] leading-tight">{L.title}</h2>
            <p className="mt-1 text-[14px] text-[#5f6f64]">{[L.address_note, L.area].filter(Boolean).join(", ")}</p>
            <p className="mt-5 font-[family-name:var(--font-serif)] text-[34px] leading-none">
              {money(L.price_per_year)}<span className="ml-2 font-sans text-[13px] text-[#5f6f64]">{L.type === "rent" ? "/ year" : ""}</span>
            </p>
            <p className="mt-4 inline-block border border-[#3e6b52] px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.16em] text-[#3e6b52]">
              {lst === "available" ? `Available · ${left} days left` : lst}
            </p>
            <Link href={R.listing(L.id)} className="mt-5 flex h-14 w-full items-center justify-center border border-[#14372e] text-[12px] uppercase tracking-[0.2em]">View listing</Link>
            {isAgent && lst === "available" && (
              <button onClick={markTaken} className="mt-3 flex h-14 w-full items-center justify-center border border-[#14372e] text-[12px] uppercase tracking-[0.2em]">Mark as taken</button>
            )}
            <p className="mt-6 border-l-[3px] border-[#a98a3a] bg-[#efe6cb] p-4 font-[family-name:var(--font-serif)] text-[14px] leading-relaxed text-[#5a4a1c]">
              Never share your bank details in chat. Meet at the property and agree fees in person.
            </p>
          </aside>
        )}
      </div>
    </main>
  );
}

export default function NewMessages() {
  return (
    <Shell>
      <Suspense fallback={null}>
        <Inbox />
      </Suspense>
    </Shell>
  );
}
