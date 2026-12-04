"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { Logo } from "@/components/light/Nav";

const NAV = [
  { href: "/admin/verification", label: "Verification" },
  { href: "/admin/reports", label: "Reports" },
  { href: "/admin/listings", label: "Listings" },
  { href: "/admin/users", label: "Users" },
  { href: "/admin/messages", label: "Messages" },
];

export default function AdminShell({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const path = usePathname();
  const [state, setState] = useState<"loading" | "ok" | "denied">("loading");
  const [initials, setInitials] = useState("AD");

  useEffect(() => {
    (async () => {
      const supabase = createClient();
      const { data: auth } = await supabase.auth.getUser();
      if (!auth.user) return setState("denied");
      const { data: me } = await supabase.from("profiles").select("is_admin,full_name").eq("id", auth.user.id).single();
      if (!me?.is_admin) return setState("denied");
      const i = (me.full_name ?? "Admin").split(" ").filter(Boolean).map((w: string) => w[0]).slice(0, 2).join("").toUpperCase();
      setInitials(i || "AD");
      setState("ok");
    })();
  }, []);

  async function logout() {
    await createClient().auth.signOut();
    router.push("/admin/login");
  }

  const on = (h: string) => path.startsWith(h);

  return (
    <div className="abode-light min-h-screen pb-[84px] md:pb-0">
      <header>
        <div className="wrap flex items-center justify-between py-7">
          <div className="flex items-center gap-4">
            <Logo />
            <span className="bg-[#13372d] px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.18em] text-[#f3ede0]">Admin</span>
          </div>
          <nav className="hidden gap-10 text-[14px] md:flex">
            {NAV.map((n) => (
              <Link key={n.href} href={n.href} className={`pb-1 ${on(n.href) ? "border-b border-[#13372d] text-[#13372d]" : "text-[#1a2b24]/90 hover:text-[#13372d]"}`}>{n.label}</Link>
            ))}
          </nav>
          <div className="flex items-center gap-4 text-[14px]">
            <button onClick={logout} className="hidden text-[13px] text-[#6b7a70] hover:text-[#13372d] sm:block">Logout</button>
            <span className="grid h-11 w-11 place-items-center rounded-full bg-[#13372d] text-[13px] tracking-wide text-[#f3ede0]">{initials}</span>
          </div>
        </div>
      </header>

      <main className="wrap pb-24">
        {state === "loading" && <p className="py-10 text-[#6b7a70]">Loading...</p>}
        {state === "denied" && (
          <p className="py-10 text-[#4a5a50]">
            This area is for Abode NG admins only. <Link href="/admin/login" className="border-b border-[#13372d] text-[#13372d]">Admin login</Link>
          </p>
        )}
        {state === "ok" && children}
      </main>

      {state === "ok" && (
        <nav className="fixed inset-x-0 bottom-0 z-50 border-t border-[#e0d8c6] bg-[#faf7ef] pb-[env(safe-area-inset-bottom)] md:hidden">
          <div className="flex">
            {NAV.map((n) => (
              <Link key={n.href} href={n.href} className={`flex-1 px-1 py-4 text-center text-[11px] tracking-[0.04em] ${on(n.href) ? "font-semibold text-[#13372d]" : "text-[#6b7a70]"}`}>{n.label}</Link>
            ))}
          </div>
        </nav>
      )}
    </div>
  );
}
