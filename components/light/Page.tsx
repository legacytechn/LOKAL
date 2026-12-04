import LNav from "./Nav";
import LFooter from "./Footer";

export default function Light({ children }: { children: React.ReactNode }) {
  return (
    <div className="abode-light flex min-h-screen flex-col">
      <LNav />
      <main className="flex-1">{children}</main>
      <LFooter />
    </div>
  );
}
