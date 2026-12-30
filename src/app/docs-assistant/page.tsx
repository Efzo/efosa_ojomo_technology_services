import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { docsAssistantOffer as offer } from "@/data/docs-assistant";
import { pageMetadata } from "@/lib/seo";

export default function DocsAssistantPage() {
  return (
    <main>
      <div className="section-inner">
        <header className="page-intro">
          <p className="section-eyebrow mb-4">{offer.eyebrow}</p>
          <h1>{offer.title}</h1>
          <p className="section-intro">{offer.description}</p>
          <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3">
            <Link href="/book" className="btn-primary">{offer.cta}<span aria-hidden="true">↗</span></Link>
            <a href={offer.demoUrl} target="_blank" rel="noopener noreferrer" className="editorial-link">Try the live demo<ArrowUpRight size={16} aria-hidden="true" /></a>
          </div>
        </header>

        <section aria-labelledby="price-title" className="section-shell border-t border-glass">
          <div className="editorial-split">
            <div>
              <h2 id="price-title" className="section-title">{offer.price}</h2>
              <p className="mt-3 max-w-prose text-slate-muted">{offer.priceNote}</p>
            </div>
            <div>
              <h3 className="mb-4 text-xl">{"What's included"}</h3>
              <ul className="space-y-3 text-slate-muted">{offer.included.map((item) => <li key={item}>{item}</li>)}</ul>
              <h3 className="mb-3 mt-8 text-xl">Quoted separately</h3>
              <p className="text-slate-muted">{offer.excluded.join(", ")}.</p>
            </div>
          </div>
        </section>

        <section aria-labelledby="timeline-title" className="section-shell border-t border-glass">
          <h2 id="timeline-title" className="section-title mb-8">Three weeks, start to launch</h2>
          <ol className="editorial-list">
            {offer.timeline.map((item) => (
              <li key={item.week} className="editorial-row grid-cols-[6rem_minmax(0,1fr)]">
                <span className="text-sm font-semibold text-electric">{item.week}</span>
                <div>
                  <h3 className="text-xl">{item.title}</h3>
                  <p className="mt-2 max-w-prose text-slate-muted">{item.description}</p>
                </div>
              </li>
            ))}
          </ol>
        </section>

        <section aria-labelledby="ownership-title" className="section-shell border-t border-glass">
          <div className="editorial-split">
            <h2 id="ownership-title" className="section-title">Your assistant, your data</h2>
            <div className="space-y-4 text-slate-muted">
              <p>{offer.ownership}</p>
              <p>{offer.care}</p>
            </div>
          </div>
        </section>

        <section className="section-shell border-t border-glass">
          <Link href="/book" className="btn-primary">{offer.cta}<span aria-hidden="true">↗</span></Link>
          <p className="mt-4 max-w-prose text-slate-muted">{offer.ctaNote}</p>
        </section>
      </div>
    </main>
  );
}

export function generateMetadata() {
  return pageMetadata("Docs Assistant Sprint", offer.description, "/docs-assistant");
}
