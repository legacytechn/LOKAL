"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import Light from "@/components/light/Page";

export default function Reset() {
  const router = useRouter();
  const [session, setSession] = useState<"checking" | "yes" | "no">("checking");
  const [pw, setPw] = useState("");
  const [confirm, setConfirm] = useState("");
  const [show, setShow] = useState(false);
  const [msg, setMsg] = useState("");
  const [bad, setBad] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const supabase = createClient();
    supabase.auth.getSession().then(({ data }) => setSession(data.session ? "yes" : "no"));
    const { data: sub } = supabase.auth.onAuthStateChange((evt) => { if (evt === "PASSWORD_RECOVERY") setSession("yes"); });
    return () => sub.subscription.unsubscribe();
  }, []);

  const checks = [
    { ok: pw.length >= 8, t: "At least 8 characters" },
    { ok: /\d/.test(pw), t: "One number" },
    { ok: /[A-Z]/.test(pw), t: "One uppercase letter" },
  ];
  const score = checks.filter((c) => c.ok).length + (pw.length >= 12 ? 1 : 0);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setMsg("");
    setBad(true);
    if (!checks.every((c) => c.ok)) return setMsg("Your password does not meet all the requirements.");
    if (pw !== confirm) return setMsg("The two passwords do not match.");
    setBusy(true);
    const { error } = await createClient().auth.updateUser({ password: pw });
    setBusy(false);
    if (error) return setMsg(error.message);
    setBad(false);
    setMsg("Password updated. Taking you to Abode NG...");
    setTimeout(() => router.push("/login"), 1500);
  }

  return (
    <Light>
      <div className="mx-auto w-full max-w-[540px] px-6 pb-32 pt-10">
        <div className="mb-12 grid h-[84px] w-[84px] place-items-center rounded-full border border-[#13372d] text-[26px] text-[#13372d]">✦</div>
        <h1 className="serif text-5xl leading-[1.1] text-[#13372d] md:text-6xl">
          Set a new <span className="acc">password</span>
        </h1>

        {session === "checking" && <p className="mt-6 text-[#6b7a70]">Checking your link...</p>}
        {session === "no" && (
          <p className="mt-6 leading-7 text-[#6b7a70]">
            This reset link is invalid or has expired. <Link href="/forgot-password" className="border-b border-[#13372d] text-[#13372d]">Request a new one</Link>.
          </p>
        )}

        {session === "yes" && (
          <form onSubmit={submit} className="mt-6">
            <p className="text-[17px] leading-8 text-[#6b7a70]">Choose a strong password you have not used before.</p>

            <label className="label mb-3 mt-9 block">New password</label>
            <div className="relative">
              <input
                className="field h-14 w-full rounded-[3px] px-5 pr-20"
                type={show ? "text" : "password"}
                value={pw}
                onChange={(e) => setPw(e.target.value)}
              />
              <button type="button" onClick={() => setShow(!show)} className="label absolute right-5 top-1/2 -translate-y-1/2">
                {show ? "Hide" : "Show"}
              </button>
            </div>
            <div className="mt-3 grid grid-cols-4 gap-3">
              {[1, 2, 3, 4].map((n) => (
                <span key={n} className={`h-[3px] ${score >= n ? "bg-[#13372d]" : "bg-[#d9d3c3]"}`} />
              ))}
            </div>

            <label className="label mb-3 mt-8 block">Confirm password</label>
            <input
              className="field h-14 w-full rounded-[3px] px-5"
              type={show ? "text" : "password"}
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
            />

            <ul className="mt-7 space-y-3 text-[15px]">
              {checks.map((c) => (
                <li key={c.t} className={`flex items-center gap-3 ${c.ok ? "text-[#3d6b50]" : "text-[#6b7a70]"}`}>
                  <span className={`h-2 w-2 rounded-full ${c.ok ? "bg-[#3d6b50]" : "border border-[#a9b3ab]"}`} />
                  {c.t}
                </li>
              ))}
            </ul>

            <button disabled={busy} className="btn-dark mt-9 h-[60px] w-full rounded-[3px] disabled:opacity-60">
              {busy ? "Saving..." : "Reset password"}
            </button>
            {msg && <p className={`mt-5 text-sm leading-6 ${bad ? "text-[#a4472f]" : "text-[#3d6b50]"}`}>{msg}</p>}
          </form>
        )}

        <Link href="/login" className="mt-9 flex items-center justify-center gap-2 text-[13px] tracking-[0.08em] text-[#13372d]">
          <ArrowLeft size={14} />
          <span className="border-b border-[#13372d]">Back to login</span>
        </Link>
      </div>
    </Light>
  );
}
