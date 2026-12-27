"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";

// A project screenshot on the public Portfolio page. If the image fails to load,
// the whole block is removed so visitors never see a broken image.
export default function PortfolioImage({ src, alt, href, label, external }: { src: string; alt: string; href?: string; label: string; external: boolean }) {
  const [failed, setFailed] = useState(false);
  if (failed) return null;
  const image = <Image src={src} alt={alt} width={1000} height={625} unoptimized onError={() => setFailed(true)} className="h-auto w-full rounded-sm border border-glass" />;
  if (!href) return <div className="mt-6">{image}</div>;
  if (external) return <a href={href} target="_blank" rel="noopener noreferrer" aria-label={label} className="mt-6 block">{image}</a>;
  return <Link href={href} aria-label={label} className="mt-6 block">{image}</Link>;
}
