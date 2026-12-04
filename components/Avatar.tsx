export default function Avatar({ src, name, className = "", tone = "dark" }: { src?: string | null; name?: string | null; className?: string; tone?: "dark" | "light" }) {
  const initials = (name ?? "?").split(" ").filter(Boolean).map((w) => w[0]).slice(0, 2).join("").toUpperCase();
  const look = tone === "light" ? "bg-[#13372d] font-medium tracking-wide text-[#f3ede0]" : "bg-gradient-to-br from-[#19f5c0] to-[#0f6b5a] font-bold text-black";
  return (
    <div className={`grid shrink-0 place-items-center overflow-hidden rounded-full ${look} ${className}`}>
      {src ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={src} alt={name ?? ""} className="h-full w-full object-cover" />
      ) : (
        initials
      )}
    </div>
  );
}
