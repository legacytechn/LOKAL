"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Lock, Eye, EyeOff, Check, ArrowLeft } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import Shell from "@/components/Shell";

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
    setTimeout(() => router.push("/"), 1500);
  }

  const box = "flex h-14 items-center gap-3 rounded-xl border border-white/10 bg-white/5 px-4";
  const inp = "w-full bg-transparent text-white outline-none placeholder:text-white/50";

  return (
    <Shell narrow>
      <div className="mt-10 rounded-3xl border border-white/10 bg-white/5 p-8 backdrop-blur-xl">
        <div className="mb-6 grid h-16 w-16 place-items-center rounded-2xl border border-[#19f5c0]/30 bg-[#19f5c0]/10"><Lock size={28} className="text-[#19f5c0]" /></div>
        <h1 className="text-3xl font-bold">Set a new password</h1>

        {session === "checking" && <p className="mt-4 text-white/60">Checking your link...</p>}
        {session === "no" && (
          <p className="mt-4 text-white/70">This reset link is invalid or has expired. <Link href="/forgot-password" className="text-[#19f5c0]">Request a new one</Link>.</p>
        )}

        {session === "yes" && (
          <form onSubmit={submit} className="mt-4 space-y-4">
            <p className="text-white/70">Choose a strong password you have not used on Abode NG before.</p>
            <div>
              <label className="mb-1 block text-sm text-white/60">New password</label>
              <div className={box}>
                <Lock size={20} className="text-white/60" />
                <input className={inp} type={show ? "text" : "password"} value={pw} onChange={(e) => setPw(e.target.value)} />
                <button type="button" onClick={() => setShow(!show)} className="text-white/60">{show ? <EyeOff size={20} /> : <Eye size={20} />}</button>
              </div>
              <div className="mt-3 flex gap-2">
                {[1, 2, 3, 4].map((n) => <span key={n} className={`h-1 flex-1 rounded-full ${score >= n ? "bg-[#19f5c0]" : "bg-white/10"}`} />)}
              </div>
            </div>
            <div>
              <label className="mb-1 block text-sm text-white/60">Confirm new password</label>
              <div className={box}>
                <Lock size={20} className="text-white/60" />
                <input className={inp} type={show ? "text" : "password"} value={confirm} onChange={(e) => setConfirm(e.target.value)} />
              </div>
            </div>
            <ul className="space-y-1 text-sm">
              {checks.map((c) => <li key={c.t} className={`flex items-center gap-2 ${c.ok ? "text-[#19f5c0]" : "text-white/50"}`}><Check size={14} />{c.t}</li>)}
            </ul>
            <button disabled={busy} className="h-14 w-full rounded-xl bg-[#19f5c0] text-lg font-semibold text-black disabled:opacity-60">{busy ? "Saving..." : "Reset password"}</button>
            {msg && <p className={`text-sm ${bad ? "text-red-400" : "text-[#19f5c0]"}`}>{msg}</p>}
          </form>
        )}
        <Link href="/" className="mt-6 flex items-center justify-center gap-2 text-[#19f5c0]"><ArrowLeft size={16} /> Back to login</Link>
      </div>
    </Shell>
  );
}
