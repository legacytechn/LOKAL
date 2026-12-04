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
    <button type="button" onClick={() => setRole(v)} className={`w-full border bg-[#faf7ef] p-5 text-left ${role === v ? "border-2 border-[#13372d]" : "border-[#e4dccb]"}`}>
      <p className="serif text-[22px] text-[#13372d]">{t}</p>
      <p className="mt-1 text-[14px] text-[#6b7a70]">{d}</p>
    </button>
  );

  return (
    <div className="abode-light fixed inset-0 z-[110] grid place-items-center overflow-auto p-4" style={{ background: "rgba(19,55,45,0.7)" }}>
      <div className="w-full max-w-md border border-[#e4dccb] bg-[#f3ede0] p-8 shadow-2xl">
        <h2 className="serif text-[38px] leading-tight text-[#13372d]">Welcome to <span className="acc">Abode NG</span></h2>
        <p className="mt-3 text-[16px] text-[#6b7a70]">What would you like to register as?</p>
        <div className="mt-6 space-y-3">
          {opt("user", "House seeker", "Find homes to rent or buy")}
          {opt("agent", "Agent", "List properties and reach seekers")}
        </div>
        {role === "agent" && (
          <input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="Phone number (optional, add later in Account)" className="field mt-4 h-14 w-full rounded-[3px] px-5 placeholder:text-[#8a958d]" />
        )}
        <label className="mt-6 flex items-start gap-3 text-[14px] leading-6 text-[#4a5a50]">
          <input type="checkbox" checked={agreed} onChange={(e) => setAgreed(e.target.checked)} className="mt-1 h-4 w-4 accent-[#13372d]" />
          <span>I agree to the <a href="/terms" target="_blank" className="border-b border-[#13372d] text-[#13372d]">Terms of Service</a> and <a href="/privacy" target="_blank" className="border-b border-[#13372d] text-[#13372d]">Privacy Policy</a></span>
        </label>
        {err && <p className="mt-4 text-sm text-[#a4472f]">{err}</p>}
        <button disabled={busy} onClick={confirm} className="btn-dark mt-6 h-[60px] w-full rounded-[3px] disabled:opacity-60">
          {busy ? "Saving..." : "Confirm and continue"}
        </button>
      </div>
    </div>
  );
}
