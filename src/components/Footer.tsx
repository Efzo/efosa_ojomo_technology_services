import React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import type { FooterSettings } from '@/lib/site-settings';

const defaultServiceHrefs = {
  aiStrategyUrl: "/services/ai-solutions",
  fractionalTpmUrl: "/services/technical-product-management",
  aiArchitectureUrl: "/services/software-architecture",
};

const audienceLinks = [
  { href: "/for-founders", title: "Founders & Startups" },
  { href: "/for-businesses", title: "Businesses" },
  { href: "/for-enterprises", title: "Enterprises & Technology Teams" },
];

const Footer = ({ settings, description, services, email }: {
  settings?: FooterSettings;
  email?: string;
  description?: string;
  services?: { title: string; slug: string }[];
}) => {
  const footerSettings = settings ?? {
    linkedinUrl: 'https://linkedin.com/in/efosa-o-4882a015a/',
    articlesUrl: '/blog',
    allServicesUrl: '/services',
    ...defaultServiceHrefs,
    aboutUrl: '/about',
    processUrl: '/process',
    caseStudiesUrl: '/portfolio',
    contactUrl: '/contact',
    privacyUrl: '/privacy',
    termsUrl: '/terms',
  } satisfies FooterSettings;
  const serviceLinkSettings = [
    { key: "aiStrategyUrl", title: "Business Automation" },
    { key: "fractionalTpmUrl", title: "Product & Technology Management" },
    { key: "aiArchitectureUrl", title: "Technology Advisory" },
  ] as const;
  const configuredLinks = serviceLinkSettings.map(({ key, title }) => ({
    href: footerSettings[key],
    title,
    customized: footerSettings[key] !== defaultServiceHrefs[key],
  }));
  const currentLinks = services?.map((service) => ({ href: `/services/${service.slug}`, title: service.title }));
  const serviceLinks = currentLinks
    ? [...currentLinks, ...configuredLinks.filter(({ href, customized }) => customized && !currentLinks.some((link) => link.href === href))]
    : [
      { href: "/services/software-engineering", title: "Websites & Custom Software" },
      { href: "/services/customer-support-systems", title: "Customer Support Systems" },
      ...configuredLinks,
    ];
  return (
    <footer id="site-footer" className="site-footer scroll-mt-24 bg-midnight border-t border-glass px-6">
      <div className="max-w-7xl mx-auto">
        <div className="grid grid-cols-1 gap-10 mb-12 sm:grid-cols-3 lg:grid-cols-5">
          <div className="sm:col-span-3 lg:col-span-2">
            <Link href="/" aria-label="Efosa Ojomo, Product & Technology Consulting home" className="mb-6 flex items-center gap-3 text-2xl font-semibold tracking-tight">
              <Image src="/logo_pack/logo.png" alt="Efosa Ojomo logo" width={44} height={44} className="h-11 w-11 rounded-xl object-cover" />
              <span className="flex flex-col gap-1.5"><span className="leading-none">Efosa Ojomo</span><span className="text-xs font-medium leading-tight tracking-[0.08em] text-slate-muted">Product &amp; Technology Consulting</span></span>
            </Link>
            <p className="text-slate-muted text-sm mb-6">
              {description ?? "Your technology partner, from idea to everyday operations."}
            </p>
            <div className="flex gap-4 text-slate-muted">
              <a href={footerSettings.linkedinUrl} target="_blank" rel="noopener noreferrer" className="hover:text-electric transition-colors">
                LinkedIn
              </a>
              <Link href={footerSettings.articlesUrl} className="hover:text-electric transition-colors">
                Articles
              </Link>
            </div>
            {email && <a href={`mailto:${email}`} className="mt-4 inline-block text-sm text-slate-muted hover:text-electric transition-colors">{email}</a>}
          </div>
          
          <div>
            <h4 className="font-bold text-white mb-6">Services</h4>
            <ul className="space-y-4 text-slate-muted text-sm">
              {serviceLinks.map(({ href, title }) => <li key={`${href}-${title}`}><Link href={href} className="hover:text-white transition-colors">{title}</Link></li>)}
              <li><Link href={footerSettings.allServicesUrl} className="hover:text-white transition-colors">All Services</Link></li>
            </ul>
          </div>
          
          <div>
            <h4 className="font-bold text-white mb-6">Who I Work With</h4>
            <ul className="space-y-4 text-slate-muted text-sm">
              {audienceLinks.map(({ href, title }) => <li key={href}><Link href={href} className="hover:text-white transition-colors">{title}</Link></li>)}
            </ul>
          </div>

          <div>
            <h4 className="font-bold text-white mb-6">Company</h4>
            <ul className="space-y-4 text-slate-muted text-sm">
              <li><Link href={footerSettings.aboutUrl} className="hover:text-white transition-colors">About</Link></li>
              <li><Link href={footerSettings.processUrl} className="hover:text-white transition-colors">How I Work</Link></li>
              <li><Link href={footerSettings.caseStudiesUrl} className="hover:text-white transition-colors">Portfolio</Link></li>
              <li><Link href="/engagements" className="hover:text-white transition-colors">Engagements & Pricing</Link></li>
              <li><Link href={footerSettings.contactUrl} className="hover:text-white transition-colors">Contact</Link></li>
            </ul>
          </div>
        </div>
        
        <div className="border-t border-glass pt-8 flex flex-col md:flex-row justify-between items-center gap-4 text-xs text-slate-muted">
          <p>&copy; {new Date().getFullYear()} Efosa Ojomo. All rights reserved.</p>
          <div className="flex gap-6">
            <Link href={footerSettings.privacyUrl} className="hover:text-white transition-colors">Privacy Policy</Link>
            <Link href={footerSettings.termsUrl} className="hover:text-white transition-colors">Terms of Service</Link>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
