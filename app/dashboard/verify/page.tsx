"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ShieldCheck, Clock, AlertTriangle, ImagePlus } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import Shell from "@/components/Shell";

const ID_TYPES = ["NIN slip or card", "Driver's licence", "International passport", "Voter's card"];

async function shrink(file: File): Promise<Blob> {
  const bmp = await createImageBitmap(file);
  const scale = Math.min(1, 1600 / Math.max(bmp.width, bmp.height));
  const c = document.createElement("canvas");
  c.width = Math.round(bmp.width * scale);
  c.height = Math.round(bmp.height * scale);
  c.getContext("2d")!.drawImage(bmp, 0, 0, c.width, c.height);
  return new Promise((res) => c.toBlob((b) => res(b!), "image/jpeg", 0.85));
}

function Picker({ title, hint, file, onPick, selfie }: { title: string; hint: string; file: File | null; onPick: (f: File) => void; selfie?: boolean }) {
  const preview = useMemo(() => (file ? URL.createObjectURL(file) : ""), [file]);
  return (
    <label className="block cursor-pointer">
      <span className="mb-1 block text-sm font-semibold">{title}</span>
      <span className="grid h-52 place-items-center overflow-hidden rounded-2xl border-2 border-dashed border-white/20 bg-white/5 text-center hover:border-[#19f5c0]/60">
        {preview ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={preview} alt="" className="h-full w-full object-contain" />
        ) : (
          <span className="px-4 text-sm text-white/50"><ImagePlus className="mx-auto mb-2" />{hint}</span>
        )}
      </span>
      <input type="file" accept="image/*" capture={selfie ? "user" : undefined} className="hidden" onChange={(e) => e.target.files?.[0] && onPick(e.target.files[0])} />
    </label>
  );
}

export default function VerifyPage() {
  const [state, setState] = useState<"loading" | "loggedout" | "notagent" | "verified" | "pending" | "form">("loading");
  const [uid, setUid] = useState("");
  const [rejected, setRejected] = useState("");
  const [idType, setIdType] = useState(ID_TYPES[0]);
  const [idFile, setIdFile] = useState<File | null>(null);
  const [selfie, setSelfie] = useState<File | null>(null);
  const [consent, setConsent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");

  useEffect(() => {
    (async () => {
      const supabase = createClient();
      const { data: auth } = await supabase.auth.getUser();
      if (!auth.user) return setState("loggedout");
      setUid(auth.user.id);
      const { data: p } = await supabase.from("profiles").select("role,is_verified").eq("id", auth.user.id).single();
      if (p?.role !== "agent") return setState("notagent");
      if (p.is_verified) return setState("verified");
      const { data: last } = await supabase.from("verification_requests").select("status,reject_reason").eq("agent_id", auth.user.id).order("created_at", { ascending: false }).limit(1).maybeSingle();
      if (last?.status === "pending") return setState("pending");
      if (last?.status === "rejected") setRejected(last.reject_reason ?? "Your last submission was not accepted.");
      setState("form");
    })();
  }, []);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setMsg("");
    if (!idFile || !selfie) return setMsg("Please add both photos.");
    if (!consent) return setMsg("Please tick the consent box.");
    setBusy(true);
    const supabase = createClient();
    const rid = crypto.randomUUID();
    const idPath = `${uid}/${rid}-id.jpg`;
    const selfiePath = `${uid}/${rid}-selfie.jpg`;
    const up1 = await supabase.storage.from("verification-docs").upload(idPath, await shrink(idFile), { contentType: "image/jpeg" });
    const up2 = await supabase.storage.from("verification-docs").upload(selfiePath, await shrink(selfie), { contentType: "image/jpeg" });
    if (up1.error || up2.error) { setBusy(false); return setMsg((up1.error ?? up2.error)!.message); }
    const { error } = await supabase.from("verification_requests").insert({ agent_id: uid, id_type: idType, id_path: idPath, selfie_path: selfiePath });
    if (error) {
      await supabase.storage.from("verification-docs").remove([idPath, selfiePath]);
      setBusy(false);
      return setMsg(error.message);
    }
    setBusy(false);
    setState("pending");
  }

  const note = (icon: React.ReactNode, title: string, text: string) => (
    <div className="mt-8 flex items-start gap-4 rounded-2xl border border-white/10 bg-white/5 p-6">
      <div className="grid h-12 w-12 shrink-0 place-items-center rounded-xl border border-[#19f5c0]/30 bg-[#19f5c0]/10 text-[#19f5c0]">{icon}</div>
      <div><p className="text-lg font-bold">{title}</p><p className="mt-1 text-white/70">{text}</p><Link href="/dashboard" className="mt-4 inline-block text-[#19f5c0]">Back to your listings</Link></div>
    </div>
  );

  return (
    <Shell>
      <h1 className="text-5xl font-extrabold">Verify your <span className="text-[#19f5c0]">account</span></h1>
      {state === "loading" && <p className="mt-6 text-white/60">Loading...</p>}
      {state === "loggedout" && <div className="mt-6 rounded-2xl border border-white/10 bg-white/5 p-8 text-white/70">Log in on the home page first.</div>}
      {state === "notagent" && <div className="mt-6 rounded-2xl border border-white/10 bg-white/5 p-8 text-white/70">Verification is for agent accounts.</div>}
      {state === "verified" && note(<ShieldCheck />, "You are verified", "Your Verified badge shows on your listings and profile.")}
      {state === "pending" && note(<Clock />, "Under review", "We received your documents and will review them within 24 hours. You can keep using Abode NG meanwhile.")}

      {state === "form" && (
        <form onSubmit={submit} className="mt-8 max-w-3xl space-y-6 rounded-3xl border border-white/10 bg-white/5 p-6 sm:p-8">
          <p className="text-white/70">Verified agents earn a badge that builds trust with house seekers. We compare your face to your ID, so please follow the tips below.</p>
          {rejected && (
            <p className="flex gap-3 rounded-xl border border-red-400/40 bg-red-400/10 p-4 text-sm text-red-300"><AlertTriangle size={18} className="shrink-0" />{rejected} Please submit again.</p>
          )}
          <div>
            <label className="mb-1 block text-sm text-white/60">ID type</label>
            <select value={idType} onChange={(e) => setIdType(e.target.value)} className="w-full rounded-xl border border-white/10 bg-[#0d1a19] px-4 py-3 outline-none">
              {ID_TYPES.map((t) => <option key={t}>{t}</option>)}
            </select>
          </div>
          <div className="grid gap-5 md:grid-cols-2">
            <Picker title="1. Photo of your ID" hint="Front of the ID, flat, all four corners visible, text readable" file={idFile} onPick={setIdFile} />
            <Picker title="2. Selfie holding your ID" hint="Your face and the ID in the same photo, good light, no filters" file={selfie} onPick={setSelfie} selfie />
          </div>
          <label className="flex items-start gap-3 text-sm text-white/70">
            <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} className="mt-1 h-4 w-4 accent-[#19f5c0]" />
            I agree that Abode NG may store my ID and selfie to verify my identity. They are used only for verification and deleted once reviewed.
          </label>
          <button disabled={busy} className="h-14 w-full rounded-xl bg-[#19f5c0] text-lg font-semibold text-black disabled:opacity-60">{busy ? "Uploading..." : "Submit for review"}</button>
          {msg && <p className="text-sm text-red-400">{msg}</p>}
        </form>
      )}
    </Shell>
  );
}
