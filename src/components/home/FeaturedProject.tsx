import Link from "next/link";
import SiteImage from "@/components/SiteImage";
import type { PageImage } from "@/lib/site-appearance";
import { ArrowUpRight } from "lucide-react";

export default function FeaturedProject({ content, image, totalStudies = 1 }: {
  content: { category: string; title: string; description: string; cta: string; slug: string };
  image?: Pick<PageImage, "url" | "alt" | "framing">;
  totalStudies?: number;
}) {
  return (
    <section id="featured-work" className="section-shell section-tint scroll-mt-24">
      <div className="section-inner editorial-split">
        <div>
          <p className="section-eyebrow mb-4">{content.category}</p>
          <h2 className="section-title">{content.title}</h2>
          {image && <p className="section-intro mb-6">{content.description}</p>}
          <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
            <Link href={`/case-studies/${content.slug}`} className="editorial-link">
              {content.cta}<ArrowUpRight size={16} aria-hidden="true" />
            </Link>
            {totalStudies > 1 && <Link href="/case-studies" className="editorial-link">
              View all {totalStudies} case studies<ArrowUpRight size={16} aria-hidden="true" />
            </Link>}
          </div>
        </div>
        {image ? (
          <div className="project-overview overflow-hidden">
            <SiteImage image={{ ...image, placement: "split" }} />
          </div>
        ) : (
          <p className="max-w-[36ch] border-t border-glass pt-6 text-xl text-slate-muted sm:text-2xl">{content.description}</p>
        )}
      </div>
    </section>
  );
}
