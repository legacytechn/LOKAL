"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Newsreader } from "next/font/google";
import { createClient } from "@/lib/supabase/client";
import { useMe, refreshMe } from "@/lib/useMe";

export const serif = Newsreader({ subsets: ["latin"], style: ["normal", "italic"], variable: "--font-serif" });

/**
 * Route map. Pages we've rebuilt point to /v2/...; the rest still point at the live pages.
 * When we go live, change these values (e.g. home: "/") and move app/v2/* up one level.
 */
export const R = {
  home: "/v2",
  browse: "/v2/browse",
  listing: (id: string) => `/v2/listing/${id}`,
  agent: (id: string) => `/agent/${id}`,
  login: "/login",
  register: "/login?tab=register",
  dashboard: "/v2/dashboard",
  messages: "/v2/messages",
};

export const naira = (n: number) =>
  n >= 1e12 ? `₦${+(n / 1e12).toFixed(1)}T` : n >= 1e9 ? `₦${+(n / 1e9).toFixed(1)}B` : n >= 1e6 ? `₦${+(n / 1e6).toFixed(1)}M` : `₦${Number(n).toLocaleString("en-NG")}`;

const TONES = [["#dde5da", "#b9ccbd"], ["#e4e1cf", "#cfd2bb"], ["#d5e0dd", "#b6cabf"]];

export function Scene({ tone = 0 }: { tone?: number }) {
  const [a, b] = TONES[tone % 3];
  const id = `sky${tone % 3}`;
  return (
    <svg viewBox="0 0 400 500" preserveAspectRatio="xMidYMax slice" className="h-full w-full" aria-hidden="true">
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={a} />
          <stop offset="1" stopColor={b} />
        </linearGradient>
      </defs>
      <rect width="400" height="500" fill={`url(#${id})`} />
      <circle cx="335" cy="70" r="34" fill="#e8eee5" />
      <rect y="410" width="400" height="90" fill="#6c8670" />
      <rect y="410" width="400" height="12" fill="#8aa08c" />
      <rect x="62" y="300" width="240" height="115" fill="#f4eee0" />
      <rect x="76" y="312" width="100" height="80" fill="#eee3c6" />
      <rect x="188" y="312" width="100" height="80" fill="#f0e8d0" />
      <rect x="116" y="224" width="210" height="88" fill="#14372e" />
      <rect x="128" y="236" width="86" height="54" fill="#ddd3b5" />
      <rect x="226" y="236" width="86" height="54" fill="#8d947c" />
      <rect x="50" y="296" width="250" height="10" fill="#14372e" />
      <circle cx="318" cy="318" r="30" fill="#3e6b52" />
      <rect x="315" y="338" width="6" height="76" fill="#2a4a3a" />
    </svg>
  );
}

export function VerifiedTag() {
  return (
    <span className="inline-flex items-center gap-1 bg-[#faf7ef] px-2.5 py-1 text-[10px] font-medium uppercase tracking-[0.14em] text-[#3e6b52]">
      ✓ Verified
    </span>
  );
}

export function ListingCard({ l, i = 0, ratio = "aspect-[4/5]" }: { l: any; i?: number; ratio?: string }) {
  const photo = [...(l.listing_photos ?? [])].sort((x: any, y: any) => x.position - y.position)[0];
  const total = Number(l.price_per_year) + Number(l.agent_fee) + Number(l.legal_fee) + Number(l.agreement_fee);
  return (
    <Link href={R.listing(l.id)} className="group block">
      <div className={`relative overflow-hidden ${ratio}`}>
        {photo ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={photo.image_url} alt={l.title} className="h-full w-full object-cover" />
        ) : (
          <Scene tone={i} />
        )}
        {l.profiles?.is_verified && (
          <div className="absolute bottom-3 left-3"><VerifiedTag /></div>
        )}
      </div>
      <div className="mt-4 flex items-baseline justify-between gap-4 border-b border-[#ddd6c4] pb-3">
        <div>
          <h3 className="font-[family-name:var(--font-serif)] text-[24px] leading-tight group-hover:underline">{l.title}</h3>
          <p className="mt-1 text-[14px] text-[#5f6f64]">{[l.address_note, l.area].filter(Boolean).join(", ")}</p>
        </div>
        <p className="whitespace-nowrap text-[15px] font-medium">
          {naira(l.price_per_year)}
          <span className="text-[#5f6f64]">{l.type === "rent" ? " / yr" : ""}</span>
        </p>
      </div>
      <p className="mt-3 text-[13px] text-[#5f6f64]">
        {l.bedrooms ?? "-"} beds &nbsp;&nbsp; {l.bathrooms ?? "-"} baths
      </p>
      <p className="mt-1 text-[13px] font-medium text-[#3e6b52]">Total move-in ≈ {naira(total)}</p>
    </Link>
  );
}

type Item = { href: string; label: string };
const PUBLIC: Item[] = [
  { href: R.home, label: "Home" },
  { href: R.browse, label: "Browse Homes" },
  { href: "/about", label: "About" },
  { href: "/help", label: "Help" },
  { href: "/contact", label: "Contact" },
];
const AGENT: Item[] = [
  { href: R.dashboard, label: "Home" },
  { href: R.messages, label: "Messages" },
  { href: "/profile", label: "Profile" },
];
const USER: Item[] = [
  { href: R.browse, label: "Home" },
  { href: "/saved", label: "Saved" },
  { href: R.messages, label: "Messages" },
  { href: "/profile", label: "Profile" },
];

export function Logo() {
  return (
    <span className="font-[family-name:var(--font-serif)] text-[24px] tracking-[0.38em] text-[#14372e]">
      ABODE<sup className="ml-1 align-super text-[9px] tracking-[0.2em] text-[#3e6b52]">NG</sup>
    </span>
  );
}

export function Navbar() {
  const path = usePathname();
  const router = useRouter();
  const { ready, me, unread } = useMe();
  const name = me ? (me.full_name?.split(" ")[0] ?? "Account") : null;
  const role = me?.role ?? null;
  const [open, setOpen] = useState(false);
  useEffect(() => { setOpen(false); }, [path]);

  const links = !ready ? [] : !name ? PUBLIC : role === "agent" ? AGENT : USER;
  const logoHref = !name ? R.home : role === "agent" ? R.dashboard : R.browse;
  const active = (l: Item) => (l.href === R.home ? path === R.home : path.startsWith(l.href));

  async function logout() {
    await createClient().auth.signOut();
    await refreshMe();
    router.push(R.home);
  }

  return (
    <header className="relative mx-auto max-w-[1240px] px-6 py-7">
      <div className="flex items-center justify-between">
        <Link href={logoHref}><Logo /></Link>

        <nav className="hidden gap-10 text-[15px] md:flex">
          {links.map((l) => (
            <Link key={l.href + l.label} href={l.href} className={`pb-1 ${active(l) ? "border-b border-[#14372e]" : "text-[#14372e]/80 hover:text-[#14372e]"}`}>
              {l.label}
              {l.href === R.messages && unread > 0 && (
                <span className="ml-2 rounded-full bg-[#14372e] px-2 py-0.5 text-[11px] text-[#f3ede0]">{unread}</span>
              )}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-5 text-[14px]">
          {name ? (
            <>
              <Link href="/profile" className="hidden sm:inline">Hi, {name}</Link>
              <button onClick={logout} className="hidden border-b border-[#14372e] md:block">Logout</button>
            </>
          ) : (
            <>
              <Link href={R.login} className="hidden sm:inline">Login</Link>
              <Link href={R.register} className="rounded-full bg-[#14372e] px-6 py-3 text-[12px] uppercase tracking-[0.18em] text-[#f3ede0]">Register</Link>
            </>
          )}
          <button onClick={() => setOpen(!open)} aria-label="Menu" className="grid h-10 w-10 place-items-center border border-[#ddd6c4] md:hidden">
            {open ? "✕" : "☰"}
          </button>
        </div>
      </div>

      {open && (
        <div className="absolute inset-x-6 top-full z-40 border border-[#ddd6c4] bg-[#faf7ef] p-3 shadow-lg md:hidden">
          {links.map((l) => (
            <Link key={l.href + l.label} href={l.href} className="block px-4 py-3">{l.label}</Link>
          ))}
          {name ? (
            <button onClick={logout} className="block w-full px-4 py-3 text-left">Logout</button>
          ) : (
            <Link href={R.login} className="block px-4 py-3">Login</Link>
          )}
        </div>
      )}
    </header>
  );
}

export function Footer() {
  return (
    <footer className="mt-24 border-t border-[#ddd6c4]">
      <div className="mx-auto flex max-w-[1240px] flex-col items-center justify-between gap-4 px-6 py-10 text-[13px] text-[#5f6f64] sm:flex-row">
        <Logo />
        <div className="flex gap-7">
          <Link href="/about">About</Link>
          <Link href="/help">Help</Link>
          <Link href="/contact">Contact</Link>
          <Link href="/terms">Terms</Link>
          <Link href="/privacy">Privacy</Link>
        </div>
        <p>© 2026 Abode NG</p>
      </div>
    </footer>
  );
}

export function BottomNav() {
  const path = usePathname();
  const { ready, me, unread } = useMe();
  if (!ready) return null;
  const tabs: [string, string, string][] =
    me?.role === "agent"
      ? [[R.home, "Home", "⌂"], [R.dashboard, "Dashboard", "▤"], ["/dashboard/new", "Add", "+"], [R.messages, "Messages", "✉"], ["/profile", "Account", "☺"]]
      : [[R.home, "Home", "⌂"], [R.browse, "Browse", "⌕"], ["/saved", "Saved", "♡"], [R.messages, "Messages", "✉"], [me ? "/profile" : R.login, "Account", "☺"]];
  return (
    <nav className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 border-t border-[#ddd6c4] bg-[#faf7ef] pb-[env(safe-area-inset-bottom)] md:hidden">
      {tabs.map(([href, label, icon]) => {
        const on = href === R.home ? path === R.home : path.startsWith(href.split("?")[0]);
        return (
          <Link key={label} href={href} className={`relative flex flex-col items-center gap-1 py-3 text-[11px] ${on ? "font-semibold text-[#14372e]" : "text-[#5f6f64]"}`}>
            <span className="text-[18px] leading-none">{icon}</span>
            {label}
            {label === "Messages" && unread > 0 && (
              <span className="absolute right-[22%] top-1.5 rounded-full bg-[#14372e] px-1.5 text-[10px] text-[#f3ede0]">{unread}</span>
            )}
          </Link>
        );
      })}
    </nav>
  );
}

export default function Shell({ children }: { children: React.ReactNode }) {
  return (
    <div className={`${serif.variable} min-h-screen pb-20 md:pb-0 bg-[#f3ede0] text-[#14372e]`}>
      <Navbar />
      {children}
      <Footer />
      <BottomNav />
    </div>
  );
}
