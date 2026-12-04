"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { Logo } from "@/components/light/Nav";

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

  return (
    <div className="abode-light grid min-h-screen place-items-center px-6">
      <form onSubmit={submit} className="w-full max-w-[480px] border border-[#e4dccb] bg-[#faf7ef] p-10">
        <div className="flex items-center gap-4">
          <Logo />
          <span className="border border-[#3d6b50] px-2 py-1 text-[10px] font-semibold uppercase tracking-[0.18em] text-[#3d6b50]">Admin</span>
        </div>
        <h1 className="serif mt-10 text-5xl leading-none text-[#13372d]">Admin <span className="acc">login</span></h1>
        <p className="mt-4 text-[16px] text-[#6b7a70]">Restricted area. Sign in with your admin account.</p>

        <label className="label mb-2 mt-9 block">Email</label>
        <input className="field h-14 w-full rounded-[3px] px-5" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
        <label className="label mb-2 mt-5 block">Password</label>
        <input className="field h-14 w-full rounded-[3px] px-5" type="password" required value={password} onChange={(e) => setPassword(e.target.value)} />

        <button disabled={busy} className="btn-dark mt-8 h-[60px] w-full rounded-[3px] disabled:opacity-60">{busy ? "Signing in..." : "Sign in"}</button>
        {msg && <p className="mt-5 text-sm text-[#a4472f]">{msg}</p>}
      </form>
    </div>
  );
}
