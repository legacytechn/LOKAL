"use client";
import { siteUrl } from "@/lib/site";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Mail, ArrowLeft } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import Light from "@/components/light/Page";

function Content() {
  const email = useSearchParams().get("email") ?? "";
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);

  async function resend() {
    if (!email) return;
    setBusy(true);
    setMsg("");
    const { error } = await createClient().auth.resend({ type: "signup", email, options: { emailRedirectTo: `${siteUrl()}/login` } });
    setBusy(false);
    setMsg(error ? error.message : "Email sent again. Check your inbox and spam folder.");
  }

  return (
    <div className="mx-auto w-full max-w-[540px] px-6 pb-32 pt-20">
      <div className="mb-14 grid h-[84px] w-[84px] place-items-center rounded-full border border-[#13372d]">
        <Mail size={26} strokeWidth={1.4} className="text-[#13372d]" />
      </div>
      <h1 className="serif text-5xl leading-[1.1] text-[#13372d] md:text-6xl">
        Check your <span className="acc">email</span>
      </h1>
      <p className="mt-6 text-[17px] leading-8 text-[#6b7a70]">
        We sent a confirmation link to <span className="font-medium text-[#13372d]">{email || "your email address"}</span>. Click the link to activate your Abode NG account.
      </p>
      <p className="mt-3 text-[14px] text-[#6b7a70]">Can't find it? Check your spam folder.</p>

      <button onClick={resend} disabled={busy || !email} className="btn-dark mt-10 h-[60px] w-full rounded-[3px] disabled:opacity-60">
        {busy ? "Sending..." : "Resend email"}
      </button>
      {msg && <p className="mt-5 text-sm leading-6 text-[#3d6b50]">{msg}</p>}

      <Link href="/login" className="mt-9 flex items-center justify-center gap-2 text-[13px] tracking-[0.08em] text-[#13372d]">
        <ArrowLeft size={14} />
        <span className="border-b border-[#13372d]">Back to login</span>
      </Link>
    </div>
  );
}

export default function CheckEmailPage() {
  return (
    <Light>
      <Suspense fallback={null}>
        <Content />
      </Suspense>
    </Light>
  );
}
