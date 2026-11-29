export default function Avatar({ src, name, className = "" }: { src?: string | null; name?: string | null; className?: string }) {
  const initials = (name ?? "?").split(" ").filter(Boolean).map((w) => w[0]).slice(0, 2).join("").toUpperCase();
  return (
    <div className={`grid shrink-0 place-items-center overflow-hidden rounded-full bg-gradient-to-br from-[#19f5c0] to-[#0f6b5a] font-bold text-black ${className}`}>
      {src ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={src} alt={name ?? ""} className="h-full w-full object-cover" />
      ) : (
        initials
      )}
    </div>
  );
}
