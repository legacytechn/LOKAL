"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Menu, X } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import Avatar from "./Avatar";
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
  { href: "/dashboard", label: "Home" },
  { href: "/messages", label: "Messages" },
  { href: "/profile", label: "Profile" },
];
const USER: Item[] = [
  { href: "/browse", label: "Home" },
  { href: "/saved", label: "Saved" },
  { href: "/messages", label: "Messages" },
  { href: "/profile", label: "Profile" },
];

export default function Navbar() {
  const path = usePathname();
  const router = useRouter();
  const { ready, me, unread } = useMe();
  const name = me ? (me.full_name?.split(" ")[0] ?? "Account") : null;
  const role = me?.role ?? null;
  const avatar = me?.avatar_url ?? null;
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
  const isActive = (l: Item) => (l.href === "/" ? path === "/" : path.startsWith(l.href));
  const badge = (l: Item) =>
    l.href === "/messages" && unread > 0 ? (
      <span className="ml-2 rounded-full bg-[#19f5c0] px-2 py-0.5 text-xs font-semibold text-black">{unread}</span>
    ) : null;

  return (
    <nav className="relative mx-auto max-w-7xl px-6 py-5">
      <div className="flex items-center justify-between">
        <Link href={home}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/logo.png" alt="Abode NG" className="h-11 w-auto" />
        </Link>

        <div className="hidden gap-8 text-sm md:flex">
          {links.map((l) => (
            <Link key={l.href} href={l.href} className={isActive(l) ? "border-b-2 border-[#19f5c0] pb-1 text-[#19f5c0]" : "text-white/80 hover:text-white"}>
              {l.label}{badge(l)}
            </Link>
          ))}
        </div>

        <div className="flex items-center gap-3 text-sm">
          {name ? (
            <>
              <Link href="/profile" className="flex items-center gap-2 text-white/80">
                <Avatar src={avatar} name={name} className="h-9 w-9 text-sm" />
                <span className="hidden sm:inline">Hi, {name}</span>
              </Link>
              <button onClick={logout} className="hidden rounded-lg border border-white/30 px-5 py-2 hover:bg-white/10 md:block">Logout</button>
            </>
          ) : (
            <>
              <Link href="/login" className="hidden rounded-lg border border-white/30 px-5 py-2 hover:bg-white/10 sm:block">Login</Link>
              <Link href="/" className="rounded-lg bg-[#19f5c0] px-5 py-2 font-semibold text-black">Register</Link>
            </>
          )}
          <button onClick={() => setOpen(!open)} aria-label="Menu" className="grid h-10 w-10 place-items-center rounded-lg border border-white/20 md:hidden">
            {open ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
      </div>

      {open && (
        <div className="absolute inset-x-6 top-full z-40 mt-1 rounded-2xl border border-white/10 bg-[#0b1514] p-3 shadow-2xl md:hidden">
          {links.map((l) => (
            <Link key={l.href} href={l.href} onClick={() => setOpen(false)} className={`flex items-center justify-between rounded-xl px-4 py-3 ${isActive(l) ? "bg-[#19f5c0]/10 text-[#19f5c0]" : "text-white/80"}`}>
              <span>{l.label}</span>{badge(l)}
            </Link>
          ))}
          {name ? (
            <button onClick={logout} className="mt-2 w-full rounded-xl border border-white/15 px-4 py-3 text-left text-white/80">Logout</button>
          ) : (
            <Link href="/login" onClick={() => setOpen(false)} className="mt-2 block rounded-xl border border-white/15 px-4 py-3 text-white/80">Login</Link>
          )}
        </div>
      )}
    </nav>
  );
}
