"use client";

import { useEffect, useState } from "react";
import Light from "@/components/light/Page";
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
  const [active, setActive] = useState(1);

  useEffect(() => {
    const els = sections.map((_, i) => document.getElementById(`s${i + 1}`)).filter(Boolean) as HTMLElement[];
    const onScroll = () => {
      let cur = 1;
      els.forEach((el, i) => {
        if (el.getBoundingClientRect().top <= 140) cur = i + 1;
      });
      setActive(cur);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [sections.length]);

  return (
    <Light>
      <div className="wrap pb-28 pt-6">
        <p className="eyebrow mb-5">Legal</p>
        <h1 className="serif text-6xl leading-none text-[#13372d] md:text-8xl">{title}</h1>

        <div className="mt-16 grid gap-12 lg:grid-cols-[320px_1fr] lg:gap-24">
          <nav className="h-fit border-t border-[#13372d] lg:sticky lg:top-8">
            {sections.map((s, i) => (
              <a
                key={s.title}
                href={`#s${i + 1}`}
                className={`block border-b border-[#e0d8c6] py-4 text-[15px] ${active === i + 1 ? "font-semibold text-[#13372d]" : "text-[#6b7a70] hover:text-[#13372d]"}`}
              >
                {i + 1}. {s.title}
              </a>
            ))}
          </nav>

          <article className="max-w-[820px]">
            <p className="label mb-10">Last updated {LEGAL.lastUpdated}</p>
            <div className="space-y-14">
              {sections.map((s, i) => (
                <section key={s.title} id={`s${i + 1}`} className="scroll-mt-8">
                  <h2 className="serif text-[36px] leading-tight text-[#13372d]">{i + 1}. {s.title}</h2>
                  <div className="mt-5 space-y-4 text-[16px] leading-8 text-[#3f4f46]">
                    {s.blocks.map((b, j) =>
                      b.type === "ul" ? (
                        <ul key={j} className="list-disc space-y-1 pl-8 marker:text-[#13372d]">
                          {b.items.map((li) => <li key={li}>{li}</li>)}
                        </ul>
                      ) : (
                        <p key={j}>{b.text}</p>
                      )
                    )}
                  </div>
                </section>
              ))}
            </div>
          </article>
        </div>
      </div>
    </Light>
  );
}
