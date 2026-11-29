"use client";

import { useState } from "react";
import Link from "next/link";
import { KeyRound, Mail, ArrowRight, ArrowLeft } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import Shell from "@/components/Shell";

export default function Forgot() {
  const [email, setEmail] = useState("");
  const [msg, setMsg] = useState("");
  const [bad, setBad] = useState(false);
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMsg("");
    const { error } = await createClient().auth.resetPasswordForEmail(email, { redirectTo: `${window.location.origin}/reset-password` });
    setBusy(false);
    setBad(!!error);
    setMsg(error ? error.message : "If an account exists for that email, a reset link is on its way. Check your spam folder too.");
  }

  return (
    <Shell narrow>
      <div className="mt-10 rounded-3xl border border-white/10 bg-white/5 p-8 backdrop-blur-xl">
        <div className="mb-6 grid h-16 w-16 place-items-center rounded-2xl border border-[#19f5c0]/30 bg-[#19f5c0]/10"><KeyRound size={28} className="text-[#19f5c0]" /></div>
        <h1 className="text-3xl font-bold">Forgot password?</h1>
        <p className="mt-3 text-white/70">Enter the email on your Abode NG account and we will send you a link to reset your password.</p>
        <form onSubmit={submit} className="mt-6 space-y-4">
          <label className="block text-sm text-white/60">Email address
            <span className="mt-1 flex h-14 items-center gap-3 rounded-xl border border-white/10 bg-white/5 px-4">
              <Mail size={20} className="text-white/60" />
              <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Email Address" className="w-full bg-transparent text-white outline-none placeholder:text-white/50" />
            </span>
          </label>
          <button disabled={busy} className="flex h-14 w-full items-center justify-center gap-2 rounded-xl bg-[#19f5c0] text-lg font-semibold text-black disabled:opacity-60">{busy ? "Sending..." : "Send reset link"} {!busy && <ArrowRight size={20} />}</button>
          {msg && <p className={`text-sm ${bad ? "text-red-400" : "text-[#19f5c0]"}`}>{msg}</p>}
        </form>
        <Link href="/" className="mt-6 flex items-center justify-center gap-2 text-[#19f5c0]"><ArrowLeft size={16} /> Back to login</Link>
      </div>
    </Shell>
  );
}
