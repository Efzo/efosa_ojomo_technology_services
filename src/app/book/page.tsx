import { getManagedPageContent, managedPageMetadata } from "@/lib/managed-pages";
import PagePreviewBanner from "@/components/admin/PagePreviewBanner";

import React from 'react';
import Link from 'next/link';

export default async function BookPage() {
  const content = await getManagedPageContent("book");
  const configuredUrl = content.bookingUrl || process.env.NEXT_PUBLIC_BOOKING_URL;
  const bookingUrl = configuredUrl && /^https:\/\//.test(configuredUrl) && !configuredUrl.includes("your-username") ? configuredUrl : undefined;

  return (
    <main className="min-h-screen bg-midnight text-platinum pt-36 pb-20 px-6">
      <PagePreviewBanner slug="book" /><div className="section-inner">
      <header className="page-intro">
        <h1 className="text-4xl md:text-6xl font-semibold mb-6 tracking-tight">
          {content.title}
        </h1>
        <p className="text-slate-muted text-xl mb-12 max-w-2xl mx-auto">
          {content.description}
        </p>
      </header>
        <div className="booking-panel border-y border-glass py-7">
          {bookingUrl ? (
            <>
              <a href={bookingUrl} data-booking="external" target="_blank" rel="noopener noreferrer" className="btn-primary">{content.calendarText}<span aria-hidden="true">↗</span></a>
              <details className="mt-5">
                <summary className="cursor-pointer text-sm font-semibold text-electric">Show calendar on this page</summary>
                <iframe loading="lazy" referrerPolicy="strict-origin-when-cross-origin" title="Book a discovery call" src={bookingUrl} className="mt-4 min-h-[640px] w-full border-0" />
              </details>
            </>
          ) : (
            <div className="max-w-prose text-slate-muted">
              <div>
                <p className="mb-4 text-xl text-white">{content.unavailableTitle}</p>
                <p className="mx-auto max-w-lg text-sm leading-relaxed">{content.unavailableDescription}</p>
                <Link href={content.fallbackUrl} className="btn-secondary mt-8 inline-block">{content.fallbackText}</Link>
              </div>
            </div>
          )}
        </div>

        <div className="mt-12 grid grid-cols-1 md:grid-cols-3 gap-6 text-left">
          {content.cards.map((card, index) => <div className="border-t border-glass pt-5" key={index}><h2 className="mb-2 text-lg">{card.title}</h2><p className="text-sm text-slate-muted">{card.description}</p></div>)}
        </div>
      </div>
    </main>
  );
}

export async function generateMetadata() { return managedPageMetadata("book"); }
