"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Menu, X } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import Avatar from "@/components/Avatar";
import { useMe, refreshMe } from "@/lib/useMe";

type Item = { href: string; label: string };

const PUBLIC: Item[] = [
  { href: "/", label: "Home" },
  { href: "/browse", label: "Browse Homes" },
  { href: "/about", label: "About" },
  { href: "/help", label: "Help" },
  { href: "/contact", label: "Contact" },
];
const AGENT: Item[] = [
  { href: "/browse", label: "Browse Homes" },
  { href: "/dashboard", label: "Dashboard" },
  { href: "/messages", label: "Messages" },
  { href: "/help", label: "Help" },
];
const USER: Item[] = [
  { href: "/browse", label: "Browse Homes" },
  { href: "/saved", label: "Saved" },
  { href: "/messages", label: "Messages" },
  { href: "/help", label: "Help" },
];

export function Logo({ muted = false }: { muted?: boolean }) {
  return (
    <span className={`serif text-[22px] tracking-[0.32em] ${muted ? "text-[#6b7a70]" : "text-[#13372d]"}`}>
      ABODE<sup className="ml-1 align-super text-[9px] font-semibold tracking-[0.15em] text-[#3d6b50]">NG</sup>
    </span>
  );
}

export default function LNav() {
  const path = usePathname();
  const router = useRouter();
  const { ready, me, unread } = useMe();
  const name = me ? (me.full_name?.split(" ")[0] ?? "Account") : null;
  const role = me?.role ?? null;
  const [open, setOpen] = useState(false);

  useEffect(() => { setOpen(false); }, [path]);

  async function logout() {
    setOpen(false);
    await createClient().auth.signOut();
    await refreshMe();
    router.push("/");
  }

  const links = !ready ? [] : !name ? PUBLIC : role === "agent" ? AGENT : USER;
  const home = !name ? "/" : role === "agent" ? "/dashboard" : "/browse";
  const active = (l: Item, i: number) => {
    const first = links.findIndex((x) => x.href === l.href) === i;
    if (!first) return false;
    return l.href === "/" ? path === "/" : path.startsWith(l.href);
  };

  return (
    <header className="relative">
      <div className="wrap flex items-center justify-between py-7">
        <Link href={home}><Logo /></Link>

        <nav className="hidden gap-10 text-[14px] md:flex">
          {links.map((l, i) => (
            <Link
              key={l.label}
              href={l.href}
              className={`pb-1 ${active(l, i) ? "border-b border-[#13372d] text-[#13372d]" : "text-[#1a2b24]/90 hover:text-[#13372d]"}`}
            >
              {l.label}{l.href === "/messages" && unread > 0 ? ` (${unread})` : ""}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-4 text-[14px]">
          {name ? (
            <>
              <Link href="/profile" className="flex items-center gap-3">
                <span className="hidden sm:inline">{name}</span>
                <Avatar src={me?.avatar_url ?? null} name={name} tone="light" className="h-11 w-11 text-sm" />
              </Link>
              <button onClick={logout} className="hidden text-[13px] text-[#6b7a70] hover:text-[#13372d] md:block">Logout</button>
            </>
          ) : (
            <>
              <Link href="/login" className="hidden sm:block">Login</Link>
              <Link href="/login?tab=register" className="rounded-full bg-[#13372d] px-6 py-3 text-[12px] font-medium uppercase tracking-[0.14em] text-[#f3ede0]">Register</Link>
            </>
          )}
          <button onClick={() => setOpen(!open)} aria-label="Menu" className="grid h-10 w-10 place-items-center rounded-lg border border-[#13372d]/30 md:hidden">
            {open ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
      </div>

      {open && (
        <div className="absolute inset-x-6 top-full z-40 rounded-xl border border-[#e4dccb] bg-[#faf7ef] p-3 shadow-xl md:hidden">
          {links.map((l) => (
            <Link key={l.label} href={l.href} className="block rounded-lg px-4 py-3 text-[#1a2b24]">{l.label}</Link>
          ))}
          {name ? <button onClick={logout} className="mt-1 w-full rounded-lg px-4 py-3 text-left text-[#6b7a70]">Logout</button> : <Link href="/login" className="mt-1 block rounded-lg px-4 py-3 text-[#6b7a70]">Login</Link>}
        </div>
      )}
    </header>
  );
}
