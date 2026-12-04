"use client";

import { useCallback, useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import AdminShell from "@/components/AdminShell";

const when = (d: string) => new Date(d).toLocaleDateString("en-NG", { day: "numeric", month: "short", year: "numeric" });

function Messages() {
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState("");

  const load = useCallback(async () => {
    const { data, error } = await createClient().from("contact_messages").select("*").order("created_at", { ascending: false });
    setErr(error?.message ?? "");
    setItems(data ?? []);
    setLoading(false);
  }, []);
  useEffect(() => { load(); }, [load]);

  async function del(id: string) {
    const { error } = await createClient().from("contact_messages").delete().eq("id", id);
    if (error) setErr(error.message); else load();
  }

  return (
    <>
      <p className="eyebrow mb-5">Admin</p>
      <h1 className="serif text-5xl leading-none text-[#13372d] md:text-7xl">Contact <span className="acc">messages</span></h1>
      <p className="mb-12 mt-6 text-[17px] text-[#6b7a70]">{loading ? "Loading..." : `${items.length} message${items.length === 1 ? "" : "s"}.`}</p>
      {err && <p className="mb-6 border border-[#a4472f]/40 bg-[#a4472f]/5 p-4 text-sm text-[#a4472f]">{err}</p>}
      <div className="border-t border-[#13372d]">
        {!loading && items.length === 0 && <p className="py-12 text-[#6b7a70]">No messages yet.</p>}
        {items.map((m) => (
          <div key={m.id} className="border-b border-[#e0d8c6] py-7">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="serif text-[26px] text-[#13372d]">{m.full_name}</p>
                <p className="mt-1 text-[14px] text-[#6b7a70]">{m.topic || "No topic"} · {when(m.created_at)}</p>
                <p className="text-[14px] text-[#6b7a70]"><a href={`mailto:${m.email}`} className="border-b border-[#13372d] text-[#13372d]">{m.email}</a>{m.phone && ` · ${m.phone}`}</p>
              </div>
              <button onClick={() => del(m.id)} className="h-11 rounded-[2px] border border-[#13372d] px-6 text-[11px] font-medium uppercase tracking-[0.16em] text-[#13372d]">Delete</button>
            </div>
            <p className="mt-4 max-w-3xl whitespace-pre-line text-[16px] leading-7 text-[#3f4f46]">{m.message}</p>
          </div>
        ))}
      </div>
    </>
  );
}

export default function Page() {
  return <AdminShell><Messages /></AdminShell>;
}
