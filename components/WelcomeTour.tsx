"use client";

import { useEffect, useState } from "react";
import { useMe } from "@/lib/useMe";

const USER_STEPS = [
  { t: "Welcome to Abode NG", d: "Find verified homes with the total move-in cost shown upfront. Here is a quick look around." },
  { t: "Browse", d: "Browse homes by state, area, budget and bedrooms. Tap any home to see photos, fees and the agent." },
  { t: "Saved", d: "Tap the heart on any home to save it, then find all your favourites here." },
  { t: "Messages", d: "Chat with agents inside the app. Each message shows Sent, then Seen once it has been read." },
  { t: "Account", d: "Add a profile picture and update your details here." },
];

const AGENT_STEPS = [
  { t: "Welcome to Abode NG", d: "List your properties and reach house seekers. Here is a quick look around." },
  { t: "Dashboard", d: "This is your dashboard. Add new listings, edit them and mark them taken." },
  { t: "Messages", d: "Chat with house seekers inside the app. Your messages show Seen once they have been read." },
  { t: "Account", d: "Add a profile picture, and get verified to earn the Verified badge on your listings." },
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
    <div className="abode-light fixed inset-0 z-[100] grid place-items-center bg-[#13372d]/60 p-4" style={{ background: "rgba(19,55,45,0.6)" }}>
      <div className="w-full max-w-md border border-[#e4dccb] bg-[#faf7ef] p-8 shadow-2xl">
        <p className="eyebrow">{i + 1} of {steps.length}</p>
        <h2 className="serif mt-4 text-[38px] leading-tight text-[#13372d]">{steps[i].t}</h2>
        <p className="mt-4 text-[16px] leading-7 text-[#4a5a50]">{steps[i].d}</p>
        <div className="mt-8 flex items-center justify-between">
          <button onClick={close} className="label border-b border-[#6b7a70] pb-0.5">Skip</button>
          <button onClick={() => (last ? close() : setI(i + 1))} className="btn-dark h-[52px] rounded-[3px] px-9">
            {last ? "Get started" : "Next"}
          </button>
        </div>
      </div>
    </div>
  );
}
