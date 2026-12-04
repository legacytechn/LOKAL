"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import Light from "@/components/light/Page";
import Avatar from "@/components/Avatar";
import PhotoCropper from "@/components/PhotoCropper";
import { refreshMe } from "@/lib/useMe";

const fieldCls = "field h-14 w-full rounded-[3px] px-5 placeholder:text-[#8a958d]";
const outline = "flex h-[56px] items-center justify-center rounded-[3px] border border-[#13372d] px-8 text-[12px] font-medium uppercase tracking-[0.18em] text-[#13372d]";

export default function ProfilePage() {
  const [state, setState] = useState<"loading" | "ok" | "loggedout">("loading");
  const [me, setMe] = useState<any>(null);
  const [email, setEmail] = useState("");
  const [f, setF] = useState({ full_name: "", phone: "", bio: "", company_name: "" });
  const [msg, setMsg] = useState("");
  const [bad, setBad] = useState(false);
  const [busy, setBusy] = useState(false);
  const [cropFile, setCropFile] = useState<File | null>(null);

  const [cur, setCur] = useState("");
  const [pw, setPw] = useState("");
  const [confirm, setConfirm] = useState("");
  const [show, setShow] = useState(false);
  const [pmsg, setPmsg] = useState("");
  const [pbad, setPbad] = useState(false);
  const [pbusy, setPbusy] = useState(false);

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

  const checks = [
    { ok: pw.length >= 8, t: "At least 8 characters" },
    { ok: /\d/.test(pw), t: "One number" },
    { ok: /[A-Z]/.test(pw), t: "One uppercase letter" },
  ];

  async function changePassword(e: React.FormEvent) {
    e.preventDefault();
    setPmsg("");
    setPbad(true);
    if (!cur) return setPmsg("Enter your current password.");
    if (!checks.every((c) => c.ok)) return setPmsg("Your new password does not meet all the requirements.");
    if (pw !== confirm) return setPmsg("The two new passwords do not match.");
    setPbusy(true);
    const supabase = createClient();
    const check = await supabase.auth.signInWithPassword({ email, password: cur });
    if (check.error) { setPbusy(false); return setPmsg("Your current password is not correct."); }
    const { error } = await supabase.auth.updateUser({ password: pw });
    setPbusy(false);
    if (error) return setPmsg(error.message);
    setPbad(false);
    setPmsg("Password updated.");
    setCur(""); setPw(""); setConfirm("");
  }

  const agent = me?.role === "agent";
  const type = show ? "text" : "password";

  return (
    <Light>
      <div className="wrap pb-28 pt-6">
        <p className="eyebrow mb-5">Account</p>
        <h1 className="serif text-6xl leading-none text-[#13372d] md:text-8xl">
          My <span className="acc">account</span>
        </h1>

        {state === "loading" && <p className="mt-12 text-[#6b7a70]">Loading...</p>}
        {state === "loggedout" && (
          <p className="mt-12 text-[#4a5a50]">
            <Link href="/login" className="border-b border-[#13372d] text-[#13372d]">Log in</Link> to see your account.
          </p>
        )}

        {state === "ok" && me && (
          <div className="mt-12 max-w-[760px]">
            <div className="flex flex-wrap items-center gap-6">
              <Avatar src={me.avatar_url} name={me.full_name} tone="light" className="h-[120px] w-[120px] text-4xl" />
              <div className="flex flex-wrap gap-3">
                <label className={`${outline} cursor-pointer`}>
                  Change photo
                  <input type="file" accept="image/*" onChange={pick} disabled={busy} className="hidden" />
                </label>
                {agent && <Link href={`/agent/${me.id}`} className={outline}>View public profile</Link>}
                {agent && !me.is_verified && <Link href="/dashboard/verify" className="btn-dark flex h-[56px] items-center justify-center rounded-[3px] px-8">Verify profile</Link>}
              </div>
            </div>

            <form onSubmit={save} className="mt-12 space-y-6">
              <div><label className="label mb-2 block">Full name</label><input className={fieldCls} required value={f.full_name} onChange={(e) => set("full_name", e.target.value)} /></div>
              <div><label className="label mb-2 block">Phone number</label><input className={fieldCls} type="tel" required value={f.phone} onChange={(e) => set("phone", e.target.value)} /></div>
              <div><label className="label mb-2 block">Email address</label><input className={`${fieldCls} opacity-60`} value={email} disabled /></div>
              {agent && <div><label className="label mb-2 block">Company or business name</label><input className={fieldCls} placeholder="Optional" value={f.company_name} onChange={(e) => set("company_name", e.target.value)} /></div>}
              {agent && <p className="text-[14px] text-[#6b7a70]">Your phone number will be displayed on your page as contact info.</p>}
              <div>
                <label className="label mb-2 block">{agent ? "About you (shown on your public profile)" : "About you"}</label>
                <textarea className="field w-full rounded-[3px] px-5 py-4 placeholder:text-[#8a958d]" rows={5} maxLength={500} value={f.bio} onChange={(e) => set("bio", e.target.value)} placeholder={agent ? "The areas you cover, the kinds of homes you list..." : "Optional"} />
              </div>
              <button disabled={busy} className="btn-dark h-[60px] w-full rounded-[3px] disabled:opacity-60">{busy ? "Saving..." : "Save changes"}</button>
              {msg && <p className={`text-sm ${bad ? "text-[#a4472f]" : "text-[#3d6b50]"}`}>{msg}</p>}
            </form>

            <form onSubmit={changePassword} className="mt-16 space-y-6 border-t border-[#e0d8c6] pt-12">
              <h2 className="serif text-[40px] leading-none text-[#13372d]">Password</h2>
              <div>
                <label className="label mb-2 block">Current password</label>
                <div className="relative">
                  <input className={`${fieldCls} pr-24`} type={type} value={cur} onChange={(e) => setCur(e.target.value)} />
                  <button type="button" onClick={() => setShow(!show)} className="label absolute right-5 top-1/2 -translate-y-1/2">{show ? "Hide" : "Show"}</button>
                </div>
              </div>
              <div><label className="label mb-2 block">New password</label><input className={fieldCls} type={type} value={pw} onChange={(e) => setPw(e.target.value)} /></div>
              <div><label className="label mb-2 block">Confirm new password</label><input className={fieldCls} type={type} value={confirm} onChange={(e) => setConfirm(e.target.value)} /></div>
              {pw.length > 0 && (
                <ul className="space-y-2 text-[15px]">
                  {checks.map((c) => (
                    <li key={c.t} className={`flex items-center gap-3 ${c.ok ? "text-[#3d6b50]" : "text-[#6b7a70]"}`}>
                      <span className={`h-2 w-2 rounded-full ${c.ok ? "bg-[#3d6b50]" : "border border-[#a9b3ab]"}`} />{c.t}
                    </li>
                  ))}
                </ul>
              )}
              <button disabled={pbusy} className="flex h-[60px] w-full items-center justify-center rounded-[3px] border border-[#13372d] text-[12px] font-medium uppercase tracking-[0.18em] text-[#13372d] disabled:opacity-60">{pbusy ? "Updating..." : "Update password"}</button>
              {pmsg && <p className={`text-sm ${pbad ? "text-[#a4472f]" : "text-[#3d6b50]"}`}>{pmsg}</p>}
            </form>
          </div>
        )}
      </div>
      {cropFile && <PhotoCropper file={cropFile} onCancel={() => setCropFile(null)} onConfirm={upload} />}
    </Light>
  );
}
