"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Camera, Check } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import Shell from "@/components/Shell";
import Avatar from "@/components/Avatar";
import PhotoCropper from "@/components/PhotoCropper";
import { refreshMe } from "@/lib/useMe";

async function square(file: File, size = 512): Promise<Blob> {
  const bmp = await createImageBitmap(file);
  const side = Math.min(bmp.width, bmp.height);
  const c = document.createElement("canvas");
  c.width = c.height = size;
  c.getContext("2d")!.drawImage(bmp, (bmp.width - side) / 2, (bmp.height - side) / 2, side, side, 0, 0, size, size);
  return new Promise((res) => c.toBlob((b) => res(b!), "image/jpeg", 0.85));
}

const field = "w-full rounded-xl border border-white/10 bg-[#0d1a19] px-4 py-3 text-white outline-none placeholder:text-white/40 focus:border-[#19f5c0]";
const lbl = "mb-1 block text-sm text-white/60";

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
    <Shell>
      <h1 className="text-5xl font-extrabold">Your <span className="text-[#19f5c0]">profile</span></h1>
      {state === "loading" && <p className="mt-6 text-white/60">Loading...</p>}
      {state === "loggedout" && <div className="mt-6 rounded-2xl border border-white/10 bg-white/5 p-8 text-white/70">Log in on the home page to see your profile.</div>}

      {state === "ok" && me && (
        <div className="mt-8 grid gap-8 lg:grid-cols-[320px_1fr]">
          <aside className="h-fit rounded-3xl border border-white/10 bg-white/5 p-6 text-center">
            <div className="relative mx-auto h-36 w-36">
              <Avatar src={me.avatar_url} name={me.full_name} className="h-36 w-36 text-5xl" />
              <label className="absolute bottom-0 right-0 grid h-11 w-11 cursor-pointer place-items-center rounded-full border-4 border-[#0b1514] bg-[#19f5c0] text-black">
                <Camera size={18} />
                <input type="file" accept="image/*" onChange={pick} disabled={busy} className="hidden" />
              </label>
            </div>
            <p className="mt-4 text-xl font-bold">{me.full_name}</p>
            <p className="mt-1 flex items-center justify-center gap-2 text-sm text-white/60">
              {agent ? "Agent" : "House seeker"}
              {agent && me.is_verified && <span className="flex items-center gap-1 rounded-md bg-[#19f5c0] px-2 py-0.5 text-xs font-semibold text-black"><Check size={12} /> Verified</span>}
            </p>
            {agent && !me.is_verified && <Link href="/dashboard/verify" className="mt-5 flex h-11 items-center justify-center rounded-xl bg-amber-400 text-sm font-semibold text-black">Verify profile</Link>}
            {agent && <Link href={`/agent/${me.id}`} className="mt-5 flex h-11 items-center justify-center rounded-xl border border-white/15 text-sm">View public profile</Link>}
            <Link href="/forgot-password" className="mt-3 flex h-11 items-center justify-center rounded-xl border border-white/15 text-sm">Change password</Link>
          </aside>

          <form onSubmit={save} className="space-y-5 rounded-3xl border border-white/10 bg-white/5 p-6 sm:p-8">
            <div className="grid gap-4 sm:grid-cols-2">
              <div><label className={lbl}>Full name</label><input className={field} required value={f.full_name} onChange={(e) => set("full_name", e.target.value)} /></div>
              <div><label className={lbl}>Email</label><input className={`${field} opacity-60`} value={email} disabled /></div>
              <div>
                <label className={lbl}>Phone number</label>
                <input className={field} type="tel" required value={f.phone} onChange={(e) => set("phone", e.target.value)} />
              </div>
              {agent && <div><label className={lbl}>Company / business name</label><input className={field} placeholder="Optional" value={f.company_name} onChange={(e) => set("company_name", e.target.value)} /></div>}
            </div>
            {agent && <p className="text-sm text-white/50">Your phone number will be displayed on your page as contact info.</p>}
            <div>
              <label className={lbl}>{agent ? "About you (shown on your public profile)" : "About you"}</label>
              <textarea className={field} rows={5} maxLength={500} value={f.bio} onChange={(e) => set("bio", e.target.value)} placeholder={agent ? "The areas you cover, the kinds of homes you list..." : "Optional"} />
            </div>
            <button disabled={busy} className="h-14 w-full rounded-xl bg-[#19f5c0] text-lg font-semibold text-black disabled:opacity-60">{busy ? "Saving..." : "Save changes"}</button>
            {msg && <p className={`text-sm ${bad ? "text-red-400" : "text-[#19f5c0]"}`}>{msg}</p>}
          </form>
        </div>
      )}
    {cropFile && <PhotoCropper file={cropFile} onCancel={() => setCropFile(null)} onConfirm={upload} />}
    </Shell>
  );
}
