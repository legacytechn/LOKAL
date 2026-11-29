"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { useMe } from "@/lib/useMe";

const USER_TIPS: Record<string, string> = {
  "/browse": "Filter by state, area, budget and bedrooms. Tap the heart on a home to save it.",
  "/saved": "Every home you save with the heart shows up here.",
  "/messages": "Your chats with agents live here. One tick means sent, blue double ticks mean read.",
  "/profile": "Add a profile picture and update your details here.",
};
const AGENT_TIPS: Record<string, string> = {
  "/dashboard": "This is your dashboard. Add new listings and edit or remove existing ones.",
  "/messages": "Chats with house seekers live here. Blue double ticks mean your message was read.",
  "/profile": "Add a profile picture here, and get verified to earn the Verified badge.",
};

export default function PageTip() {
  const { ready, me } = useMe();
  const path = usePathname();
  const [tip, setTip] = useState("");

  useEffect(() => {
    setTip("");
    if (!ready || !me || me.is_admin) return;
    try {
      if (!localStorage.getItem("abode-tour-" + me.id)) return;
      const key = "abode-tip-" + me.id + "-" + path;
      if (localStorage.getItem(key)) return;
      const t = (me.role === "agent" ? AGENT_TIPS : USER_TIPS)[path];
      if (t) setTip(t);
    } catch {}
  }, [ready, me, path]);

  if (!tip || !me) return null;

  const close = () => {
    try { localStorage.setItem("abode-tip-" + me.id + "-" + path, "1"); } catch {}
    setTip("");
  };

  return (
    <div className="fixed inset-x-4 bottom-4 z-[90] mx-auto max-w-md rounded-2xl border border-[#19f5c0]/40 bg-[#0d1a19] p-4 text-white shadow-2xl">
      <p className="text-sm text-white/80">{tip}</p>
      <button onClick={close} className="mt-3 rounded-lg bg-[#19f5c0] px-4 py-1.5 text-sm font-semibold text-black">Got it</button>
    </div>
  );
}
