"use client";

import { useState } from "react";
import { Mail, Phone, MapPin, Clock, ArrowRight } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import Shell from "@/components/Shell";

// Replace these with your real contact details
const INFO = [
  { icon: Mail, label: "Email", value: "abodengafrika@gmail.com" },
  { icon: Phone, label: "Call or WhatsApp", value: "+234 901 977 2760" },
  { icon: MapPin, label: "Office", value: "Kaduna, Nigeria" },
  { icon: Clock, label: "Hours", value: "Mon to Fri, 9am to 6pm WAT" },
];
const TOPICS = ["Question about a listing", "Report a problem", "I am an agent and need help", "Feedback", "Something else"];

const field = "w-full rounded-xl border border-white/10 bg-[#0d1a19] px-4 py-3 text-white outline-none placeholder:text-white/40 focus:border-[#19f5c0]";
const lbl = "mb-1 block text-sm text-white/60";

export default function Contact() {
  const [f, setF] = useState({ full_name: "", email: "", phone: "", topic: "", message: "" });
  const [msg, setMsg] = useState("");
  const [bad, setBad] = useState(false);
  const [busy, setBusy] = useState(false);
  const set = (k: string, v: string) => setF((p) => ({ ...p, [k]: v }));

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMsg("");
    const { error } = await createClient().from("contact_messages").insert(f);
    setBusy(false);
    setBad(!!error);
    setMsg(error ? error.message : "Message sent. We will reply within one business day.");
    if (!error) setF({ full_name: "", email: "", phone: "", topic: "", message: "" });
  }

  return (
    <Shell>
      <h1 className="text-5xl font-extrabold">Get in <span className="text-[#19f5c0]">touch</span></h1>
      <p className="mt-3 max-w-2xl text-white/60">Questions, feedback or a problem with a listing? Send us a message and we will reply within one business day.</p>

      <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_380px]">
        <form onSubmit={submit} className="space-y-4 rounded-3xl border border-white/10 bg-white/5 p-6 sm:p-8">
          <div className="grid gap-4 sm:grid-cols-2">
            <div><label className={lbl}>Full name</label><input className={field} required value={f.full_name} onChange={(e) => set("full_name", e.target.value)} /></div>
            <div><label className={lbl}>Email</label><input className={field} type="email" required value={f.email} onChange={(e) => set("email", e.target.value)} /></div>
            <div><label className={lbl}>Phone</label><input className={field} type="tel" value={f.phone} onChange={(e) => set("phone", e.target.value)} /></div>
            <div>
              <label className={lbl}>Topic</label>
              <select className={field} value={f.topic} onChange={(e) => set("topic", e.target.value)}>
                <option value="">I need help with...</option>
                {TOPICS.map((t) => <option key={t}>{t}</option>)}
              </select>
            </div>
          </div>
          <div><label className={lbl}>Message</label><textarea className={field} rows={6} required placeholder="How can we help?" value={f.message} onChange={(e) => set("message", e.target.value)} /></div>
          <button disabled={busy} className="flex h-14 w-full items-center justify-center gap-2 rounded-xl bg-[#19f5c0] text-lg font-semibold text-black disabled:opacity-60">{busy ? "Sending..." : "Send message"} {!busy && <ArrowRight size={20} />}</button>
          {msg && <p className={`text-sm ${bad ? "text-red-400" : "text-[#19f5c0]"}`}>{msg}</p>}
        </form>

        <aside className="space-y-4">
          {INFO.map(({ icon: Icon, label, value }) => (
            <div key={label} className="flex items-center gap-4 rounded-2xl border border-white/10 bg-white/5 p-5">
              <div className="grid h-12 w-12 shrink-0 place-items-center rounded-xl border border-[#19f5c0]/30 bg-[#19f5c0]/10"><Icon size={20} className="text-[#19f5c0]" /></div>
              <div><p className="text-sm text-white/60">{label}</p><p className="font-semibold">{value}</p></div>
            </div>
          ))}
          <div className="rounded-2xl border border-white/10 bg-white/5 p-5 text-sm text-white/70">
            Looking for quick answers? Visit the <a href="/help" className="font-semibold text-[#19f5c0]">Help centre</a> for FAQs and scam tips.
          </div>
        </aside>
      </div>
    </Shell>
  );
}
