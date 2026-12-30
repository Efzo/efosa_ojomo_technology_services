import Link from "next/link";
import Image from "next/image";

import SiteImage from "@/components/SiteImage";
import type { PageImage } from "@/lib/site-appearance";

interface HeroProps {
  content: { title: string; subheadline: string; primaryCta: string; primaryHref?: string; secondaryCta: string; secondaryHref?: string; contactCta?: string; contactHref?: string; eyebrow: string; portraitCaption: string };
  image?: PageImage;
  portrait?: { url: string; alt: string };
}
export default function Hero({ content, portrait, image }: HeroProps) {
  const background = image?.placement === "background";
  const split = !background && (image || portrait);
  return <section className={`hero-section ${background ? "hero-background" : ""}`}>
    {background && image && <SiteImage image={image} preload />}
    <div className={`hero-content${split ? " hero-with-portrait" : ""}`}>
      <div className="site-image-copy">
        <span className="section-eyebrow">{content.eyebrow}</span>
        <h1 className="hero-title">{content.title}</h1>
        <p className="hero-intro">{content.subheadline}</p>
        <div className="hero-actions flex flex-wrap items-center gap-x-5 gap-y-3">
          <Link href={content.primaryHref ?? "/book"} className="btn-primary">{content.primaryCta}<span aria-hidden="true">↗</span></Link>
          <Link href={content.secondaryHref ?? "/services"} className="editorial-link">{content.secondaryCta}</Link>
          <Link href={content.contactHref ?? "/contact"} className="editorial-link">{content.contactCta ?? "Contact"}</Link>
        </div>
      </div>
      {image?.placement === "split" && <SiteImage image={image} pageImage="home" preload />}
      {!image && portrait && <figure className="hero-portrait"><Image src={portrait.url} alt={portrait.alt} width={600} height={750} sizes="(max-width: 767px) 90vw, (max-width: 1200px) 36vw, 448px" unoptimized={!portrait.url.startsWith("/photos/")} preload /><figcaption>{content.portraitCaption}</figcaption></figure>}
    </div>
  </section>;
}
