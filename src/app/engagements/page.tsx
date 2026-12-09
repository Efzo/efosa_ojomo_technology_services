import { Fragment } from "react";
import Link from "next/link";
import { ArrowUpRight, Plus } from "lucide-react";
import ManagedPageCTA from "@/components/ManagedPageCTA";
import PagePreviewBanner from "@/components/admin/PagePreviewBanner";
import RevealEngagement from "@/components/RevealEngagement";
import { getManagedPageContent, managedPageMetadata } from "@/lib/managed-pages";
import { getPricingPlans } from "@/lib/site-settings";
import { pricingCtaHref, pricingModelLabel } from "@/data/pricing";

export const dynamic = "force-dynamic";

const engagementTypes = [
  { type: "fixed", anchor: "fixed-scope", title: "Fixed-scope engagements" },
  { type: "milestone", anchor: "custom-projects", title: "Custom delivery projects" },
  { type: "retainer", anchor: "monthly-support", title: "Monthly care & management" },
] as const;

export default async function EngagementsPage() {
  const [content, plans] = await Promise.all([getManagedPageContent("engagements"), getPricingPlans()]);
  const published = plans.filter((plan) => plan.isPublished !== false);
  const typeLinks = engagementTypes.flatMap((group) => {
    const first = published.find((plan) => plan.type === group.type);
    return first ? [{ ...group, firstId: first.id }] : [];
  });

  const structuredData = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: "Engagements & Pricing",
    itemListElement: published.map((plan, index) => ({
      "@type": "ListItem", position: index + 1,
      item: {
        "@type": "Service", name: plan.name, description: plan.description,
        url: `https://www.ojomoefosa.com/engagements#${plan.id}`,
        provider: { "@type": "ProfessionalService", name: "Efosa Ojomo", url: "https://www.ojomoefosa.com" },
      },
    })),
  };
  return (
    <main className="engagements-page">
      <PagePreviewBanner slug="engagements" />
      <RevealEngagement />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData).replace(/</g, "\\u003c") }} />
      <div className="section-inner">
        <header className="page-intro engagements-intro">
          <p className="section-eyebrow mb-3">{content.eyebrow}</p>
          <h1>{content.title}</h1>
          <p className="section-intro">{content.description}</p>
        </header>

        {published.length === 0 ? <p className="empty-editorial text-slate-muted">{content.emptyText}</p> : (
          <div className="engagements-catalog">
            <aside className="engagements-rail">
              <nav aria-label="Jump to the first offer of each engagement type" className="engagements-jump">
                {typeLinks.map((group) => <a key={group.anchor} href={`#engagement-type_${group.anchor}`}>{group.title}</a>)}
              </nav>
              <p className="engagements-price-note text-sm text-slate-muted">{content.priceNotice}</p>
            </aside>
            <div className="min-w-0">
              <section aria-label="Offers" className="border-b border-glass">
                {published.map((plan) => {
                  const typeLink = typeLinks.find((group) => group.firstId === plan.id);
                  return <Fragment key={plan.id}>
                    {typeLink && <span id={`engagement-type_${typeLink.anchor}`} className="block scroll-mt-28" />}
                    <details id={plan.id} data-engagement-offer className="engagement-offer group">
                      <summary className="engagement-offer-summary [&::-webkit-details-marker]:hidden">
                        <span className="engagement-offer-name">
                          {plan.name}
                          <span className="mt-1 block font-sans text-xs font-normal text-slate-muted">{pricingModelLabel(plan)}</span>
                        </span>
                        <span className="engagement-offer-price">{plan.showPrice === true && plan.price ? plan.price : "Request a tailored quote"}</span>
                        <Plus aria-hidden="true" className="engagement-offer-icon size-5" />
                      </summary>
                      <div className="engagement-offer-body">
                        <div>
                          <p className="mb-5 text-slate-muted">{plan.description}</p>
                          <dl className="space-y-4 text-sm">
                            {plan.audience && <div><dt className="mb-1 font-semibold">Who it’s for</dt><dd className="text-slate-muted">{plan.audience}</dd></div>}
                            {plan.problem && <div><dt className="mb-1 font-semibold">The business problem</dt><dd className="text-slate-muted">{plan.problem}</dd></div>}
                            {plan.engagementModel && <div><dt className="mb-1 font-semibold">Engagement model</dt><dd className="text-slate-muted">{plan.engagementModel}</dd></div>}
                          </dl>
                        </div>
                        <div>
                          {plan.features.length > 0 && <div className="mb-5">
                            <h3 className="mb-2 text-sm">Example deliverables</h3>
                            <ul className="list-disc space-y-1 pl-5 text-sm text-slate-muted">{plan.features.map((item, index) => <li key={index}>{item}</li>)}</ul>
                          </div>}
                          {!!plan.addOns?.length && <div className="mb-5">
                            <h3 className="mb-2 text-sm">Optional, separately scoped</h3>
                            <ul className="list-disc space-y-1 pl-5 text-sm text-slate-muted">{plan.addOns.map((item, index) => <li key={index}>{item}</li>)}</ul>
                          </div>}
                          <Link href={pricingCtaHref(plan)} aria-label={`${plan.cta}: ${plan.name}`} className="editorial-link">
                            {plan.cta}<ArrowUpRight size={16} aria-hidden="true" />
                          </Link>
                        </div>
                      </div>
                    </details>
                  </Fragment>;
                })}
              </section>

              <details className="engagement-offer mt-10">
                <summary className="engagement-offer-summary engagement-scope-summary [&::-webkit-details-marker]:hidden">
                  <span className="engagement-offer-name">{content.scopeTitle}</span>
                  <Plus aria-hidden="true" className="engagement-offer-icon size-5" />
                </summary>
                <ul className="mb-6 ml-5 list-disc space-y-2 pr-5 text-sm leading-relaxed text-slate-muted">
                  {content.scopeItems.map((item, index) => <li key={index}>{item}</li>)}
                </ul>
              </details>
            </div>
          </div>
        )}
        {published.length === 0 && <p className="mt-5 text-sm text-slate-muted">{content.priceNotice}</p>}
        <ManagedPageCTA content={content.cta} />
      </div>
    </main>
  );
}
export async function generateMetadata() { return managedPageMetadata("engagements"); }
