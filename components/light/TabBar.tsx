"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, Search, Heart, Mail, User } from "lucide-react";
import { useMe } from "@/lib/useMe";

export default function TabBar() {
  const path = usePathname();
  const { ready, me, unread } = useMe();
  if (!ready || !me) return null;

  const agent = me.role === "agent";
  const tabs = agent
    ? [
        { href: "/dashboard", label: "Home", Icon: Home },
        { href: "/browse", label: "Browse", Icon: Search },
        { href: "/messages", label: "Messages", Icon: Mail },
        { href: "/profile", label: "Account", Icon: User },
      ]
    : [
        { href: "/", label: "Home", Icon: Home },
        { href: "/browse", label: "Browse", Icon: Search },
        { href: "/saved", label: "Saved", Icon: Heart },
        { href: "/messages", label: "Messages", Icon: Mail },
        { href: "/profile", label: "Account", Icon: User },
      ];

  const on = (h: string) => (h === "/" ? path === "/" : path.startsWith(h));

  return (
    <nav className="fixed inset-x-0 bottom-0 z-50 border-t border-[#e0d8c6] bg-[#faf7ef] pb-[env(safe-area-inset-bottom)] md:hidden">
      <div className="flex">
        {tabs.map(({ href, label, Icon }) => (
          <Link key={label} href={href} className={`relative flex flex-1 flex-col items-center gap-1 py-3 text-[11px] tracking-[0.06em] ${on(href) ? "font-semibold text-[#13372d]" : "text-[#6b7a70]"}`}>
            <Icon size={20} strokeWidth={1.5} />
            {label}
            {href === "/messages" && unread > 0 && (
              <span className="absolute right-[22%] top-1.5 grid h-[18px] min-w-[18px] place-items-center rounded-full bg-[#13372d] px-1 text-[10px] font-semibold text-[#f3ede0]">{unread}</span>
            )}
          </Link>
        ))}
      </div>
    </nav>
  );
}
