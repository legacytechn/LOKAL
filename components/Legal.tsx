import Shell from "./Shell";
import { LEGAL } from "@/lib/legal";

type Block = { type: "p"; text: string } | { type: "ul"; items: string[] };
type Section = { title: string; blocks: Block[] };

const fill = (s: string) => s.replace(/\{\{(\w+)\}\}/g, (_, k) => (LEGAL as Record<string, string>)[k] ?? "");

function parse(text: string): Section[] {
  const sections: Section[] = [];
  for (const raw of text.split("\n")) {
    const line = raw.trim();
    if (!line) continue;
    const h = line.match(/^(\d+)\.\s+(.+)$/);
    if (h) {
      sections.push({ title: h[2], blocks: [] });
      continue;
    }
    const cur = sections[sections.length - 1];
    if (!cur) continue;
    if (line.startsWith("• ")) {
      const item = fill(line.slice(2));
      const last = cur.blocks[cur.blocks.length - 1];
      if (last && last.type === "ul") last.items.push(item);
      else cur.blocks.push({ type: "ul", items: [item] });
    } else {
      cur.blocks.push({ type: "p", text: fill(line) });
    }
  }
  return sections;
}

export default function Legal({ title, text }: { title: string; text: string }) {
  const sections = parse(text);
  return (
    <Shell>
      <h1 className="text-5xl font-extrabold">{title}</h1>
      <p className="mt-4 inline-block rounded-lg border border-white/10 bg-white/5 px-3 py-1 text-sm text-white/60">Last updated: {LEGAL.lastUpdated}</p>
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
                {s.blocks.map((b, j) =>
                  b.type === "ul" ? (
                    <ul key={j} className="list-disc space-y-2 pl-6">{b.items.map((li) => <li key={li}>{li}</li>)}</ul>
                  ) : (
                    <p key={j} className="leading-relaxed">{b.text}</p>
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
