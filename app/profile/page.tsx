"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Camera } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import Light from "@/components/light/Page";
import Avatar from "@/components/Avatar";
import PhotoCropper from "@/components/PhotoCropper";
import { refreshMe } from "@/lib/useMe";

const fieldCls = "field h-14 w-full rounded-[3px] px-5 placeholder:text-[#8a958d]";
const sideBtn = "flex h-12 items-center justify-center rounded-[3px] border border-[#13372d] text-[12px] font-medium uppercase tracking-[0.16em] text-[#13372d]";

export default function ProfilePage() {
  const [state, setState] = useState<"loading" | "ok" | "loggedout">("loading");
  const [me, setMe] = useState<any>(null);
  const [email, setEmail] = useState("");
  const [f, setF] = useState({ full_name: "", phone: "", bio: "", company_name: "" });
  const [msg, setMsg] = useState("");
  const [bad, setBad] = useState(false);
  const [busy, setBusy] = useState(false);
  const [cropFile, setCropFile] = useState<File | null>(null);

  useEffect(() => {
    (async () => {
      const supabase = createClient();
      const { data: auth } = await supabase.auth.getUser();
      if (!auth.user) return setState("loggedout");
      setEmail(auth.user.email ?? "");
      const { data: p } = await supabase.from("profiles").select("*").eq("id", auth.user.id).single();
      if (!p) return setState("loggedout");
      setMe(p);
      setF({ full_name: p.full_name ?? "", phone: p.phone ?? "", bio: p.bio ?? "", company_name: p.company_name ?? "" });
      setState("ok");
    })();
  }, []);

  const set = (k: string, v: string) => setF((p) => ({ ...p, [k]: v }));
  const refreshSoon = () => { refreshMe(); };

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMsg("");
    const patch: any = { full_name: f.full_name, phone: f.phone, bio: f.bio };
    if (me.role === "agent") patch.company_name = f.company_name;
    const { error } = await createClient().from("profiles").update(patch).eq("id", me.id);
    setBusy(false);
    setBad(!!error);
    setMsg(error ? error.message : "Profile saved.");
    if (!error) refreshSoon();
  }

  function pick(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (file) setCropFile(file);
  }

  async function upload(blob: Blob) {
    setCropFile(null);
    setBusy(true);
    setMsg("");
    const supabase = createClient();
    const path = `${me.id}/avatar-${Date.now()}.jpg`;
    const up = await supabase.storage.from("avatars").upload(path, blob, { contentType: "image/jpeg" });
    if (up.error) { setBusy(false); setBad(true); return setMsg(up.error.message); }
    const url = supabase.storage.from("avatars").getPublicUrl(path).data.publicUrl;
    const { error } = await supabase.from("profiles").update({ avatar_url: url }).eq("id", me.id);
    if (error) { setBusy(false); setBad(true); return setMsg(error.message); }
    const old = me.avatar_url?.split("/avatars/")[1];
    if (old) await supabase.storage.from("avatars").remove([old]);
    setMe({ ...me, avatar_url: url });
    setBusy(false);
    setBad(false);
    setMsg("Photo updated.");
    refreshSoon();
  }

  const agent = me?.role === "agent";

  return (
    <Light>
      <div className="wrap pb-28 pt-6">
        <p className="eyebrow mb-5">Account</p>
        <h1 className="serif text-6xl leading-none text-[#13372d] md:text-8xl">
          Your <span className="acc">profile</span>
        </h1>

        {state === "loading" && <p className="mt-12 text-[#6b7a70]">Loading...</p>}
        {state === "loggedout" && (
          <p className="mt-12 text-[#4a5a50]">
            <Link href="/login" className="border-b border-[#13372d] text-[#13372d]">Log in</Link> to see your profile.
          </p>
        )}

        {state === "ok" && me && (
          <div className="mt-14 grid gap-14 lg:grid-cols-[340px_1fr] lg:gap-20">
            <aside className="h-fit border-t border-[#13372d] pt-10">
              <div className="relative h-40 w-40">
                <Avatar src={me.avatar_url} name={me.full_name} tone="light" className="h-40 w-40 text-5xl" />
                <label className="absolute bottom-1 right-1 grid h-11 w-11 cursor-pointer place-items-center rounded-full border-4 border-[#f3ede0] bg-[#13372d] text-[#f3ede0]">
                  <Camera size={16} />
                  <input type="file" accept="image/*" onChange={pick} disabled={busy} className="hidden" />
                </label>
              </div>
              <p className="serif mt-6 text-[30px] leading-tight text-[#13372d]">{me.full_name}</p>
              <p className="mt-2 text-[12px] uppercase tracking-[0.16em] text-[#6b7a70]">
                {agent ? "Agent" : "House seeker"}
                {agent && me.is_verified && <span className="ml-3 font-semibold text-[#3d6b50]">Verified</span>}
              </p>
              <div className="mt-8 space-y-3">
                {agent && !me.is_verified && <Link href="/dashboard/verify" className="btn-dark flex h-12 items-center justify-center rounded-[3px]">Verify profile</Link>}
                {agent && <Link href={`/agent/${me.id}`} className={sideBtn}>View public profile</Link>}
                <Link href="/forgot-password" className={sideBtn}>Change password</Link>
              </div>
            </aside>

            <form onSubmit={save} className="max-w-[760px] space-y-6">
              <div className="grid gap-6 sm:grid-cols-2">
                <div><label className="label mb-2 block">Full name</label><input className={fieldCls} required value={f.full_name} onChange={(e) => set("full_name", e.target.value)} /></div>
                <div><label className="label mb-2 block">Email</label><input className={`${fieldCls} opacity-60`} value={email} disabled /></div>
                <div><label className="label mb-2 block">Phone number</label><input className={fieldCls} type="tel" required value={f.phone} onChange={(e) => set("phone", e.target.value)} /></div>
                {agent && <div><label className="label mb-2 block">Company or business name</label><input className={fieldCls} placeholder="Optional" value={f.company_name} onChange={(e) => set("company_name", e.target.value)} /></div>}
              </div>
              {agent && <p className="text-[14px] text-[#6b7a70]">Your phone number will be displayed on your page as contact info.</p>}
              <div>
                <label className="label mb-2 block">{agent ? "About you (shown on your public profile)" : "About you"}</label>
                <textarea className="field w-full rounded-[3px] px-5 py-4 placeholder:text-[#8a958d]" rows={5} maxLength={500} value={f.bio} onChange={(e) => set("bio", e.target.value)} placeholder={agent ? "The areas you cover, the kinds of homes you list..." : "Optional"} />
              </div>
              <button disabled={busy} className="btn-dark h-[60px] rounded-[3px] px-12 disabled:opacity-60">{busy ? "Saving..." : "Save changes"}</button>
              {msg && <p className={`text-sm ${bad ? "text-[#a4472f]" : "text-[#3d6b50]"}`}>{msg}</p>}
            </form>
          </div>
        )}
      </div>
      {cropFile && <PhotoCropper file={cropFile} onCancel={() => setCropFile(null)} onConfirm={upload} />}
    </Light>
  );
}
