"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { useMe, refreshMe } from "@/lib/useMe";

export default function GoogleOnboarding() {
  const { ready, me } = useMe();
  const router = useRouter();
  const [role, setRole] = useState<"user" | "agent">("user");
  const [phone, setPhone] = useState("");
  const [agreed, setAgreed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [pending, setPending] = useState(false);

  useEffect(() => {
    try {
      const r = localStorage.getItem("abode-google-role");
      if (r) { setPending(true); if (r === "agent") setRole("agent"); }
    } catch {}
  }, []);

  // existing accounts signing in with Google go straight to their home
  useEffect(() => {
    if (!pending || !ready || !me || me.onboarded === false) return;
    try { localStorage.removeItem("abode-google-role"); } catch {}
    setPending(false);
    router.replace(me.role === "agent" ? "/dashboard" : "/browse");
  }, [pending, ready, me, router]);

  if (!ready || !me || me.onboarded !== false) return null;
  const uid = me.id;

  const confirm = async () => {
    if (!agreed) return setErr("Please agree to the Terms of Service and Privacy Policy.");
    setBusy(true);
    setErr("");
    const supabase = createClient();
    const { error } = await supabase.rpc("complete_onboarding", { new_role: role });
    if (error) { setBusy(false); return setErr(error.message); }
    if (phone.trim()) await supabase.from("profiles").update({ phone: phone.trim() }).eq("id", uid);
    try { localStorage.removeItem("abode-google-role"); } catch {}
    await refreshMe();
    router.replace(role === "agent" ? "/dashboard" : "/browse");
  };

  const opt = (v: "user" | "agent", t: string, d: string) => (
    <button type="button" onClick={() => setRole(v)} className={`w-full rounded-xl border p-4 text-left ${role === v ? "border-[#19f5c0] bg-[#19f5c0]/10" : "border-white/15"}`}>
      <p className="font-semibold">{t}</p>
      <p className="text-sm text-white/60">{d}</p>
    </button>
  );

  return (
    <div className="fixed inset-0 z-[110] grid place-items-center bg-black/80 p-4">
      <div className="w-full max-w-sm rounded-2xl border border-white/10 bg-[#0d1a19] p-6 text-white">
        <h2 className="text-2xl font-bold">Welcome to Abode NG</h2>
        <p className="mt-2 text-white/70">What would you like to register as?</p>
        <div className="mt-4 space-y-3">
          {opt("user", "House seeker", "Find homes to rent or buy")}
          {opt("agent", "Agent", "List properties and reach seekers")}
        </div>
        {role === "agent" && (
          <input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="Phone number (optional, add later in Profile)" className="mt-4 h-12 w-full rounded-xl border border-white/15 bg-transparent px-4" />
        )}
        <label className="mt-4 flex items-start gap-2 text-sm text-white/70">
          <input type="checkbox" checked={agreed} onChange={(e) => setAgreed(e.target.checked)} className="mt-1" />
          <span>I agree to the <a href="/terms" target="_blank" className="text-[#19f5c0]">Terms of Service</a> and <a href="/privacy" target="_blank" className="text-[#19f5c0]">Privacy Policy</a></span>
        </label>
        {err && <p className="mt-3 text-sm text-red-400">{err}</p>}
        <button disabled={busy} onClick={confirm} className="mt-5 h-12 w-full rounded-xl bg-[#19f5c0] font-semibold text-black disabled:opacity-60">
          {busy ? "Saving..." : "Confirm and continue"}
        </button>
      </div>
    </div>
  );
}
