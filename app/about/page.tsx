import Link from "next/link";
import Light from "@/components/light/Page";

const stats = [
  ["500+", "Verified agents"],
  ["2,400+", "Homes listed"],
  ["36", "States covered"],
  ["24 hrs", "Fake listing review"],
];

const steps = [
  ["01", "Search", "Filter by area, yearly budget, bedrooms, and rent or sale."],
  ["02", "Check", "View photos, the total cost, and the agent's verified profile."],
  ["03", "Connect", "Call, WhatsApp or message the agent, then inspect before you pay."],
];

export default function About() {
  return (
    <Light>
      <section className="wrap grid items-center gap-12 pb-16 pt-10 md:grid-cols-[1.2fr_0.8fr]">
        <div>
          <p className="eyebrow mb-6">About Abode NG</p>
          <h1 className="serif text-5xl leading-[1.08] text-[#13372d] md:text-7xl">
            Homes you can <span className="acc">trust,</span> across Nigeria.
          </h1>
          <p className="mt-8 max-w-lg text-[17px] leading-8 text-[#6b7a70]">
            We help house seekers find real homes at honest prices, and help good agents get found. No fake listings, no hidden costs.
          </p>
        </div>
        <img src="/house-illustration.svg" alt="" className="ml-auto w-full max-w-[520px]" />
      </section>

      <section className="wrap">
        <div className="grid grid-cols-2 border-t border-[#13372d] md:grid-cols-4">
          {stats.map(([n, l], i) => (
            <div key={l} className={`border-b border-[#e0d8c6] py-8 ${i > 0 ? "md:border-l md:pl-7" : ""} ${i % 2 === 1 ? "border-l pl-7 md:pl-7" : ""}`}>
              <p className="serif text-5xl text-[#13372d]">{n}</p>
              <p className="label mt-3">{l}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="wrap grid gap-12 py-24 md:grid-cols-[0.8fr_1.2fr]">
        <h2 className="serif text-4xl leading-tight text-[#13372d] md:text-5xl">
          Finding a home shouldn't feel like a <span className="acc">gamble.</span>
        </h2>
        <div className="max-w-2xl">
          <p className="serif text-[26px] leading-[1.5] text-[#1a2b24]">
            Too many people have paid for a house that wasn't real, been shown a flat that was already taken, or found hidden fees only after paying. We built Abode NG to end that.
          </p>
          <p className="mt-8 leading-8 text-[#4a5a50]">
            Search by location, filter by your yearly budget, and see exactly what you'll pay before you pick up the phone. Every listing shows the total move-in cost: rent, agency fee, legal fee and caution deposit.
          </p>
          <p className="mt-5 leading-8 text-[#4a5a50]">
            Agents earn a verified badge by submitting a valid ID that our team reviews. Listings expire unless the agent confirms they're still available, and one tap reports anything that looks wrong.
          </p>
        </div>
      </section>

      <section className="wrap pb-28">
        <h2 className="serif mb-14 text-4xl text-[#13372d] md:text-5xl">How it works</h2>
        <div className="grid gap-10 md:grid-cols-3">
          {steps.map(([n, t, d]) => (
            <div key={n} className="border-t border-[#13372d] pt-6">
              <p className="eyebrow mb-6">{n}</p>
              <h3 className="serif text-3xl text-[#13372d]">{t}</h3>
              <p className="mt-4 max-w-xs text-[15px] leading-7 text-[#6b7a70]">{d}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="bg-[#13372d]">
        <div className="wrap flex flex-col items-start justify-between gap-8 py-20 md:flex-row md:items-center">
          <div>
            <h2 className="serif text-4xl text-[#f3ede0] md:text-6xl">
              Ready to find your <span className="italic text-[#9db8a4]">next home?</span>
            </h2>
            <p className="mt-4 text-[#b9c7bd]">Browse verified homes across Nigeria today.</p>
          </div>
          <Link href="/browse" className="btn-line px-9 py-5">Browse Homes</Link>
        </div>
      </section>
      <div className="h-24" />
    </Light>
  );
}
