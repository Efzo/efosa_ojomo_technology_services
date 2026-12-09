import Image from "next/image";
import type { PageImage } from "@/lib/site-appearance";

export default function SiteImage({ image, preload = false, className = "" }: { image: PageImage; preload?: boolean; className?: string }) {
  const background = image.placement === "background";
  return <Image
    className={`${background ? "site-image-background" : "site-image-split"} ${className}`.trim()}
    src={image.url}
    alt={background ? "" : image.alt}
    {...(background ? { fill: true } : { width: 1448, height: 1086 })}
    sizes={background ? "100vw" : "(max-width: 767px) 90vw, (max-width: 1200px) 40vw, 560px"}
    unoptimized={!image.url.startsWith("/photos/")}
    preload={preload}
  />;
}
