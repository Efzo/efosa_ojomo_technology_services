import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import PageHeader from "@/components/PageHeader";
import PortfolioImage from "@/components/PortfolioImage";
import { getManagedPageContent, managedPageMetadata } from "@/lib/managed-pages";
import PagePreviewBanner from "@/components/admin/PagePreviewBanner";
import { getPortfolioProjects } from "@/lib/portfolio-store";
import { buildPortfolioWork } from "@/lib/portfolio";
import { getCaseStudies } from "@/lib/case-studies";

export const dynamic = "force-dynamic";

// One page for all work: live demo projects and published case studies.
// /case-studies redirects here; case study detail pages stay at /case-studies/[slug].
export default async function PortfolioPage() {
  const [content, projects, caseStudies] = await Promise.all([
    getManagedPageContent("portfolio"),
    getPortfolioProjects(),
    getCaseStudies().catch(() => []),
  ]);
  const work = buildPortfolioWork(projects, caseStudies);
  return (
    <main>
      <PagePreviewBanner slug="portfolio" />
      <div className="section-inner">
        <PageHeader page="case-studies">
          <h1>{content.title}</h1>
          <p className="section-intro">{content.description}</p>
        </PageHeader>
        {work.length === 0 ? (
          <div className="empty-editorial">
            <p className="text-slate-muted">{content.emptyText}</p>
            <div className="mt-6 flex flex-wrap items-center gap-4"><Link href="/docs-assistant" className="editorial-link">See the offer</Link><Link href="/book" className="btn-primary">Book a 20-minute call</Link></div>
          </div>
        ) : (
          <div className="editorial-list">
            {work.map((item) => {
              const caseStudyHref = item.caseStudySlug ? `/case-studies/${item.caseStudySlug}` : "";
              return (
                <article key={item.key} className="editorial-row editorial-split">
                  <div>
                    {item.category && <p className="section-eyebrow mb-3">{item.category}</p>}
                    <h2 className="text-3xl">{item.title}</h2>
                    <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-3">
                      {item.demoUrl && <a href={item.demoUrl} target="_blank" rel="noopener noreferrer" aria-label={`${content.demoCta}: ${item.title} (opens in a new tab)`} className="btn-primary text-sm">
                        {content.demoCta}<ArrowUpRight size={15} aria-hidden="true" />
                      </a>}
                      {item.caseStudySlug && <Link href={`/case-studies/${item.caseStudySlug}`} aria-label={`${content.caseStudyCta}: ${item.title}`} className={item.demoUrl ? "editorial-link" : "btn-secondary text-sm"}>
                        {content.caseStudyCta}{!item.demoUrl && <ArrowUpRight size={15} aria-hidden="true" />}
                      </Link>}
                      {item.repoUrl && <a href={item.repoUrl} target="_blank" rel="noopener noreferrer" aria-label={`${content.repoCta}: ${item.title} (opens in a new tab)`} className="editorial-link">{content.repoCta}<ArrowUpRight size={15} aria-hidden="true" /></a>}
                    </div>
                  </div>
                  <div>
                    <p className="max-w-prose text-slate-muted">{item.summary}</p>
                    {item.tags.length > 0 && <ul aria-label={`${item.title} technologies`} className="mt-4 flex flex-wrap gap-2">{item.tags.map((tag) => <li key={tag} className="rounded border border-electric/20 bg-electric/10 px-2 py-1 text-xs text-electric">{tag}</li>)}</ul>}
                    {item.imageUrl && <PortfolioImage
                      src={item.imageUrl}
                      alt={item.imageAlt || `${item.title} project screenshot`}
                      href={item.demoUrl || caseStudyHref || undefined}
                      external={Boolean(item.demoUrl)}
                      label={item.demoUrl ? `${content.demoCta}: ${item.title} (opens in a new tab)` : `${content.caseStudyCta}: ${item.title}`}
                    />}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </main>
  );
}

export async function generateMetadata() { return managedPageMetadata("portfolio"); }
