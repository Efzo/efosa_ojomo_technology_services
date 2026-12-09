import { Plus } from "lucide-react";

export default function FAQ({ content }: { content: { title: string; items: { q: string; a: string }[] } }) {
  if (!content.items.length) return null;
  return (
    <section className="section-shell">
      <div className="section-inner editorial-split">
        <h2 className="section-title">{content.title}</h2>
        <div className="editorial-list">
          {content.items.map((item, index) => (
            <details className="group border-b border-glass" key={index}>
              <summary className="flex cursor-pointer list-none items-start justify-between gap-4 py-4 font-semibold [&::-webkit-details-marker]:hidden">
                <span>{item.q}</span><Plus aria-hidden="true" className="mt-1 size-4 shrink-0 text-electric transition-transform group-open:rotate-45" />
              </summary>
              <p className="max-w-prose pb-5 text-slate-muted">{item.a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
