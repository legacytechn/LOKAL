"use client";
import { siteUrl } from "@/lib/site";

import { useState } from "react";
import Link from "next/link";
import { KeyRound, ArrowRight, ArrowLeft } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import Light from "@/components/light/Page";

export default function Forgot() {
  const [email, setEmail] = useState("");
  const [msg, setMsg] = useState("");
  const [bad, setBad] = useState(false);
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMsg("");
    const { error } = await createClient().auth.resetPasswordForEmail(email, { redirectTo: `${siteUrl()}/reset-password` });
    setBusy(false);
    setBad(!!error);
    setMsg(error ? error.message : "If an account exists for that email, a reset link is on its way. Check your spam folder too.");
  }

  return (
    <Light>
      <div className="mx-auto w-full max-w-[540px] px-6 pb-32 pt-20">
        <div className="mb-14 grid h-[84px] w-[84px] place-items-center rounded-full border border-[#13372d]">
          <KeyRound size={26} strokeWidth={1.4} className="text-[#13372d]" />
        </div>
        <h1 className="serif text-5xl leading-[1.1] text-[#13372d] md:text-6xl">
          Forgot your <span className="acc">password?</span>
        </h1>
        <p className="mt-6 text-[17px] leading-8 text-[#6b7a70]">
          Enter the email on your account and we will send you a link to reset it.
        </p>

        <form onSubmit={submit} className="mt-10">
          <label className="label mb-3 block">Email address</label>
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="name@example.com"
            className="field h-14 w-full rounded-[3px] px-5 placeholder:text-[#8a958d]"
          />
          <button disabled={busy} className="btn-dark mt-5 flex h-[60px] w-full items-center justify-center gap-3 rounded-[3px] disabled:opacity-60">
            {busy ? "Sending..." : "Send reset link"} {!busy && <ArrowRight size={14} />}
          </button>
          {msg && <p className={`mt-5 text-sm leading-6 ${bad ? "text-[#a4472f]" : "text-[#3d6b50]"}`}>{msg}</p>}
        </form>

        <Link href="/login" className="mt-9 flex items-center justify-center gap-2 text-[13px] tracking-[0.08em] text-[#13372d]">
          <ArrowLeft size={14} />
          <span className="border-b border-[#13372d]">Back to login</span>
        </Link>
      </div>
    </Light>
  );
}
