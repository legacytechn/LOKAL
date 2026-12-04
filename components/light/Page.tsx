import LNav from "./Nav";
import LFooter from "./Footer";
import TabBar from "./TabBar";

export default function Light({ children }: { children: React.ReactNode }) {
  return (
    <div className="abode-light flex min-h-screen flex-col pb-[76px] md:pb-0">
      <LNav />
      <main className="flex-1">{children}</main>
      <LFooter />
      <TabBar />
    </div>
  );
}
