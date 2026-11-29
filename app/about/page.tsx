import Link from "next/link";
import Shell from "@/components/Shell";

export default function About() {
  return (
    <Shell>
      <div className="max-w-3xl">
        <h1 className="text-5xl font-extrabold">About <span className="text-[#19f5c0]">Abode NG</span></h1>
        <p className="mt-6 text-3xl font-bold leading-snug">Finding a home in Nigeria shouldn&apos;t feel like a gamble.</p>
        <div className="mt-6 space-y-5 text-lg leading-relaxed text-white/70">
          <p>Too many people have paid for a house that wasn&apos;t real, been shown a flat that was already taken, or found out about hidden fees only after they&apos;d paid. We built Abode NG to end that.</p>
          <p>Abode NG is a home-finding platform where you can search by location, filter by your yearly budget, and see exactly what you&apos;ll pay before you pick up the phone. Every listing shows the total move-in cost: rent, agency fee, legal fee, and caution deposit. You&apos;ll know the full price upfront.</p>
          <p>Every agent on Abode NG can earn a verified badge by submitting a valid ID, which our team reviews. Listings expire unless the agent confirms they&apos;re still available, so you&apos;re not chasing homes that are long gone. And if something looks wrong, one tap reports it, and we review it and take action.</p>
          <p>We&apos;re here for house seekers who want honesty, and for good agents who want to be found for the right reasons.</p>
        </div>
        <p className="mt-8 text-2xl font-semibold">Live Better. <span className="text-[#19f5c0]">Live Abode.</span></p>
        <Link href="/browse" className="mt-8 inline-flex h-14 items-center rounded-xl bg-[#19f5c0] px-8 text-lg font-semibold text-black">Browse Homes →</Link>
      </div>
    </Shell>
  );
}
