import Navbar from "./Navbar";
import Footer from "./Footer";

export default function Shell({ children, narrow = false }: { children: React.ReactNode; narrow?: boolean }) {
  return (
    <div className="min-h-screen bg-[#04100f] text-white" style={{ backgroundImage: "radial-gradient(60% 40% at 0% 0%, rgba(25,245,192,0.14), transparent)" }}>
      <Navbar />
      <main className={`mx-auto px-6 ${narrow ? "max-w-lg" : "max-w-7xl"}`}>{children}</main>
      <Footer />
    </div>
  );
}
