import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import SiteImage from "@/components/SiteImage";
import type { PageImages } from "@/lib/site-appearance";
import type { HomeContent } from "@/lib/home-content";

export default function AudiencePaths({ content, images }: { content: HomeContent["audiences"]; images?: PageImages }) {
  if (!content.items.length) return null;
  return <section id="audience-paths" className="section-shell scroll-mt-24"><div className="section-inner">
    <div className="section-heading"><h2 className="section-title">{content.title}</h2><p className="section-intro">{content.subheadline}</p></div>
    <div className="grid gap-x-10 md:grid-cols-2">{content.items.map((item, index) => {
      const path = item.href.split(/[?#]/)[0];
      const image = path === "/for-businesses" ? images?.["home-business"] : path === "/for-founders" ? images?.["home-founder"] : undefined;
      return <Link key={index} href={item.href} className="engagement-card group flex flex-col">
        {image && <SiteImage image={{ ...image, placement: "split" }} className="mb-5" />}
        <h3 className="mb-4 text-2xl">{item.title}</h3><p className="mb-6 flex-1 text-slate-muted">{item.description}</p>
        <span className="flex items-center gap-2 text-sm font-semibold text-electric">{item.cta}<ArrowUpRight className="h-4 w-4" aria-hidden="true" /></span>
      </Link>;
    })}</div>
  </div></section>;
}
