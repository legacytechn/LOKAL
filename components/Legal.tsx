import Shell from "./Shell";

export type Section = { title: string; body: (string | string[])[] };

export default function Legal({ title, sections }: { title: string; sections: Section[] }) {
  return (
    <Shell>
      <h1 className="text-5xl font-extrabold">{title}</h1>
      <p className="mt-4 inline-block rounded-lg border border-white/10 bg-white/5 px-3 py-1 text-sm text-white/60">Last updated: 28 November 2026 · Draft</p>
      <div className="mt-8 grid gap-10 lg:grid-cols-[280px_1fr]">
        <nav className="h-fit rounded-2xl border border-white/10 bg-white/5 p-5 lg:sticky lg:top-6">
          {sections.map((s, i) => (
            <a key={s.title} href={`#s${i + 1}`} className="block border-b border-white/10 py-3 text-sm text-white/70 last:border-b-0 hover:text-[#19f5c0]">{i + 1}. {s.title}</a>
          ))}
        </nav>
        <article className="space-y-8">
          {sections.map((s, i) => (
            <section key={s.title} id={`s${i + 1}`} className="scroll-mt-6">
              <h2 className="text-2xl font-bold">{i + 1}. {s.title}</h2>
              <div className="mt-2 space-y-3 text-white/70">
                {s.body.map((b, j) =>
                  Array.isArray(b) ? (
                    <ul key={j} className="list-disc space-y-2 pl-6">{b.map((li) => <li key={li}>{li}</li>)}</ul>
                  ) : (
                    <p key={j} className="leading-relaxed">{b}</p>
                  )
                )}
              </div>
            </section>
          ))}
        </article>
      </div>
    </Shell>
  );
}
