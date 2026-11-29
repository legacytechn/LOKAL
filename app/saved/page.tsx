"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Heart, Check } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";

const naira = (n: number) =>
  n >= 1_000_000 ? `₦${+(n / 1_000_000).toFixed(1)}M` : `₦${Number(n).toLocaleString("en-NG")}`;

export default function SavedPage() {
  const [state, setState] = useState<"loading" | "ok" | "loggedout">("loading");
  const [items, setItems] = useState<any[]>([]);
  const [userId, setUserId] = useState("");

  useEffect(() => {
    (async () => {
      const supabase = createClient();
      const { data: auth } = await supabase.auth.getUser();
      if (!auth.user) return setState("loggedout");
      setUserId(auth.user.id);
      const { data: favs } = await supabase.from("favorites").select("listing_id").eq("user_id", auth.user.id);
      const ids = (favs ?? []).map((f: any) => f.listing_id);
      if (ids.length) {
        const { data } = await supabase
          .from("listings")
          .select("id,title,area,address_note,type,bedrooms,bathrooms,price_per_year,agent_fee,legal_fee,agreement_fee,profiles!listings_agent_id_fkey(is_verified),listing_photos(image_url,position)")
          .in("id", ids)
          .eq("status", "available");
        setItems(data ?? []);
      }
      setState("ok");
    })();
  }, []);

  async function unsave(e: React.MouseEvent, id: string) {
    e.preventDefault();
    e.stopPropagation();
    await createClient().from("favorites").delete().eq("user_id", userId).eq("listing_id", id);
    setItems((prev) => prev.filter((l) => l.id !== id));
  }

  return (
    <div className="min-h-screen bg-[#04100f] text-white" style={{ backgroundImage: "radial-gradient(60% 40% at 0% 0%, rgba(25,245,192,0.14), transparent)" }}>
      <Navbar />
      <main className="mx-auto max-w-7xl px-6">
        <h1 className="text-5xl font-extrabold">Saved <span className="text-[#19f5c0]">homes</span></h1>
        <p className="mt-2 text-white/60">Homes you have hearted, all in one place.</p>

        {state === "loading" && <p className="mt-8 text-white/60">Loading...</p>}
        {state === "loggedout" && (
          <div className="mt-8 rounded-2xl border border-white/10 bg-white/5 p-8 text-white/70">
            Log in on the home page to see your saved homes.
          </div>
        )}
        {state === "ok" && items.length === 0 && (
          <div className="mt-8 rounded-2xl border border-white/10 bg-white/5 p-10 text-center text-white/60">
            Nothing saved yet. Tap the heart on any home in <Link href="/browse" className="text-[#19f5c0]">Browse Homes</Link>.
          </div>
        )}

        <div className="mt-8 grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {items.map((l) => {
            const photo = [...(l.listing_photos ?? [])].sort((a: any, b: any) => a.position - b.position)[0];
            const total = Number(l.price_per_year) + Number(l.agent_fee) + Number(l.legal_fee) + Number(l.agreement_fee);
            return (
              <Link key={l.id} href={`/listing/${l.id}`} className="overflow-hidden rounded-2xl border border-white/10 bg-[#0d1a19] transition hover:border-[#19f5c0]/50">
                <div className="relative h-48 bg-gradient-to-br from-[#0f4d44] to-[#0a1f2e]">
                  {photo && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={photo.image_url} alt={l.title} className="h-full w-full object-cover" />
                  )}
                  <span className="absolute left-3 top-3 rounded-lg bg-black/70 px-3 py-1 text-xs font-semibold">For {l.type}</span>
                  <button onClick={(e) => unsave(e, l.id)} className="absolute right-3 top-3 grid h-10 w-10 place-items-center rounded-full bg-black/60">
                    <Heart size={18} className="fill-[#19f5c0] text-[#19f5c0]" />
                  </button>
                  {l.profiles?.is_verified && (
                    <span className="absolute bottom-3 left-3 flex items-center gap-1 rounded-lg bg-[#19f5c0] px-3 py-1 text-xs font-semibold text-black"><Check size={14} /> Verified agent</span>
                  )}
                </div>
                <div className="p-4">
                  <p className="text-2xl font-extrabold">{naira(l.price_per_year)}<span className="ml-1 text-sm font-normal text-white/60">{l.type === "rent" ? "/ year" : ""}</span></p>
                  <p className="text-xs text-[#19f5c0]">Total move-in: ≈ {naira(total)}</p>
                  <p className="mt-2 font-semibold">{l.title}</p>
                  <p className="text-sm text-white/50">{[l.address_note, l.area].filter(Boolean).join(", ")}</p>
                  <div className="mt-3 flex gap-4 border-t border-white/10 pt-3 text-sm text-white/70">
                    <span><b className="text-white">{l.bedrooms ?? "-"}</b> bed</span>
                    <span><b className="text-white">{l.bathrooms ?? "-"}</b> bath</span>
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      </main>
      <Footer />
    </div>
  );
}
