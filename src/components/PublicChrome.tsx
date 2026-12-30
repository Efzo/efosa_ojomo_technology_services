"use client";

import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import MobileBookingBar from "@/components/MobileBookingBar";
import type { FooterSettings, NavigationItem } from "@/lib/site-settings";

export default function PublicChrome({ children, footerSettings, navigationItems, description, services, contactEmail }: { children: ReactNode; footerSettings: FooterSettings; navigationItems: NavigationItem[]; description: string; services: { title: string; slug: string }[]; contactEmail?: string }) {
  const pathname = usePathname();
  if (pathname.startsWith("/admin")) return <>{children}</>;
  return <div className="public-site"><a href="#main-content" className="skip-link">Skip to content</a><Navbar items={navigationItems} /><div id="main-content" tabIndex={-1}>{children}</div><Footer settings={footerSettings} description={description} services={services} email={contactEmail} /><MobileBookingBar /></div>;
}
