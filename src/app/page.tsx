import { getCompanyLogos, getPageImages } from "@/lib/site-appearance-store";
import Trust from "@/components/home/Trust";
import { publicRead } from "@/lib/public-cache";
import { getConsultantPortrait } from "@/lib/portraits";
import { getManagedPageContent } from "@/lib/managed-pages";
import { canPreviewPages } from "@/lib/managed-pages";
import PagePreviewBanner from "@/components/admin/PagePreviewBanner";
import { pageMetadata } from "@/lib/seo";
import { prisma } from "@/lib/prisma";
import { isSiteSettingsDatabaseReady } from "@/lib/site-settings";
import Hero from '@/components/home/Hero';
import AudiencePaths from '@/components/home/AudiencePaths';
import ServicePillars from '@/components/home/ServicePillars';
import Process from '@/components/home/Process';
import FeaturedProject from '@/components/home/FeaturedProject';
import EngagementOverview from '@/components/home/EngagementOverview';
import Differentiator from '@/components/home/Differentiator';
import FAQ from '@/components/home/FAQ';
import FinalCTA from '@/components/home/FinalCTA';
import LiveDemo from '@/components/home/LiveDemo';
import UseCases from '@/components/home/UseCases';
import { getHomePageContent } from '@/lib/homepage';
import { getPublicBlogPosts } from '@/lib/content';
import { getCaseStudies } from '@/lib/case-studies';
import { getTestimonials } from '@/lib/site-settings';
import { publicTestimonials } from '@/lib/testimonials';
import Link from 'next/link';

export const dynamic = 'force-dynamic';
export default async function HomePage() {
  const [content, posts, studies, testimonials, about, logos, images] = await Promise.all([getHomePageContent(), getPublicBlogPosts(), getCaseStudies(), getTestimonials(), getManagedPageContent("about"), getCompanyLogos(), getPageImages()]);
  const featured = studies.find((study) => study.slug === content.featured.slug);
  const preview = await canPreviewPages();
  const imageUrl = (url: string) => preview && url.startsWith("/api/media/") ? url.replace("/api/media/", "/api/admin/media/") : url;
  const selectedPortrait = getConsultantPortrait(about, "hero");
  const portrait = { ...selectedPortrait, url: imageUrl(selectedPortrait.url) };
  const featuredOverride = images["home-featured"];
  const featuredUrl = featuredOverride ? undefined : featured?.images[0];
  const mediaId = featuredUrl?.startsWith("/api/media/") ? featuredUrl.split("/").pop() : undefined;
  const media = mediaId ? await publicRead(`media-alt:${mediaId}`, () => prisma.mediaAsset.findUnique({ where: { id: mediaId }, select: { altText: true } })).catch(() => null) : null;
  const projectImage = featuredOverride ?? (featuredUrl ? { url: imageUrl(featuredUrl), alt: media?.altText || `${featured?.title} project screenshot` } : undefined);
  const sections = {
    hero: <><Hero content={content.hero} portrait={portrait} image={images.home} /><Trust logos={logos} label={content.hero.logosLabel} /></>,
    demo: <LiveDemo content={content.demo} />,
    useCases: <UseCases content={content.useCases} />,
    audiences: <AudiencePaths content={content.audiences} images={images} />,
    pillars: <ServicePillars content={content.pillars} />,
    problems: <section className="section-shell"><div className="section-inner grid gap-8 lg:grid-cols-[.7fr_1fr]"><h2 className="section-title">{content.problems.title}</h2><ol className="problem-list">{content.problems.items.map((item) => <li className="problem-item" key={item}><p className="text-slate-muted">{item}</p></li>)}</ol></div></section>,
    process: <Process content={content.process} />,
    featured: featured ? <FeaturedProject content={{ ...content.featured, title: featured.title, description: featured.summary }} image={projectImage} totalStudies={studies.length} /> : null,
    engagements: <EngagementOverview content={content.engagements} />,
    differentiator: <><Differentiator content={content.differentiator} profile={{ name: about.founderName, role: about.founderRole, principle: about.founderPrinciple }} />{publicTestimonials(testimonials).length > 0 && <section aria-labelledby="client-feedback-title" className="section-shell"><div className="section-inner"><p className="section-eyebrow mb-4">Client feedback</p><h2 id="client-feedback-title" className="section-title mb-10">What clients say</h2><div className="grid gap-x-10 gap-y-8 md:grid-cols-2">{publicTestimonials(testimonials).map((item) => <figure key={item.id} className="border-t border-glass pt-6"><blockquote><p className="text-lg leading-relaxed sm:text-xl">&ldquo;{item.quote}&rdquo;</p></blockquote><figcaption className="mt-5 text-sm text-slate-muted"><span className="font-semibold text-platinum">{item.name}</span> · {item.role}, {item.company}</figcaption></figure>)}</div></div></section>}</>,
    insights: posts.length ? <section className="section-shell section-inner"><h2 className="section-title mb-10">{content.insights.title}</h2><div className="grid md:grid-cols-3 gap-6">{posts.slice(0, 3).map((post) => <Link href={`/blog/${post.slug}`} key={post.slug} className="border-t border-glass pt-5"><p className="section-eyebrow mb-3">{post.category}</p><h3 className="text-xl font-bold mb-4">{post.title}</h3><p className="text-slate-muted">{post.excerpt}</p></Link>)}</div></section> : null,
    faq: <FAQ content={content.faq} />,
    finalCta: <FinalCTA content={content.finalCta} />,
  };
  return <main className="home-page bg-midnight text-platinum"><PagePreviewBanner slug="home" />{content.sections.map((key) => <div key={key}>{sections[key]}</div>)}</main>;
}

export async function generateMetadata() {
  const content = await getHomePageContent();
  const record = isSiteSettingsDatabaseReady() ? await publicRead("homepage-seo", () => prisma.siteSetting.findUnique({ where: { key: "homepage.seo" } })).catch(() => null) : null;
  const draft = isSiteSettingsDatabaseReady() && await canPreviewPages() ? await prisma.page.findUnique({ where: { slug: "home" } }).catch(() => null) : null;
  const seo = draft ? { title: draft.metaTitle ?? undefined, description: draft.metaDescription ?? undefined } : record?.value as { title?: string; description?: string } | undefined;
  return pageMetadata(seo?.title || "Efosa Ojomo: Private AI assistants for company knowledge", seo?.description || content.hero.subheadline, "/");
}
