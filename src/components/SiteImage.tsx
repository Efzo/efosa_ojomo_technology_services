import Image from "next/image";
import type { CSSProperties } from "react";
import { imageFrameFor, type ImageFrame, type PageImage, type PageImagePlacement } from "@/lib/site-appearance";

function frameProperties(frame: ImageFrame, viewport: "desktop" | "mobile") {
  const ratio = frame.mode === "portrait" ? "4 / 5" : frame.mode === "landscape" ? "4 / 3" : "auto";
  return {
    [`--${viewport}-image-ratio`]: ratio,
    [`--${viewport}-image-size`]: `${frame.size}%`,
    [`--${viewport}-image-width-cap`]: frame.mode === "portrait" ? (viewport === "mobile" ? "25.6rem" : "29rem") : "100%",
    [`--${viewport}-image-fit`]: frame.mode === "original" ? "contain" : "cover",
    [`--${viewport}-image-position`]: `${frame.x}% ${frame.y}%`,
    [`--${viewport}-image-zoom`]: frame.mode === "original" ? 1 : frame.zoom / 100,
  };
}

export default function SiteImage({ image, pageImage, preload = false, className = "" }: { image: PageImage; pageImage?: PageImagePlacement; preload?: boolean; className?: string }) {
  const background = image.placement === "background";
  const style = {
    ...frameProperties(imageFrameFor(image, "desktop", pageImage), "desktop"),
    ...frameProperties(imageFrameFor(image, "mobile", pageImage), "mobile"),
  } as CSSProperties;
  return <div className={`site-image-frame ${background ? "site-image-frame-background" : "site-image-frame-inline"} ${className}`.trim()} style={style}>
    <Image
      src={image.url}
      alt={background ? "" : image.alt}
      draggable={false}
      {...(background ? { fill: true } : { width: 1448, height: 1086 })}
      sizes={background ? "100vw" : "(max-width: 767px) 90vw, (max-width: 1200px) 40vw, 560px"}
      unoptimized={!image.url.startsWith("/photos/")}
      preload={preload}
    />
  </div>;
}
