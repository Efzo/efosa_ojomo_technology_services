import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { getManagedServices } from "@/lib/services";

export default async function ServicePillars({ content }: { content: { title: string; subheadline: string; serviceSlugs?: string[] } }) {
  const published = await getManagedServices();
  const slugs = content.serviceSlugs ?? ["technical-product-management", "software-engineering", "ai-solutions", "software-architecture"];
  const current = slugs.flatMap((slug) => published.filter((service) => service.slug === slug));
  const services = content.serviceSlugs ? current : current.length ? current : published.slice(0, 4);

  return (
    <section className="section-shell section-tint">
      <div className="section-inner editorial-split">
        <div>
          <h2 className="section-title">{content.title}</h2>
          <p className="section-intro">{content.subheadline}</p>
          <Link href="/services" className="editorial-link mt-6">View all services <ArrowUpRight size={16} aria-hidden="true" /></Link>
        </div>
        {services.length > 0 && <div className="editorial-list">
          {services.map((service) => (
            <Link href={`/services/${service.slug}`} key={service.slug} className="editorial-row group">
              <div className="flex items-start justify-between gap-4">
                <h3 className="text-xl">{service.title}</h3>
                <ArrowUpRight aria-hidden="true" className="mt-1 size-4 shrink-0 text-electric" />
              </div>
              <p className="max-w-prose text-slate-muted">{service.shortDescription}</p>
            </Link>
          ))}
        </div>}
      </div>
    </section>
  );
}
