import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { getManagedPageContent, managedPageMetadata } from "@/lib/managed-pages";
import PagePreviewBanner from "@/components/admin/PagePreviewBanner";
import { getPortfolioProjects } from "@/lib/portfolio-store";
import { publicPortfolioProjects } from "@/lib/portfolio";
import { getCaseStudies } from "@/lib/case-studies";

export const dynamic = "force-dynamic";

export default async function PortfolioPage() {
  const [content, projects, caseStudies] = await Promise.all([
    getManagedPageContent("portfolio"),
    getPortfolioProjects(),
    getCaseStudies().catch(() => []),
  ]);
  const visible = publicPortfolioProjects(projects);
  // Only link case studies that are published, so visitors never land on a 404.
  const publishedStudies = new Set(caseStudies.map((study) => study.slug));
  return (
    <main>
      <PagePreviewBanner slug="portfolio" />
      <div className="section-inner">
        <header className="page-intro">
          <h1>{content.title}</h1>
          <p className="section-intro">{content.description}</p>
        </header>
        {visible.length === 0 ? (
          <div className="empty-editorial">
            <p className="text-slate-muted">{content.emptyText}</p>
            <div className="mt-6 flex flex-wrap items-center gap-4"><Link href="/case-studies" className="editorial-link">Explore case studies</Link><Link href="/book" className="btn-primary">Book a Discovery Call</Link></div>
          </div>
        ) : (
          <div className="editorial-list">
            {visible.map((project) => {
              const caseStudy = project.caseStudySlug && publishedStudies.has(project.caseStudySlug) ? project.caseStudySlug : "";
              return (
                <article key={project.id} className="editorial-row editorial-split">
                  <div>
                    {project.category && <p className="section-eyebrow mb-3">{project.category}</p>}
                    <h2 className="text-3xl">{project.title}</h2>
                    <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-3">
                      <a href={project.demoUrl} target="_blank" rel="noopener noreferrer" aria-label={`${content.demoCta}: ${project.title} (opens in a new tab)`} className="btn-primary text-sm">
                        {content.demoCta}<ArrowUpRight size={15} aria-hidden="true" />
                      </a>
                      {caseStudy && <Link href={`/case-studies/${caseStudy}`} aria-label={`${content.caseStudyCta}: ${project.title}`} className="editorial-link">{content.caseStudyCta}</Link>}
                      {project.repoUrl && <a href={project.repoUrl} target="_blank" rel="noopener noreferrer" aria-label={`${content.repoCta}: ${project.title} (opens in a new tab)`} className="editorial-link">{content.repoCta}<ArrowUpRight size={15} aria-hidden="true" /></a>}
                    </div>
                  </div>
                  <div>
                    <p className="max-w-prose text-slate-muted">{project.summary}</p>
                    {project.tags.length > 0 && <ul aria-label={`${project.title} technologies`} className="mt-4 flex flex-wrap gap-2">{project.tags.map((tag) => <li key={tag} className="rounded border border-electric/20 bg-electric/10 px-2 py-1 text-xs text-electric">{tag}</li>)}</ul>}
                    {project.imageUrl && (
                      <a href={project.demoUrl} target="_blank" rel="noopener noreferrer" aria-label={`${content.demoCta}: ${project.title} (opens in a new tab)`} className="mt-6 block">
                        <Image src={project.imageUrl} alt={project.imageAlt || `${project.title} screenshot`} width={1000} height={625} unoptimized className="h-auto w-full rounded-sm border border-glass" />
                      </a>
                    )}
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
