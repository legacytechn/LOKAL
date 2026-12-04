"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import AdminShell from "@/components/AdminShell";

const DAY = 86_400_000;
const naira = (n: number) => `₦${Number(n).toLocaleString("en-NG")}`;
const mon = (d: string) => new Date(d).toLocaleDateString("en-NG", { month: "short", year: "numeric" });
const effStatus = (l: any) =>
  l.status === "available" && 30 - Math.floor((Date.now() - new Date(l.last_confirmed_at).getTime()) / DAY) <= 0 ? "expired" : l.status;

const tone: Record<string, string> = {
  Verified: "text-[#3d6b50]", Active: "text-[#3d6b50]", Available: "text-[#3d6b50]",
  Pending: "text-[#8a6d1a]", Suspended: "text-[#a4472f]", Expired: "text-[#a4472f]",
  "Not verified": "text-[#6b7a70]", Taken: "text-[#13372d]",
};
const Status = ({ s }: { s: string }) => <span className={`text-[11px] font-semibold uppercase tracking-[0.16em] ${tone[s] ?? "text-[#6b7a70]"}`}>{s}</span>;
const act = "text-[11px] font-medium uppercase tracking-[0.14em] border-b border-current pb-0.5";
const selCls = "h-[54px] border border-[#e4dccb] bg-[#faf7ef] px-4 text-[12px] font-medium uppercase tracking-[0.12em] text-[#1a2b24] outline-none";

function Body({ tab }: { tab: "users" | "listings" }) {
  const [people, setPeople] = useState<any[]>([]);
  const [listings, setListings] = useState<any[]>([]);
  const [openReports, setOpenReports] = useState(0);
  const [pending, setPending] = useState<Set<string>>(new Set());
  const [q, setQ] = useState("");
  const [role, setRole] = useState("all");
  const [status, setStatus] = useState("all");
  const [err, setErr] = useState("");

  const load = useCallback(async () => {
    const supabase = createClient();
    const [p, l, r, v] = await Promise.all([
      supabase.from("profiles").select("id,full_name,phone,role,is_verified,is_suspended,created_at").order("created_at", { ascending: false }),
      supabase.from("listings").select("id,title,area,address_note,status,price_per_year,created_at,last_confirmed_at,agent_id,profiles!listings_agent_id_fkey(full_name)").order("created_at", { ascending: false }),
      supabase.from("reports").select("id", { count: "exact", head: true }),
      supabase.from("verification_requests").select("agent_id").eq("status", "pending"),
    ]);
    setErr([p.error, l.error, r.error, v.error].filter(Boolean).map((e: any) => e.message).join(" | "));
    setPeople(p.data ?? []);
    setListings(l.data ?? []);
    setOpenReports(r.count ?? 0);
    setPending(new Set((v.data ?? []).map((x: any) => x.agent_id)));
  }, []);

  useEffect(() => { load(); }, [load]);

  async function run(p: PromiseLike<{ error: any }>) {
    const { error } = await p;
    if (error) setErr(error.message); else load();
  }
  const supabase = createClient();
  const toggleVerify = (id: string, v: boolean) => run(supabase.from("profiles").update({ is_verified: !v }).eq("id", id));
  const toggleSuspend = (id: string, v: boolean) => (v || window.confirm("Suspend this agent? All their listings will be hidden from the public.")) && run(supabase.from("profiles").update({ is_suspended: !v }).eq("id", id));
  const removeListing = (id: string) => window.confirm("Delete this listing for good?") && run(supabase.from("listings").delete().eq("id", id));

  const activeBy = useMemo(() => {
    const m: Record<string, number> = {};
    listings.forEach((l) => { if (effStatus(l) === "available") m[l.agent_id] = (m[l.agent_id] ?? 0) + 1; });
    return m;
  }, [listings]);

  const userStatus = (u: any) => u.is_suspended ? "Suspended" : u.role !== "agent" ? "Active" : u.is_verified ? "Verified" : pending.has(u.id) ? "Pending" : "Not verified";

  const needle = q.trim().toLowerCase();
  const users = people.filter((u) =>
    (role === "all" || (role === "agent" ? u.role === "agent" : u.role !== "agent")) &&
    (status === "all" || userStatus(u).toLowerCase() === status) &&
    (!needle || `${u.full_name ?? ""} ${u.phone ?? ""}`.toLowerCase().includes(needle)));
  const homes = listings.filter((l) =>
    (status === "all" || effStatus(l) === status) &&
    (!needle || `${l.title} ${l.area} ${l.profiles?.full_name ?? ""}`.toLowerCase().includes(needle)));

  const stats = [
    [people.length.toLocaleString("en-NG"), "Total users"],
    [people.filter((u) => u.role === "agent").length.toLocaleString("en-NG"), "Agents"],
    [listings.filter((l) => effStatus(l) === "available").length.toLocaleString("en-NG"), "Active listings"],
    [openReports.toLocaleString("en-NG"), "Open reports"],
  ];

  const tabCls = (t: string) => `-mb-px pb-4 text-[12px] font-medium uppercase tracking-[0.18em] ${tab === t ? "border-b-2 border-[#13372d] text-[#13372d]" : "text-[#6b7a70] hover:text-[#13372d]"}`;

  return (
    <>
      <p className="eyebrow mb-5">Admin</p>
      <h1 className="serif text-5xl leading-none text-[#13372d] md:text-7xl">Users &amp; <span className="acc">listings</span></h1>

      <div className="mt-12 grid grid-cols-2 border-t border-[#13372d] lg:grid-cols-4">
        {stats.map(([n, t], i) => (
          <div key={t} className={`border-b border-[#e0d8c6] py-8 ${i % 2 === 1 ? "border-l pl-6" : ""} ${i > 0 ? "lg:border-l lg:pl-8" : ""}`}>
            <p className="serif text-5xl text-[#13372d]">{n}</p>
            <p className="label mt-3">{t}</p>
          </div>
        ))}
      </div>

      <div className="mt-12 flex gap-9 border-b border-[#e0d8c6]">
        <Link href="/admin/users" className={tabCls("users")}>Users</Link>
        <Link href="/admin/listings" className={tabCls("listings")}>Listings</Link>
      </div>

      <div className="mt-6 flex flex-col gap-3 md:flex-row">
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={tab === "users" ? "Search by name or phone" : "Search by title, area or agent"} className="field h-[54px] flex-1 rounded-none px-5 placeholder:text-[#8a958d]" />
        {tab === "users" && (
          <select value={role} onChange={(e) => setRole(e.target.value)} className={selCls}>
            <option value="all">Role: all</option><option value="agent">Role: agent</option><option value="seeker">Role: seeker</option>
          </select>
        )}
        <select value={status} onChange={(e) => setStatus(e.target.value)} className={selCls}>
          <option value="all">Status: all</option>
          {tab === "users"
            ? ["active", "verified", "pending", "not verified", "suspended"].map((s) => <option key={s} value={s}>Status: {s}</option>)
            : ["available", "taken", "expired"].map((s) => <option key={s} value={s}>Status: {s}</option>)}
        </select>
      </div>

      {err && <p className="mt-6 border border-[#a4472f]/40 bg-[#a4472f]/5 p-4 text-sm text-[#a4472f]">{err}</p>}

      <div className="mt-6 border-t border-[#13372d]">
        <div className="hidden grid-cols-[2.2fr_1fr_1fr_1fr_1fr_1.4fr] gap-4 border-b border-[#e0d8c6] px-5 py-4 text-[10px] font-semibold uppercase tracking-[0.2em] text-[#6b7a70] lg:grid">
          {(tab === "users" ? ["User", "Role", "Status", "Joined", "Listings", ""] : ["Listing", "Agent", "Status", "Posted", "Price", ""]).map((h, i) => <span key={i}>{h}</span>)}
        </div>

        {tab === "users" && users.map((u) => (
          <div key={u.id} className="grid items-center gap-x-4 gap-y-2 border-b border-[#e0d8c6] px-5 py-6 lg:grid-cols-[2.2fr_1fr_1fr_1fr_1fr_1.4fr]">
            <div>
              <p className="serif text-[24px] leading-tight text-[#13372d]">{u.full_name || "Unnamed"}</p>
              <p className="text-[13px] text-[#6b7a70]">{u.phone || "No phone"}</p>
            </div>
            <span className="text-[15px]">{u.role === "agent" ? "Agent" : "Seeker"}</span>
            <Status s={userStatus(u)} />
            <span className="text-[15px]">{mon(u.created_at)}</span>
            <span className="text-[15px]">{u.role === "agent" ? activeBy[u.id] ?? 0 : 0}</span>
            <div className="flex flex-wrap justify-start gap-x-5 gap-y-2 lg:justify-end">
              {u.role === "agent" && <Link href={`/agent/${u.id}`} className={`${act} text-[#13372d]`}>View</Link>}
              {u.role === "agent" && <button onClick={() => toggleVerify(u.id, u.is_verified)} className={`${act} text-[#3d6b50]`}>{u.is_verified ? "Remove badge" : "Verify"}</button>}
              {u.role === "agent" && <button onClick={() => toggleSuspend(u.id, u.is_suspended)} className={`${act} text-[#a4472f]`}>{u.is_suspended ? "Restore" : "Suspend"}</button>}
            </div>
          </div>
        ))}

        {tab === "listings" && homes.map((l) => {
          const st = effStatus(l);
          return (
            <div key={l.id} className="grid items-center gap-x-4 gap-y-2 border-b border-[#e0d8c6] px-5 py-6 lg:grid-cols-[2.2fr_1fr_1fr_1fr_1fr_1.4fr]">
              <div>
                <p className="serif text-[24px] leading-tight text-[#13372d]">{l.title}</p>
                <p className="text-[13px] text-[#6b7a70]">{[l.address_note, l.area].filter(Boolean).join(", ")}</p>
              </div>
              <span className="text-[15px]">{l.profiles?.full_name ?? "Unknown"}</span>
              <Status s={st[0].toUpperCase() + st.slice(1)} />
              <span className="text-[15px]">{mon(l.created_at)}</span>
              <span className="text-[15px]">{naira(l.price_per_year)}</span>
              <div className="flex gap-x-5 lg:justify-end">
                <Link href={`/listing/${l.id}`} className={`${act} text-[#13372d]`}>View</Link>
                <button onClick={() => removeListing(l.id)} className={`${act} text-[#a4472f]`}>Remove</button>
              </div>
            </div>
          );
        })}

        {((tab === "users" && users.length === 0) || (tab === "listings" && homes.length === 0)) && <p className="py-12 text-[#6b7a70]">Nothing matches.</p>}
      </div>
    </>
  );
}

export default function UsersListings({ tab }: { tab: "users" | "listings" }) {
  return <AdminShell><Body tab={tab} /></AdminShell>;
}
