"use client";

import { Suspense, useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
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

function EditListing() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [state, setState] = useState<"loading" | "ok" | "denied">("loading");
  const [f, setF] = useState<any>(null);
  const [photos, setPhotos] = useState<any[]>([]);
  const [removed, setRemoved] = useState<any[]>([]);
  const [files, setFiles] = useState<File[]>([]);
  const [userId, setUserId] = useState("");
  const [msg, setMsg] = useState("");
  const [saving, setSaving] = useState(false);

  const set = (k: string, v: string) => setF((p: any) => ({ ...p, [k]: v }));

  useEffect(() => {
    (async () => {
      const supabase = createClient();
      const { data: auth } = await supabase.auth.getUser();
      if (!auth.user) return setState("denied");
      const { data: l } = await supabase
        .from("listings")
        .select("*, listing_photos(id,image_url,position)")
        .eq("id", id)
        .eq("agent_id", auth.user.id)
        .single();
      if (!l) return setState("denied");
      setUserId(auth.user.id);
      setF({
        title: l.title ?? "", description: l.description ?? "", type: l.type, property_type: l.property_type ?? "Flat",
        state: l.state ?? "Kaduna", area: l.area, address_note: l.address_note ?? "", bedrooms: l.bedrooms ?? "", bathrooms: l.bathrooms ?? "",
        price: l.price_per_year, agent_fee: l.agent_fee, legal_fee: l.legal_fee, agreement_fee: l.agreement_fee,
      });
      setPhotos([...(l.listing_photos ?? [])].sort((a: any, b: any) => a.position - b.position));
      setState("ok");
    })();
  }, [id]);

  const total = f ? (+f.price || 0) + (+f.agent_fee || 0) + (+f.legal_fee || 0) + (+f.agreement_fee || 0) : 0;
  const room = MAX_PHOTOS - photos.length;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setMsg("");
    if (photos.length + files.length === 0) return setMsg("A listing needs at least one photo.");
    setSaving(true);
    const supabase = createClient();

    const { error } = await supabase.from("listings").update({
      title: f.title, description: f.description, type: f.type, property_type: f.property_type,
      state: f.state, area: f.area.trim(), address_note: f.address_note,
      bedrooms: +f.bedrooms || null, bathrooms: +f.bathrooms || null,
      price_per_year: +f.price, agent_fee: +f.agent_fee || 0, legal_fee: +f.legal_fee || 0, agreement_fee: +f.agreement_fee || 0,
    }).eq("id", id);
    if (error) { setSaving(false); return setMsg(error.message); }

    for (const p of removed) {
      await supabase.from("listing_photos").delete().eq("id", p.id);
      const path = p.image_url.split("/listing-photos/")[1];
      if (path) await supabase.storage.from("listing-photos").remove([path]);
    }

    let pos = photos.reduce((m, p) => Math.max(m, p.position), -1) + 1;
    for (const file of files) {
      const blob = await shrink(file);
      const path = `${userId}/${id}/${pos}-${Date.now()}.jpg`;
      const up = await supabase.storage.from("listing-photos").upload(path, blob, { contentType: "image/jpeg" });
      if (up.error) { setSaving(false); return setMsg("Photo upload failed: " + up.error.message); }
      const url = supabase.storage.from("listing-photos").getPublicUrl(path).data.publicUrl;
      await supabase.from("listing_photos").insert({ listing_id: id, image_url: url, position: pos++ });
    }

    router.push("/dashboard");
  }

  return (
    <Light>
      <div className="wrap pb-28 pt-6">
        <p className="eyebrow mb-5">Agent dashboard</p>
        <h1 className="serif text-6xl leading-none text-[#13372d] md:text-7xl">
          Edit <span className="acc">listing</span>
        </h1>
        <p className="mb-12 mt-6 max-w-xl text-[17px] leading-8 text-[#6b7a70]">Update the details. Changes show on Abode NG straight away.</p>

        {state === "loading" && <p className="text-[#6b7a70]">Loading...</p>}
        {state === "denied" && <p className="text-[#4a5a50]">We could not find this listing in your account. Log in as the agent who posted it.</p>}

        {state === "ok" && f && (
          <form onSubmit={submit} className={card}>
            <div>
              <label className={lbl}>Title</label>
              <input className={field} required value={f.title} onChange={(e) => set("title", e.target.value)} />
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
                <select className={field} value={f.state} onChange={(e) => setF((p: any) => ({ ...p, state: e.target.value }))}>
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
              <input className={field} value={f.address_note} onChange={(e) => set("address_note", e.target.value)} />
            </div>

            <div className="grid gap-6 sm:grid-cols-2">
              <div><label className={lbl}>Bedrooms</label><input className={field} type="number" min={0} value={f.bedrooms} onChange={(e) => set("bedrooms", e.target.value)} /></div>
              <div><label className={lbl}>Bathrooms</label><input className={field} type="number" min={0} value={f.bathrooms} onChange={(e) => set("bathrooms", e.target.value)} /></div>
            </div>

            <div>
              <label className={lbl}>Description</label>
              <textarea className={areaCls} rows={4} value={f.description} onChange={(e) => set("description", e.target.value)} />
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
              <div className="grid grid-cols-4 gap-3">
                {photos.map((p) => (
                  <div key={p.id} className="relative">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={p.image_url} alt="" className="h-24 w-full object-cover" />
                    <button type="button" onClick={() => { setPhotos(photos.filter((x) => x.id !== p.id)); setRemoved([...removed, p]); }} className="absolute right-1 top-1 bg-[#13372d] px-2 text-sm text-[#f3ede0]">×</button>
                  </div>
                ))}
                {files.map((file, i) => (
                  <div key={i} className="relative">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={URL.createObjectURL(file)} alt="" className="h-24 w-full object-cover outline outline-2 outline-[#3d6b50]" />
                    <button type="button" onClick={() => setFiles(files.filter((_, j) => j !== i))} className="absolute right-1 top-1 bg-[#13372d] px-2 text-sm text-[#f3ede0]">×</button>
                  </div>
                ))}
              </div>
              {room - files.length > 0 && (
                <input type="file" accept="image/*" multiple onChange={(e) => setFiles([...files, ...Array.from(e.target.files ?? [])].slice(0, room))} className={`mt-5 ${fileCls}`} />
              )}
            </div>

            <div className="flex gap-3">
              <button disabled={saving} className="btn-dark h-[60px] flex-1 rounded-[3px] disabled:opacity-60">{saving ? "Saving..." : "Save changes"}</button>
              <button type="button" onClick={() => router.push("/dashboard")} className="h-[60px] rounded-[3px] border border-[#13372d] px-8 text-[12px] font-medium uppercase tracking-[0.18em] text-[#13372d]">Cancel</button>
            </div>
            {msg && <p className="text-sm text-[#a4472f]">{msg}</p>}
          </form>
        )}
      </div>
    </Light>
  );
}

export default function Page() {
  return (
    <Suspense fallback={null}>
      <EditListing />
    </Suspense>
  );
}
