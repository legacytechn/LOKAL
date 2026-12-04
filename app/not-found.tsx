import Link from "next/link";
import Light from "@/components/light/Page";

export default function NotFound() {
  return (
    <Light>
      <div className="wrap relative pb-32 pt-10 text-center md:pt-20">
        <p className="serif pointer-events-none select-none text-[180px] leading-none text-[#dbd4c2] md:text-[300px]">404</p>
        <div className="-mt-16 md:-mt-28">
          <h1 className="serif text-5xl leading-[1.1] text-[#13372d] md:text-7xl">
            We can't find that <span className="acc">page.</span>
          </h1>
          <p className="mx-auto mt-6 max-w-md text-[17px] leading-8 text-[#6b7a70]">
            The link may be broken, or the home you're looking for may have been taken or removed.
          </p>
          <div className="mx-auto mt-10 flex max-w-md flex-col gap-3 md:max-w-none md:flex-row md:justify-center">
            <Link href="/browse" className="btn-dark flex h-[60px] items-center justify-center rounded-[3px] px-12">Browse homes</Link>
            <Link href="/" className="flex h-[60px] items-center justify-center rounded-[3px] border border-[#13372d] px-12 text-[12px] font-medium uppercase tracking-[0.18em] text-[#13372d]">Go to home</Link>
          </div>
        </div>
      </div>
    </Light>
  );
}
