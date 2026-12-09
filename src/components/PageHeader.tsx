import type { ReactNode } from "react";
import SiteImage from "@/components/SiteImage";
import { getPageImages } from "@/lib/site-appearance-store";
import type { PageImagePlacement } from "@/lib/site-appearance";

export default async function PageHeader({ page, children }: { page: Exclude<PageImagePlacement, "home">; children: ReactNode }) {
  const image = (await getPageImages())[page];
  if (!image) return <header className="page-intro">{children}</header>;

  return <header className={`page-intro page-intro-image page-intro-image-${image.placement}`}>
    {image.placement === "background" && <SiteImage image={image} />}
    <div className="site-image-copy">{children}</div>
    {image.placement === "split" && <SiteImage image={image} />}
  </header>;
}
