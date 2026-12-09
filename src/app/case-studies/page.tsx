import PageHeader from "@/components/PageHeader";
import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { getManagedPageContent, managedPageMetadata } from "@/lib/managed-pages";
import PagePreviewBanner from "@/components/admin/PagePreviewBanner";
import { getCaseStudies } from "@/lib/case-studies";

export const dynamic = "force-dynamic";

export default async function CaseStudiesPage() {
  const [content, caseStudies] = await Promise.all([getManagedPageContent("case-studies"), getCaseStudies()]);
  return (
    <main>
      <PagePreviewBanner slug="case-studies" />
      <div className="section-inner">
        <PageHeader page="case-studies">
          <h1>{content.title}</h1>
          <p className="section-intro">{content.description}</p>
        </PageHeader>
        {caseStudies.length === 0 ? <p className="empty-editorial text-slate-muted">{content.emptyText}</p> : (
          <div className="editorial-list">
            {caseStudies.map((study) => {
              const image = study.images[0];
              return (
                <article key={study.id} className="editorial-row editorial-split">
                  <div>
                    {study.category && <p className="section-eyebrow mb-3">{study.category}</p>}
                    <h2 className="text-3xl">{study.title}</h2>
                    <Link href={`/case-studies/${study.slug}`} aria-label={`${content.itemCta}: ${study.title}`} className="editorial-link mt-4">
                      {content.itemCta}<ArrowUpRight size={15} aria-hidden="true" />
                    </Link>
                  </div>
                  <div>
                    <p className="max-w-prose text-slate-muted">{study.summary}</p>
                    {image && <Image src={image} alt={`${study.title} project screenshot`} width={1000} height={625} unoptimized className="mt-6 h-auto w-full rounded-sm" />}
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

export async function generateMetadata() { return managedPageMetadata("case-studies"); }
