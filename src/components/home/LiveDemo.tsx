import Link from "next/link";
import { ArrowUpRight } from "lucide-react";

export default function LiveDemo({ content }: {
  content: { eyebrow: string; title: string; text: string; demoCta: string; demoUrl: string; offerCta: string; offerHref: string };
}) {
  return (
    <section id="live-demo" aria-labelledby="live-demo-title" className="section-shell section-tint scroll-mt-24">
      <div className="section-inner editorial-split">
        <div>
          <p className="section-eyebrow mb-4">{content.eyebrow}</p>
          <h2 id="live-demo-title" className="section-title">{content.title}</h2>
        </div>
        <div>
          <p className="section-intro mb-6">{content.text}</p>
          <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
            <a href={content.demoUrl} target="_blank" rel="noopener noreferrer" className="btn-primary">
              {content.demoCta}<span aria-hidden="true">↗</span>
            </a>
            <Link href={content.offerHref} className="editorial-link">
              {content.offerCta}<ArrowUpRight size={16} aria-hidden="true" />
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
