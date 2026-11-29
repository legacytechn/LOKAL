"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Mail, ArrowLeft } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import Navbar from "@/components/Navbar";

function Content() {
  const email = useSearchParams().get("email") ?? "";
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);

  async function resend() {
    if (!email) return;
    setBusy(true);
    setMsg("");
    const { error } = await createClient().auth.resend({ type: "signup", email });
    setBusy(false);
    setMsg(error ? error.message : "Email sent again. Check your inbox and spam folder.");
  }

  return (
    <div className="mx-auto mt-10 max-w-lg rounded-3xl border border-white/10 bg-white/5 p-8 backdrop-blur-xl">
      <div className="mb-6 grid h-16 w-16 place-items-center rounded-2xl border border-[#19f5c0]/30 bg-[#19f5c0]/10">
        <Mail size={30} className="text-[#19f5c0]" />
      </div>
      <h1 className="text-3xl font-bold">Check your email</h1>
      <p className="mt-3 text-white/70">
        We sent a confirmation link to{" "}
        <span className="font-semibold text-[#19f5c0]">{email || "your email address"}</span>.
        Click the link to activate your Abode NG account.
      </p>
      <p className="mt-3 text-sm text-white/50">Can't find it? Check your spam folder.</p>

      <button
        onClick={resend}
        disabled={busy || !email}
        className="mt-6 h-14 w-full rounded-xl bg-[#19f5c0] text-lg font-semibold text-black disabled:opacity-60"
      >
        {busy ? "Sending..." : "Resend email"}
      </button>
      {msg && <p className="mt-3 text-sm text-[#19f5c0]">{msg}</p>}

      <Link href="/" className="mt-6 flex items-center justify-center gap-2 text-[#19f5c0]">
        <ArrowLeft size={16} /> Back to login
      </Link>
    </div>
  );
}

export default function CheckEmailPage() {
  return (
    <div className="min-h-screen bg-[#04100f] text-white" style={{ backgroundImage: "radial-gradient(60% 40% at 0% 0%, rgba(25,245,192,0.14), transparent)" }}>
      <Navbar />
      <main className="px-6">
        <Suspense fallback={null}>
          <Content />
        </Suspense>
      </main>
    </div>
  );
}
