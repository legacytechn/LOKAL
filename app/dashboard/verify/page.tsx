"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import Light from "@/components/light/Page";
import { lbl, field, card } from "@/components/light/form";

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
      <span className={lbl}>{title}</span>
      <span className="grid h-56 place-items-center overflow-hidden border border-dashed border-[#13372d]/40 bg-[#f3ede0] text-center hover:border-[#13372d]">
        {preview ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={preview} alt="" className="h-full w-full object-contain" />
        ) : (
          <span className="px-6 text-[14px] leading-6 text-[#6b7a70]">
            <span className="mb-2 block text-[11px] font-semibold uppercase tracking-[0.18em] text-[#13372d]">Tap to add a photo</span>
            {hint}
          </span>
        )}
      </span>
      <input type="file" accept="image/*" capture={selfie ? "user" : undefined} className="hidden" onChange={(e) => e.target.files?.[0] && onPick(e.target.files[0])} />
    </label>
  );
}

const STEPS = [["Submit ID", "Not submitted"], ["In review", "Within 24 hours"], ["Verified", "Badge on your profile"]];

function Steps({ at }: { at: number }) {
  return (
    <div className="mt-10 max-w-2xl border-t border-[#13372d]">
      {STEPS.map(([t, sub], i) => (
        <div key={t} className="flex items-center gap-5 border-b border-[#e0d8c6] py-5">
          <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-full text-[15px] ${i + 1 <= at ? "bg-[#13372d] text-[#f3ede0]" : "border border-[#a9b3ab] text-[#6b7a70]"}`}>{i + 1}</span>
          <div>
            <p className={`serif text-[26px] leading-tight ${i + 1 === at ? "text-[#3d6b50]" : "text-[#13372d]"}`}>{t}</p>
            <p className="label mt-1">{i === 0 && at > 1 ? "Submitted" : sub}</p>
          </div>
        </div>
      ))}
    </div>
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
    if (!consent) return setMsg("Please agree to the consent statement.");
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

  const note = (title: string, text: string) => (
    <div className="mt-12 max-w-2xl border border-[#e4dccb] border-l-[3px] border-l-[#3d6b50] bg-[#faf7ef] p-8">
      <p className="serif text-[28px] text-[#13372d]">{title}</p>
      <p className="mt-2 text-[16px] leading-7 text-[#4a5a50]">{text}</p>
      <Link href="/dashboard" className="mt-6 inline-block border-b border-[#13372d] text-[14px] text-[#13372d]">Back to your listings</Link>
    </div>
  );

  return (
    <Light>
      <div className="wrap pb-28 pt-6">
        <p className="eyebrow mb-5">Agent dashboard</p>
        <h1 className="serif text-6xl leading-none text-[#13372d] md:text-7xl">
          Verify your <span className="acc">account</span>
        </h1>

        {(state === "form" || state === "pending" || state === "verified") && (
          <>
            <p className="mt-6 text-[17px] text-[#6b7a70]">Earn the verified badge. We review within 24 hours.</p>
            <Steps at={state === "verified" ? 3 : state === "pending" ? 2 : 1} />
          </>
        )}
        {state === "loading" && <p className="mt-12 text-[#6b7a70]">Loading...</p>}
        {state === "loggedout" && <p className="mt-12 text-[#4a5a50]">Log in first, then come back.</p>}
        {state === "notagent" && <p className="mt-12 text-[#4a5a50]">Verification is for agent accounts.</p>}
        {state === "verified" && note("You are verified", "Your Verified badge shows on your listings and profile.")}
        {state === "pending" && note("Under review", "We received your documents and will review them within 24 hours. You can keep using Abode NG meanwhile.")}

        {state === "form" && (
          <form onSubmit={submit} className={`${card} mt-12`}>
            <p className="text-[16px] leading-7 text-[#4a5a50]">Verified agents earn a badge that builds trust with house seekers. We compare your face to your ID, so please follow the tips below.</p>
            {rejected && (
              <p className="border border-[#a4472f]/40 bg-[#a4472f]/5 p-4 text-sm leading-6 text-[#a4472f]">{rejected} Please submit again.</p>
            )}
            <div>
              <label className={lbl}>ID type</label>
              <select value={idType} onChange={(e) => setIdType(e.target.value)} className={field}>
                {ID_TYPES.map((t) => <option key={t}>{t}</option>)}
              </select>
            </div>
            <div className="grid gap-6 md:grid-cols-2">
              <Picker title="1. Photo of your ID" hint="Front of the ID, flat, all four corners visible, text readable" file={idFile} onPick={setIdFile} />
              <Picker title="2. Selfie holding your ID" hint="Your face and the ID in the same photo, good light, no filters" file={selfie} onPick={setSelfie} selfie />
            </div>
            <label className="flex items-start gap-3 text-[14px] leading-6 text-[#4a5a50]">
              <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} className="mt-1 h-4 w-4 accent-[#13372d]" />
              I agree that Abode NG may store my ID and selfie to verify my identity. They are used only for verification and deleted once reviewed.
            </label>
            <button disabled={busy} className="btn-dark h-[60px] w-full rounded-[3px] disabled:opacity-60">{busy ? "Uploading..." : "Submit for review"}</button>
            {msg && <p className="text-sm text-[#a4472f]">{msg}</p>}
          </form>
        )}
      </div>
    </Light>
  );
}
