import Link from "next/link";
import Image from "next/image";
import { ArrowUpRight } from "lucide-react";

export default function FeaturedProject({ content, image }: {
  content: { category: string; title: string; description: string; cta: string; slug: string };
  image?: { url: string; alt: string };
}) {
  return (
    <section id="featured-work" className="section-shell section-tint scroll-mt-24">
      <div className="section-inner editorial-split">
        <div>
          <p className="section-eyebrow mb-4">{content.category}</p>
          <h2 className="section-title">{content.title}</h2>
          {image && <p className="section-intro mb-6">{content.description}</p>}
          <Link href={`/case-studies/${content.slug}`} className="editorial-link">
            {content.cta}<ArrowUpRight size={16} aria-hidden="true" />
          </Link>
        </div>
        {image ? (
          <div className="project-overview overflow-hidden">
            <Image src={image.url} alt={image.alt} width={1000} height={750} unoptimized className="h-auto w-full object-contain" />
          </div>
        ) : (
          <p className="max-w-[36ch] border-t border-glass pt-6 text-xl text-slate-muted sm:text-2xl">{content.description}</p>
        )}
      </div>
    </section>
  );
}
