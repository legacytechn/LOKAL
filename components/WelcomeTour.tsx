"use client";

import { useEffect, useState } from "react";
import { useMe } from "@/lib/useMe";

const USER_STEPS = [
  { t: "Welcome to Abode NG", d: "Find verified homes with the total move-in cost shown upfront. Here is a quick look around." },
  { t: "Home", d: "Browse homes by state, area, budget and bedrooms. Tap any home to see photos, fees and the agent." },
  { t: "Saved", d: "Tap the heart on any home to save it, then find all your favourites here." },
  { t: "Messages", d: "Chat with agents inside the app. You will see blue ticks once they have read your message." },
  { t: "Profile", d: "Add a profile picture and update your details here." },
];

const AGENT_STEPS = [
  { t: "Welcome to Abode NG", d: "List your properties and reach house seekers. Here is a quick look around." },
  { t: "Home", d: "This is your dashboard. Add new listings, edit them and mark them taken." },
  { t: "Messages", d: "Chat with house seekers inside the app. Blue ticks show when your message was read." },
  { t: "Profile", d: "Add a profile picture, and get verified to earn the Verified badge on your listings." },
];

export default function WelcomeTour() {
  const { ready, me } = useMe();
  const [open, setOpen] = useState(false);
  const [i, setI] = useState(0);

  useEffect(() => {
    if (!ready || !me || me.is_admin || me.onboarded === false) return;
    try {
      if (!localStorage.getItem("abode-tour-" + me.id)) setOpen(true);
    } catch {}
  }, [ready, me]);

  if (!open || !me) return null;
  const steps = me.role === "agent" ? AGENT_STEPS : USER_STEPS;
  const last = i === steps.length - 1;

  const close = () => {
    try { localStorage.setItem("abode-tour-" + me.id, "1"); } catch {}
    setOpen(false);
  };

  return (
    <div className="fixed inset-0 z-[100] grid place-items-center bg-black/70 p-4">
      <div className="w-full max-w-sm rounded-2xl border border-white/10 bg-[#0d1a19] p-6 text-white">
        <p className="text-xs text-[#19f5c0]">{i + 1} of {steps.length}</p>
        <h2 className="mt-2 text-2xl font-bold">{steps[i].t}</h2>
        <p className="mt-3 text-white/70">{steps[i].d}</p>
        <div className="mt-6 flex items-center justify-between">
          <button onClick={close} className="text-sm text-white/50 hover:text-white">Skip</button>
          <button onClick={() => (last ? close() : setI(i + 1))} className="rounded-lg bg-[#19f5c0] px-5 py-2 font-semibold text-black">
            {last ? "Get started" : "Next"}
          </button>
        </div>
      </div>
    </div>
  );
}
