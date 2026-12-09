import PageHeader from "@/components/PageHeader";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { getManagedPageContent, managedPageMetadata } from "@/lib/managed-pages";
import PagePreviewBanner from "@/components/admin/PagePreviewBanner";
import { getManagedServices } from "@/lib/services";

export const dynamic = "force-dynamic";

export default async function ServicesPage() {
  const [content, services] = await Promise.all([getManagedPageContent("services"), getManagedServices()]);
  return (
    <main>
      <PagePreviewBanner slug="services" />
      <div className="section-inner">
        <PageHeader page="services">
          <h1>{content.title}</h1>
          <p className="section-intro">{content.description}</p>
          <Link href="/engagements" className="editorial-link mt-5">Engagements & Pricing <ArrowUpRight size={16} aria-hidden="true" /></Link>
        </PageHeader>
        <div className="editorial-list">
          {services.map((service) => (
            <article key={service.slug} className="editorial-row editorial-split">
              <h2 className="text-2xl">{service.title}</h2>
              <div>
                <p className="max-w-prose text-slate-muted">{service.shortDescription}</p>
                <Link href={`/services/${service.slug}`} aria-label={`${content.itemCta}: ${service.title}`} className="editorial-link mt-3">
                  {content.itemCta}<ArrowUpRight size={15} aria-hidden="true" />
                </Link>
              </div>
            </article>
          ))}
        </div>
      </div>
    </main>
  );
}

export async function generateMetadata() { return managedPageMetadata("services"); }
