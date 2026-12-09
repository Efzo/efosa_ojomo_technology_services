import Image from "next/image";
import type { CompanyLogo } from "@/lib/site-appearance";

export default function Trust({ logos }: { logos: CompanyLogo[] }) {
  if (!logos.length) return null;
  return <section className="company-logo-strip" aria-label="Company logos">
    <ul className="section-inner company-logo-list">
      {logos.map((logo, index) => <li key={`${logo.logoUrl}-${index}`}>
        <Image src={logo.logoUrl} alt={logo.name || logo.alt || "Company logo"} width={160} height={70} unoptimized />
      </li>)}
    </ul>
  </section>;
}
