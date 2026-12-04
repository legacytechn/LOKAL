"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight, ChevronDown } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import Light from "@/components/light/Page";

const INFO: { label: string; value: string; href?: string }[] = [
  { label: "Email", value: "abodengafrika@gmail.com", href: "mailto:abodengafrika@gmail.com" },
  { label: "Call or WhatsApp", value: "+234 901 977 2760", href: "tel:+2349019772760" },
  { label: "Office", value: "Kaduna, Nigeria" },
  { label: "Hours", value: "Mon to Fri, 9am to 6pm WAT" },
];
const TOPICS = ["Question about a listing", "Report a problem", "I am an agent and need help", "Feedback", "Something else"];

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
    <Light>
      <div className="wrap grid gap-14 pb-28 pt-6 lg:grid-cols-[1fr_440px] lg:gap-20">
        <div>
          <p className="eyebrow mb-5">Contact</p>
          <h1 className="serif text-6xl leading-none text-[#13372d] md:text-8xl">
            Get in <span className="acc">touch.</span>
          </h1>
          <p className="mt-8 max-w-md text-[17px] leading-8 text-[#6b7a70]">
            Questions, feedback or a problem with a listing? Send us a message and we will reply within one business day.
          </p>

          <form onSubmit={submit} className="mt-12 space-y-5">
            <div className="grid gap-5 sm:grid-cols-2">
              <div>
                <label className="label mb-2 block">Full name</label>
                <input className="field h-14 w-full rounded-[3px] px-5 placeholder:text-[#8a958d]" placeholder="Full name" required value={f.full_name} onChange={(e) => set("full_name", e.target.value)} />
              </div>
              <div>
                <label className="label mb-2 block">Email address</label>
                <input className="field h-14 w-full rounded-[3px] px-5 placeholder:text-[#8a958d]" type="email" placeholder="name@example.com" required value={f.email} onChange={(e) => set("email", e.target.value)} />
              </div>
              <div>
                <label className="label mb-2 block">Phone number</label>
                <input className="field h-14 w-full rounded-[3px] px-5 placeholder:text-[#8a958d]" type="tel" placeholder="+234" value={f.phone} onChange={(e) => set("phone", e.target.value)} />
              </div>
              <div>
                <label className="label mb-2 block">Topic</label>
                <div className="relative">
                  <select
                    className={`field h-14 w-full appearance-none rounded-[3px] px-5 pr-12 ${f.topic ? "" : "text-[#8a958d]"}`}
                    value={f.topic}
                    onChange={(e) => set("topic", e.target.value)}
                  >
                    <option value="">Choose a topic</option>
                    {TOPICS.map((t) => <option key={t} value={t}>{t}</option>)}
                  </select>
                  <ChevronDown size={16} className="pointer-events-none absolute right-5 top-1/2 -translate-y-1/2 text-[#6b7a70]" />
                </div>
              </div>
            </div>

            <div>
              <label className="label mb-2 block">Message</label>
              <textarea className="field w-full rounded-[3px] px-5 py-4 placeholder:text-[#8a958d]" rows={6} placeholder="How can we help?" required value={f.message} onChange={(e) => set("message", e.target.value)} />
            </div>

            <button disabled={busy} className="btn-dark inline-flex h-[60px] items-center gap-3 rounded-[3px] px-10 disabled:opacity-60">
              {busy ? "Sending..." : "Send message"} {!busy && <ArrowRight size={14} />}
            </button>

            {msg && <p className={`text-sm ${bad ? "text-[#a4472f]" : "text-[#3d6b50]"}`}>{msg}</p>}
          </form>
        </div>

        <aside className="lg:mt-[150px] lg:self-start">
          <div className="border-t border-[#13372d]">
            {INFO.map(({ label, value, href }) => (
              <div key={label} className="border-b border-[#e0d8c6] py-8 first:pt-10">
                <p className="label mb-3">{label}</p>
                {href ? (
                  <a href={href} className="serif break-words text-[28px] leading-tight text-[#13372d]">{value}</a>
                ) : (
                  <p className="serif text-[28px] leading-tight text-[#13372d]">{value}</p>
                )}
              </div>
            ))}
          </div>
          <p className="mt-8 text-[14px] leading-7 text-[#6b7a70]">
            Looking for quick answers? Visit the <Link href="/help" className="border-b border-[#13372d] text-[#13372d]">Help centre</Link> for FAQs and scam tips.
          </p>
        </aside>
      </div>
    </Light>
  );
}
