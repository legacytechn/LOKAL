import Link from "next/link";
import { Logo } from "./Nav";

export default function LFooter() {
  return (
    <footer className="border-t border-[#e0d8c6]">
      <div className="wrap flex flex-col items-center justify-between gap-5 py-10 text-[13px] text-[#6b7a70] sm:flex-row">
        <Logo muted />
        <div className="flex gap-9">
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
