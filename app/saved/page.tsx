"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import Light from "@/components/light/Page";
import HomeCard from "@/components/light/HomeCard";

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
          .select("id,status,title,area,address_note,type,bedrooms,bathrooms,price_per_year,agent_fee,legal_fee,agreement_fee,profiles!listings_agent_id_fkey(is_verified),listing_photos(image_url,position)")
          .in("id", ids)
          .in("status", ["available", "taken"]);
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
    <Light>
      <div className="wrap pb-28 pt-6">
        <p className="eyebrow mb-5">Your shortlist</p>
        <h1 className="serif text-6xl leading-none text-[#13372d] md:text-8xl">
          Saved <span className="acc">homes</span>
        </h1>
        <p className="mt-8 text-[17px] text-[#6b7a70]">{state === "ok" ? `${items.length} home${items.length === 1 ? "" : "s"} saved. We flag any that are taken.` : "Homes you have hearted, all in one place."}</p>

        {state === "loading" && <p className="mt-12 text-[#6b7a70]">Loading...</p>}
        {state === "loggedout" && (
          <p className="mt-12 text-[#4a5a50]">
            <Link href="/login" className="border-b border-[#13372d] text-[#13372d]">Log in</Link> to see your saved homes.
          </p>
        )}
        {state === "ok" && items.length === 0 && (
          <p className="mt-12 text-[#4a5a50]">
            Nothing saved yet. Tap the heart on any home in <Link href="/browse" className="border-b border-[#13372d] text-[#13372d]">Browse Homes</Link>.
          </p>
        )}

        <div className="mt-14 grid gap-x-8 gap-y-14 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((l) => (
            <HomeCard key={l.id} l={l} fav onFav={(e) => unsave(e, l.id)} status={l.status === "taken" ? "Taken" : undefined} />
          ))}
        </div>
      </div>
    </Light>
  );
}
