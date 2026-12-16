"use client";

import Image from "next/image";
import { useEffect, useRef, type CSSProperties } from "react";
import type { CompanyLogo } from "@/lib/site-appearance";

export default function Trust({ logos, label = "" }: { logos: CompanyLogo[]; label?: string }) {
  const listRef = useRef<HTMLUListElement>(null);
  const hasLogos = logos.length > 0;
  useEffect(() => {
    const list = listRef.current;
    if (!list || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry?.isIntersecting) return;
      list.dataset.inView = "true";
      observer.disconnect();
    }, { threshold: 0.1 });
    observer.observe(list);
    return () => observer.disconnect();
  }, [hasLogos]);

  if (!hasLogos) return null;
  return <section className="company-logo-strip" aria-label={label ? undefined : "Company logos"} aria-labelledby={label ? "company-logo-label" : undefined}>
    {label && <p id="company-logo-label" className="section-inner company-logo-label">{label}</p>}
    <ul ref={listRef} className="section-inner company-logo-list">
      {logos.map((logo, index) => <li key={`${logo.logoUrl}-${index}`} style={{ "--logo-delay": `${Math.min(index, 5) * 65}ms` } as CSSProperties}>
        <Image src={logo.logoUrl} alt={logo.name || logo.alt || "Company logo"} width={192} height={100} unoptimized />
      </li>)}
    </ul>
  </section>;
}
