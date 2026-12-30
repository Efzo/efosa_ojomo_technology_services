import type { Metadata } from "next";
import localFont from "next/font/local";
import "./globals.css";
import "./public-design.css";
import GoogleAnalytics from "@/components/GoogleAnalytics";
import { getManagedServices } from "@/lib/services";
import PublicChrome from "@/components/PublicChrome";
import { defaultContactEmail, getContactDetails, getFooterSettings, getNavigationItems, getSeoSettings } from "@/lib/site-settings";

const inter = localFont({ src: "../../public/fonts/InterVariable.woff2", variable: "--font-inter", weight: "100 900", style: "normal", display: "swap", fallback: ["Arial", "sans-serif"], adjustFontFallback: "Arial" });

export const dynamic = "force-dynamic";

const metadataIcons: Metadata["icons"] = {
  icon: [
    { url: "/logo_pack/favicon.ico", type: "image/x-icon" },
    { url: "/logo_pack/favicon-16.png", sizes: "16x16", type: "image/png" },
    { url: "/logo_pack/favicon-32.png", sizes: "32x32", type: "image/png" },
    { url: "/logo_pack/favicon-48.png", sizes: "48x48", type: "image/png" },
    { url: "/logo_pack/favicon-96.png", sizes: "96x96", type: "image/png" },
    { url: "/logo_pack/favicon-192.png", sizes: "192x192", type: "image/png" },
    { url: "/logo_pack/favicon-512.png", sizes: "512x512", type: "image/png" },
  ],
  shortcut: "/logo_pack/favicon.ico",
  apple: [{ url: "/logo_pack/favicon-180.png", sizes: "180x180", type: "image/png" }],
};

export async function generateMetadata(): Promise<Metadata> {
  const seo = await getSeoSettings();
  return {
  title: seo.title,
  description: seo.description,
  metadataBase: new URL("https://www.ojomoefosa.com"),

  icons: metadataIcons,
  manifest: "/manifest.webmanifest",
  openGraph: {
    type: "website",
    title: seo.title,
    description: seo.description,
    url: "https://www.ojomoefosa.com",
    siteName: "Efosa Ojomo Technology Services",
    images: [{ url: seo.ogImage }],
  },
};
}

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [footerSettings, navigationItems, seo, services, contact] = await Promise.all([getFooterSettings(), getNavigationItems(), getSeoSettings(), getManagedServices(), getContactDetails().catch(() => ({ email: "", availability: "" }))]);
  return (
    <html lang="en" className={inter.variable} suppressHydrationWarning>
      <body className="antialiased bg-midnight text-platinum">
        <script dangerouslySetInnerHTML={{ __html: `(function(){try{var d=document.documentElement.dataset,t=localStorage.getItem('site-theme');if(t==='light'||t==='dark'){d.theme=t;d.publicTheme=t;}else if(window.matchMedia('(prefers-color-scheme: light)').matches){d.theme='light';}}catch(e){}})();` }} />
        <GoogleAnalytics />
        <PublicChrome footerSettings={footerSettings} navigationItems={navigationItems} description={seo.description} services={services.map(({ title, slug }) => ({ title, slug }))} contactEmail={contact.email || defaultContactEmail}>{children}</PublicChrome>
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "ProfessionalService",
          name: "Efosa Ojomo Technology Services",
          url: "https://www.ojomoefosa.com",
          areaServed: "Worldwide",
          serviceType: services.map((service) => service.title),
        }).replace(/</g, "\\u003c") }} />
      </body>
    </html>
  );
}
