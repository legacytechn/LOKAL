import Link from "next/link";

export default function Footer() {
  return (
    <footer className="mx-auto mt-16 max-w-7xl border-t border-white/10 px-6 py-8 text-sm text-white/60">
      <div className="flex flex-col items-center justify-between gap-3 sm:flex-row">
        <p>© 2026 Abode NG · Live Better. Live Abode.</p>
        <div className="flex gap-6">
          <Link href="/terms">Terms</Link>
          <Link href="/privacy">Privacy</Link>
          <Link href="/help">Help</Link>
          <Link href="/contact">Contact</Link>
        </div>
      </div>
    </footer>
  );
}
