import { pageMetadata } from "@/lib/seo";
import CaseStudyShowcase from "@/components/CaseStudyShowcase";
import { prisma } from "@/lib/prisma";
import React from 'react';
import { getCaseStudy } from '@/lib/case-studies';
import { getManagedServices } from '@/lib/services';
import { notFound } from 'next/navigation';
import Link from 'next/link';

export const dynamic = "force-dynamic";

export default async function CaseStudyPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const study = await getCaseStudy(slug);

  if (!study) {
    notFound();
  }

  const sections = [
    ["Business Problem", study.businessProblem],
    ["My Role and Responsibilities", study.role],
    ["Outcomes and Lessons Learned", [study.outcomes, study.details?.lessons].filter(Boolean).join("\n\n")],
    ["Product Objectives", study.requirements],
    ["Technical Architecture", study.architecture],
    ["Implementation Approach", study.implementation],
    ["Technical Trade-offs", study.details?.tradeoffs],
    ["Challenges and Solutions", study.challenges],
  ];
  const services = study.relatedServices.length ? await getManagedServices().catch(() => []) : [];
  const relatedServices = study.relatedServices.map((slug) => services.find((service) => service.slug === slug)).filter((service) => service !== undefined);
  const hasSidebar = study.stack.length > 0 || relatedServices.length > 0;
  const imageIds = study.images.filter((url) => url.startsWith("/api/media/")).map((url) => url.split("/").pop()!);
  const assets = imageIds.length ? await prisma.mediaAsset.findMany({ where: { id: { in: imageIds } }, select: { id: true, altText: true } }).catch(() => []) : [];
  return (
    <main className="min-h-screen bg-midnight text-platinum pt-36 pb-20 px-6">
      <div className="max-w-4xl mx-auto">
        <Link href="/case-studies" className="text-electric hover:underline mb-8 inline-block">
          ← Back to Case Studies
        </Link>

        <header className="page-intro">
          <span className="section-eyebrow mb-4">
            {study.category}
          </span>
          <h1 className="text-4xl md:text-6xl font-semibold mb-6 tracking-tight">{study.title}</h1>
          <p className="text-slate-muted text-xl leading-relaxed">{study.summary}</p>
        </header>

        <div className={`grid grid-cols-1 gap-8 sm:gap-12 ${hasSidebar ? "lg:grid-cols-3" : ""}`}>
          <div className={`${hasSidebar ? "lg:col-span-2" : ""} space-y-8 sm:space-y-12`}>
            {sections.filter(([, text]) => text?.trim()).map(([heading, text]) => <section key={heading}><h2 className="mb-4 text-2xl font-bold text-electric">{heading}</h2><p className="whitespace-pre-line leading-relaxed text-slate-muted">{text}</p></section>)}
            {!!study.details?.features.length && <section><h2 className="mb-4 text-2xl font-bold text-electric">Product Features</h2><ul className="list-disc pl-5 text-slate-muted">{study.details.features.map((feature) => <li key={feature}>{feature}</li>)}</ul></section>}
          </div>
          {hasSidebar && <aside className="space-y-10 border-t border-glass pt-5">
            {study.stack.length > 0 && <section>
              <h2 className="mb-4 border-b border-electric/20 pb-2 text-lg font-bold">Technology Stack</h2>
              <div className="flex flex-wrap gap-2">{study.stack.map((tech) => <span key={tech} className="rounded border border-electric/20 bg-electric/10 px-2 py-1 text-xs text-electric">{tech}</span>)}</div>
            </section>}
            {relatedServices.length > 0 && <section>
              <h2 className="mb-4 border-b border-electric/20 pb-2 text-lg font-bold">Related Services</h2>
              <ul className="space-y-3">{relatedServices.map((service) => <li key={service.slug}><Link href={`/services/${service.slug}`} className="editorial-link text-sm">{service.title}<span aria-hidden="true"> ↗</span></Link></li>)}</ul>
            </section>}
          </aside>}
        </div>

        <CaseStudyShowcase title={study.title} images={study.images} details={study.details} assets={assets} />
        <section className="mt-20 pt-10 border-t border-glass">
          <h3 className="text-2xl font-bold mb-6">Discuss a related project</h3>
          <Link href="/contact" className="btn-primary inline-block">
            Discuss Your Project
          </Link>
        </section>
      </div>
    </main>
  );
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const study = await getCaseStudy(slug);
  return study ? pageMetadata(study.title, study.summary, `/case-studies/${study.slug}`) : {};
}
