"use client";

import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export default function AdminShell({ children }: { children: React.ReactNode }) {
  const router = useRouter();

  async function logout() {
    await createClient().auth.signOut();
    router.push("/admin/login");
  }

  return (
    <div className="min-h-screen bg-[#04100f] text-white">
      <header className="border-b border-white/10">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4">
          <p className="text-xl font-extrabold tracking-widest">Abode NG <span className="ml-2 rounded-md bg-[#19f5c0] px-2 py-0.5 text-xs font-semibold tracking-normal text-black">ADMIN</span></p>
          <button onClick={logout} className="rounded-lg border border-white/30 px-5 py-2 text-sm hover:bg-white/10">Logout</button>
        </div>
      </header>
      <main className="mx-auto max-w-7xl px-6 py-8">{children}</main>
    </div>
  );
}
