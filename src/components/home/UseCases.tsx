export default function UseCases({ content }: {
  content: { eyebrow: string; title: string; cards: { title: string; question: string }[]; sourcesTitle: string; sources: string[]; privacyTitle: string; privacyText: string };
}) {
  return (
    <section id="who-its-for" aria-labelledby="who-its-for-title" className="section-shell scroll-mt-24">
      <div className="section-inner">
        <p className="section-eyebrow mb-4">{content.eyebrow}</p>
        <h2 id="who-its-for-title" className="section-title mb-10">{content.title}</h2>
        <div className="grid gap-x-10 gap-y-8 md:grid-cols-3">
          {content.cards.map((card) => (
            <div key={card.title} className="border-t border-glass pt-5">
              <h3 className="mb-3 text-xl">{card.title}</h3>
              <p className="text-slate-muted">&ldquo;{card.question}&rdquo;</p>
            </div>
          ))}
        </div>
        <div className="mt-14 grid gap-10 md:grid-cols-2">
          <div className="border-t border-glass pt-5">
            <h3 className="mb-4 text-xl">{content.sourcesTitle}</h3>
            <ul className="flex flex-wrap gap-3" aria-label={content.sourcesTitle}>
              {content.sources.map((source) => <li key={source} className="rounded-full border border-glass px-4 py-1.5 text-sm text-slate-muted">{source}</li>)}
            </ul>
          </div>
          <div className="border-t border-glass pt-5">
            <h3 className="mb-4 text-xl">{content.privacyTitle}</h3>
            <p className="max-w-prose text-slate-muted">{content.privacyText}</p>
          </div>
        </div>
      </div>
    </section>
  );
}
