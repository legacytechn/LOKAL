"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { useMe } from "@/lib/useMe";

const USER_TIPS: Record<string, string> = {
  "/browse": "Filter by state, area, budget and bedrooms. Tap the heart on a home to save it.",
  "/saved": "Every home you save with the heart shows up here.",
  "/messages": "Your chats with agents live here. Each message shows Sent, then Seen once it is read.",
  "/profile": "Add a profile picture and update your details here.",
};
const AGENT_TIPS: Record<string, string> = {
  "/dashboard": "This is your dashboard. Add new listings and edit or remove existing ones.",
  "/messages": "Chats with house seekers live here. Your messages show Seen once they are read.",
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
    <div className="fixed inset-x-4 bottom-4 z-[90] mx-auto max-w-md border border-[#e4dccb] bg-[#faf7ef] p-5 text-[#1a2b24] shadow-2xl">
      <p className="text-[14px] leading-6 text-[#4a5a50]">{tip}</p>
      <button onClick={close} className="mt-4 bg-[#13372d] px-5 py-2 text-[11px] font-medium uppercase tracking-[0.18em] text-[#f3ede0]">Got it</button>
    </div>
  );
}
