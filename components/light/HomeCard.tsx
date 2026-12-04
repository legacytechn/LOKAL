"use client";

import Link from "next/link";
import { Heart } from "lucide-react";

export const naira = (n: number) =>
  n >= 1e12 ? `₦${+(n / 1e12).toFixed(1)}T` : n >= 1e9 ? `₦${+(n / 1e9).toFixed(1)}B` : n >= 1e6 ? `₦${+(n / 1e6).toFixed(1)}M` : `₦${Number(n).toLocaleString("en-NG")}`;

type Props = {
  l: any;
  href?: string;
  onClick?: (e: React.MouseEvent) => void;
  fav?: boolean;
  onFav?: (e: React.MouseEvent) => void;
  tall?: boolean;
  status?: string;
};

export default function HomeCard({ l, href, onClick, fav, onFav, tall = false, status }: Props) {
  const photo = [...(l.listing_photos ?? [])].sort((a: any, b: any) => a.position - b.position)[0];
  const total = Number(l.price_per_year) + Number(l.agent_fee) + Number(l.legal_fee) + Number(l.agreement_fee);
  const bits = [
    l.bedrooms != null ? `${l.bedrooms} bed${l.bedrooms === 1 ? "" : "s"}` : null,
    l.bathrooms != null ? `${l.bathrooms} bath${l.bathrooms === 1 ? "" : "s"}` : null,
  ].filter(Boolean) as string[];

  return (
    <Link href={href ?? `/listing/${l.id}`} onClick={onClick} className={`group block ${status === "Taken" ? "opacity-60" : ""}`}>
      <div className={`relative overflow-hidden bg-[#dcddca] ${tall ? "aspect-[4/5]" : "aspect-[5/4]"}`}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={photo ? photo.image_url : "/house-illustration.svg"} alt={l.title} className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.02]" />
        {onFav && (
          <button onClick={onFav} aria-label="Save home" className="absolute right-4 top-4 grid h-11 w-11 place-items-center rounded-full bg-[#faf7ef]/95">
            <Heart size={18} className={fav ? "fill-[#13372d] text-[#13372d]" : "text-[#13372d]"} />
          </button>
        )}
        {l.profiles?.is_verified && (
          <span className="absolute bottom-4 left-4 bg-[#faf7ef] px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.18em] text-[#3d6b50]">Verified</span>
        )}
      </div>

      <div className="mt-5 flex items-baseline justify-between gap-4">
        <h3 className="serif text-[26px] leading-tight text-[#13372d]">{l.title}</h3>
        <p className="shrink-0 text-[15px] font-medium text-[#13372d]">
          {naira(l.price_per_year)}
          <span className="ml-1 text-[13px] font-normal text-[#6b7a70]">{l.type === "rent" ? "/ yr" : ""}</span>
        </p>
      </div>
      <p className="mt-1 text-[14px] text-[#6b7a70]">{[l.address_note, l.area].filter(Boolean).join(", ")}</p>

      <div className="mt-5 border-t border-[#e0d8c6] pt-4">
        {bits.length > 0 && <p className="text-[13px] text-[#6b7a70]">{bits.join("     ")}</p>}
        <p className="mt-2 text-[13px] font-semibold text-[#3d6b50]">Total move-in ≈ {naira(total)}{status ? ` · ${status}` : ""}</p>
      </div>
    </Link>
  );
}
