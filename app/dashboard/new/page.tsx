"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import Light from "@/components/light/Page";
import { field, area as areaCls, lbl, card, fileCls, naira } from "@/components/light/form";
import { STATES, AREAS_BY_STATE } from "@/lib/locations";

const TYPES = ["Self-contain", "Mini flat", "Flat", "Duplex", "Terrace", "Bungalow", "Penthouse"];
const MAX_PHOTOS = 8;

async function shrink(file: File): Promise<Blob> {
  const bmp = await createImageBitmap(file);
  const scale = Math.min(1, 1600 / Math.max(bmp.width, bmp.height));
  const c = document.createElement("canvas");
  c.width = Math.round(bmp.width * scale);
  c.height = Math.round(bmp.height * scale);
  c.getContext("2d")!.drawImage(bmp, 0, 0, c.width, c.height);
  return new Promise((res) => c.toBlob((b) => res(b!), "image/jpeg", 0.8));
}

export default function NewListing() {
  const router = useRouter();
  const [access, setAccess] = useState<"checking" | "ok" | "loggedout" | "notagent">("checking");
  const [f, setF] = useState({
    title: "", description: "", type: "rent", property_type: "Flat", state: "Kaduna", area: "",
    address_note: "", bedrooms: "", bathrooms: "", price: "", agent_fee: "", legal_fee: "", agreement_fee: "",
  });
  const [files, setFiles] = useState<File[]>([]);
  const [video, setVideo] = useState<File | null>(null);
  const [msg, setMsg] = useState("");
  const [saving, setSaving] = useState(false);

  function pickVideo(list: FileList | null) {
    const v = list?.[0];
    if (!v) return;
    if (v.size > 50 * 1024 * 1024) { setVideo(null); return setMsg("Video is too big. Maximum is 50 MB."); }
    const el = document.createElement("video");
    el.preload = "metadata";
    el.onloadedmetadata = () => {
      URL.revokeObjectURL(el.src);
      if (el.duration > 61) { setVideo(null); setMsg("Video is too long. Maximum is 60 seconds."); }
      else { setMsg(""); setVideo(v); }
    };
    el.onerror = () => { setVideo(null); setMsg("Could not read that video. Try an MP4."); };
    el.src = URL.createObjectURL(v);
  }

  const set = (k: string, v: string) => setF((p) => ({ ...p, [k]: v }));

  useEffect(() => {
    const supabase = createClient();
    supabase.auth.getUser().then(async ({ data }) => {
      if (!data.user) return setAccess("loggedout");
      const { data: p } = await supabase.from("profiles").select("role").eq("id", data.user.id).single();
      setAccess(p?.role === "agent" ? "ok" : "notagent");
    });
  }, []);

  const total = (+f.price || 0) + (+f.agent_fee || 0) + (+f.legal_fee || 0) + (+f.agreement_fee || 0);

  function addFiles(list: FileList | null) {
    if (!list) return;
    setFiles((prev) => [...prev, ...Array.from(list)].slice(0, MAX_PHOTOS));
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setMsg("");
    if (files.length === 0) return setMsg("Add at least one photo.");
    setSaving(true);
    const supabase = createClient();
    const { data: auth } = await supabase.auth.getUser();
    if (!auth.user) { setSaving(false); return setMsg("Please log in again."); }

    if (!f.area.trim()) { setSaving(false); return setMsg("Please enter the area."); }
    const { data: listing, error } = await supabase
      .from("listings")
      .insert({
        agent_id: auth.user.id,
        title: f.title,
        description: f.description,
        type: f.type,
        property_type: f.property_type,
        state: f.state,
        area: f.area.trim(),
        address_note: f.address_note,
        bedrooms: +f.bedrooms || null,
        bathrooms: +f.bathrooms || null,
        price_per_year: +f.price,
        agent_fee: +f.agent_fee || 0,
        legal_fee: +f.legal_fee || 0,
        agreement_fee: +f.agreement_fee || 0,
      })
      .select("id")
      .single();

    if (error || !listing) { setSaving(false); return setMsg(error?.message ?? "Could not save listing."); }

    for (let i = 0; i < files.length; i++) {
      const blob = await shrink(files[i]);
      const path = `${auth.user.id}/${listing.id}/${i}-${Date.now()}.jpg`;
      const up = await supabase.storage.from("listing-photos").upload(path, blob, { contentType: "image/jpeg" });
      if (up.error) { setSaving(false); return setMsg("Photo upload failed: " + up.error.message); }
      const url = supabase.storage.from("listing-photos").getPublicUrl(path).data.publicUrl;
      await supabase.from("listing_photos").insert({ listing_id: listing.id, image_url: url, position: i });
    }

    if (video) {
      const ext = video.name.split(".").pop()?.toLowerCase() || "mp4";
      const vpath = `${auth.user.id}/${listing.id}/video-${Date.now()}.${ext}`;
      const vu = await supabase.storage.from("listing-videos").upload(vpath, video, { contentType: video.type || "video/mp4" });
      if (vu.error) { setSaving(false); return setMsg("Video upload failed: " + vu.error.message); }
      const vurl = supabase.storage.from("listing-videos").getPublicUrl(vpath).data.publicUrl;
      await supabase.from("listings").update({ video_url: vurl }).eq("id", listing.id);
    }

    router.push("/dashboard");
  }

  return (
    <Light>
      <div className="wrap pb-28 pt-6">
        <p className="eyebrow mb-5">Agent dashboard</p>
        <h1 className="serif text-6xl leading-none text-[#13372d] md:text-7xl">
          Add a <span className="acc">listing</span>
        </h1>
        <p className="mb-12 mt-6 max-w-xl text-[17px] leading-8 text-[#6b7a70]">Fill in the details. Buyers and renters see the total move-in cost, so be accurate.</p>

        {access === "checking" && <p className="text-[#6b7a70]">Checking your account...</p>}
        {(access === "loggedout" || access === "notagent") && (
          <p className="text-[#4a5a50]">{access === "loggedout" ? "You are not logged in. Log in first, then come back." : "You are logged in, but this account is not an agent."}</p>
        )}

        {access === "ok" && (
          <form onSubmit={submit} className={card}>
            <div>
              <label className={lbl}>Title</label>
              <input className={field} required placeholder="e.g. Newly built 2 bed flat" value={f.title} onChange={(e) => set("title", e.target.value)} />
            </div>

            <div className="grid gap-6 sm:grid-cols-2">
              <div>
                <label className={lbl}>Listing type</label>
                <select className={field} value={f.type} onChange={(e) => set("type", e.target.value)}>
                  <option value="rent">For rent</option>
                  <option value="sale">For sale</option>
                </select>
              </div>
              <div>
                <label className={lbl}>Property type</label>
                <select className={field} value={f.property_type} onChange={(e) => set("property_type", e.target.value)}>
                  {TYPES.map((t) => <option key={t}>{t}</option>)}
                </select>
              </div>
              <div>
                <label className={lbl}>State</label>
                <select className={field} value={f.state} onChange={(e) => setF((p) => ({ ...p, state: e.target.value, area: "" }))}>
                  {STATES.map((t) => <option key={t}>{t}</option>)}
                </select>
              </div>
              <div>
                <label className={lbl}>Area</label>
                <input className={field} list="area-list" value={f.area} onChange={(e) => set("area", e.target.value)} placeholder="Type or pick an area" />
                <datalist id="area-list">
                  {(AREAS_BY_STATE[f.state] ?? []).map((a) => <option key={a} value={a} />)}
                </datalist>
              </div>
            </div>

            <div>
              <label className={lbl}>Street or address note</label>
              <input className={field} placeholder="e.g. Ahmadu Bello Way" value={f.address_note} onChange={(e) => set("address_note", e.target.value)} />
            </div>

            <div className="grid gap-6 sm:grid-cols-2">
              <div><label className={lbl}>Bedrooms</label><input className={field} type="number" min={0} value={f.bedrooms} onChange={(e) => set("bedrooms", e.target.value)} /></div>
              <div><label className={lbl}>Bathrooms</label><input className={field} type="number" min={0} value={f.bathrooms} onChange={(e) => set("bathrooms", e.target.value)} /></div>
            </div>

            <div>
              <label className={lbl}>Description</label>
              <textarea className={areaCls} rows={4} placeholder="Describe the home, the estate, what is nearby..." value={f.description} onChange={(e) => set("description", e.target.value)} />
            </div>

            <div className="border-t border-[#e0d8c6] pt-8">
              <p className="serif mb-5 text-[28px] text-[#13372d]">Pricing (₦)</p>
              <div className="grid gap-6 sm:grid-cols-2">
                <div><label className={lbl}>{f.type === "rent" ? "Yearly rent" : "Sale price"}</label><input className={field} type="number" min={0} required value={f.price} onChange={(e) => set("price", e.target.value)} /></div>
                <div><label className={lbl}>Agent fee</label><input className={field} type="number" min={0} value={f.agent_fee} onChange={(e) => set("agent_fee", e.target.value)} /></div>
                <div><label className={lbl}>Legal fee</label><input className={field} type="number" min={0} value={f.legal_fee} onChange={(e) => set("legal_fee", e.target.value)} /></div>
                <div><label className={lbl}>Agreement and other fee</label><input className={field} type="number" min={0} value={f.agreement_fee} onChange={(e) => set("agreement_fee", e.target.value)} /></div>
              </div>
              <div className="mt-6 flex items-baseline justify-between border-t border-[#13372d] pt-5">
                <span className="label">Total move-in cost</span>
                <span className="serif text-[34px] text-[#13372d]">{naira(total)}</span>
              </div>
            </div>

            <div className="border-t border-[#e0d8c6] pt-8">
              <p className="serif text-[28px] text-[#13372d]">Photos</p>
              <p className="mb-4 mt-1 text-[14px] text-[#6b7a70]">Up to {MAX_PHOTOS}. The first one is the cover.</p>
              <input type="file" accept="image/*" multiple onChange={(e) => addFiles(e.target.files)} className={fileCls} />
              {files.length > 0 && (
                <div className="mt-5 grid grid-cols-4 gap-3">
                  {files.map((file, i) => (
                    <div key={i} className="relative">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={URL.createObjectURL(file)} alt="" className="h-24 w-full object-cover" />
                      <button type="button" onClick={() => setFiles(files.filter((_, j) => j !== i))} className="absolute right-1 top-1 bg-[#13372d] px-2 text-sm text-[#f3ede0]">×</button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="border-t border-[#e0d8c6] pt-8">
              <p className="serif text-[28px] text-[#13372d]">Video</p>
              <p className="mb-4 mt-1 text-[14px] text-[#6b7a70]">Optional. Up to 60 seconds and 50 MB.</p>
              <input type="file" accept="video/mp4,video/quicktime,video/webm" onChange={(e) => pickVideo(e.target.files)} className={fileCls} />
              {video && (
                <p className="mt-3 text-[14px] text-[#3d6b50]">
                  {video.name} <button type="button" onClick={() => setVideo(null)} className="ml-3 border-b border-[#6b7a70] text-[#6b7a70]">remove</button>
                </p>
              )}
            </div>

            <button disabled={saving} className="btn-dark h-[60px] w-full rounded-[3px] disabled:opacity-60">
              {saving ? "Publishing..." : "Publish listing"}
            </button>
            {msg && <p className="text-sm text-[#a4472f]">{msg}</p>}
          </form>
        )}
      </div>
    </Light>
  );
}
