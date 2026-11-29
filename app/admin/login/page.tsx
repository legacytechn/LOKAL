"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Mail, Lock } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

export default function AdminLogin() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMsg("");
    const supabase = createClient();
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error || !data.user) { setBusy(false); return setMsg(error?.message ?? "Login failed."); }
    const { data: p } = await supabase.from("profiles").select("is_admin").eq("id", data.user.id).single();
    if (!p?.is_admin) {
      await supabase.auth.signOut();
      setBusy(false);
      return setMsg("This account does not have admin access.");
    }
    router.push("/admin");
  }

  const box = "flex h-14 items-center gap-3 rounded-xl border border-white/10 bg-white/5 px-4";
  const inp = "w-full bg-transparent text-white outline-none placeholder:text-white/50";

  return (
    <div className="grid min-h-screen place-items-center bg-[#04100f] px-6 text-white">
      <form onSubmit={submit} className="w-full max-w-md space-y-4 rounded-3xl border border-white/10 bg-white/5 p-8">
        <p className="text-2xl font-extrabold tracking-widest">Abode NG <span className="ml-2 rounded-md bg-[#19f5c0] px-2 py-0.5 text-xs font-semibold tracking-normal text-black">ADMIN</span></p>
        <p className="text-white/60">Restricted area. Sign in with your admin account.</p>
        <div className={box}><Mail size={20} className="text-white/60" /><input className={inp} type="email" required placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} /></div>
        <div className={box}><Lock size={20} className="text-white/60" /><input className={inp} type="password" required placeholder="Password" value={password} onChange={(e) => setPassword(e.target.value)} /></div>
        <button disabled={busy} className="h-14 w-full rounded-xl bg-[#19f5c0] text-lg font-semibold text-black disabled:opacity-60">{busy ? "Signing in..." : "Sign in"}</button>
        {msg && <p className="text-sm text-red-400">{msg}</p>}
      </form>
    </div>
  );
}
