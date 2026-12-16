import { z } from "zod";

export const companyLogosKey = "trust.logos";
export const pageImagesKey = "appearance.pageImages";
export const pageImagePlacements = {
  home: { label: "Homepage hero", href: "/" },
  "home-business": { label: "Homepage business owner card", href: "/#audience-paths", fixed: true },
  "home-founder": { label: "Homepage founder card", href: "/#audience-paths", fixed: true },
  "home-featured": { label: "Homepage featured work", href: "/#featured-work", fixed: true },
  "for-businesses": { label: "Business Owner landing page hero", href: "/for-businesses" },
  "for-founders": { label: "Founder landing page hero", href: "/for-founders" },
  "for-enterprises": { label: "Enterprise landing page hero", href: "/for-enterprises" },
  services: { label: "Services page hero", href: "/services" },
  about: { label: "About page hero", href: "/about" },
  "case-studies": { label: "Case Studies page hero", href: "/case-studies" },
} as const;
export type PageImagePlacement = keyof typeof pageImagePlacements;

export const bundledSiteImages = [
  { url: "/photos/Efzo_Consultant.png", name: "Consulting session", alt: "Efosa Ojomo speaking during a consulting discussion" },
  { url: "/photos/Efosa.jpg", name: "Efosa Ojomo portrait", alt: "Professional portrait of Efosa Ojomo" },
  { url: "/photos/IMG_1180.jpg", name: "About portrait", alt: "Portrait of Efosa Ojomo" },
];

export function publicMediaId(url: string) {
  return /^\/api\/media\/([a-z0-9-]+)$/i.exec(url)?.[1];
}

export const siteImageUrl = z.string().trim().max(1600).refine((value) => {
  if (publicMediaId(value)) return true;
  if (/^\/(?!\/|api\/)[\w./-]+\.(png|jpe?g|webp|avif|gif|svg)$/i.test(value) && !value.split("/").some((part) => part === "." || part === "..")) return true;
  try {
    const url = new URL(value);
    return url.protocol === "https:" && !url.username && !url.password;
  } catch { return false; }
}, "Choose a library image or enter a valid HTTPS image URL.");

export const companyLogoSchema = z.object({
  name: z.string().trim().max(120).default(""),
  logoUrl: siteImageUrl,
  alt: z.string().trim().max(300).default(""),
});
export const companyLogosSchema = z.array(companyLogoSchema).max(30);
export type CompanyLogo = z.infer<typeof companyLogoSchema>;

const imageFrameSchema = z.object({
  mode: z.enum(["original", "portrait", "landscape", "cover"]),
  size: z.number().int().min(40).max(100),
  zoom: z.number().int().min(100).max(220),
  x: z.number().int().min(0).max(100),
  y: z.number().int().min(0).max(100),
});
export type ImageFrame = z.infer<typeof imageFrameSchema>;
export type ImageViewport = "desktop" | "mobile";

const pageImageSchema = z.object({
  url: siteImageUrl,
  alt: z.string().trim().max(300).default(""),
  placement: z.enum(["split", "background"]).default("split"),
  framing: z.partialRecord(z.enum(["desktop", "mobile"]), imageFrameSchema).optional(),
});
export type PageImage = z.infer<typeof pageImageSchema>;
export const pageImagesSchema = z.partialRecord(z.enum(Object.keys(pageImagePlacements) as PageImagePlacement[]), pageImageSchema);
export type PageImages = z.infer<typeof pageImagesSchema>;

export function defaultImageFrame(placement: PageImage["placement"]): ImageFrame {
  return { mode: placement === "background" ? "cover" : "original", size: 100, zoom: 100, x: 50, y: placement === "background" ? 28 : 50 };
}

export function imageFrameFor(image: PageImage, viewport: ImageViewport, pageImage?: PageImagePlacement): ImageFrame {
  const useOriginalOnMobile = viewport === "mobile" && pageImage === "home" && image.placement === "split";
  const fallback = defaultImageFrame(image.placement);
  const frame = image.framing?.[viewport] ?? (useOriginalOnMobile ? fallback : image.framing?.desktop ?? fallback);
  if (frame.mode === "original") return frame;
  if (image.placement === "background") return { ...frame, mode: "cover" };
  return frame.mode === "cover" ? { ...frame, mode: "landscape" } : frame;
}

export const defaultPageImages: PageImages = {
  home: { url: bundledSiteImages[0].url, alt: bundledSiteImages[0].alt, placement: "split" },
};

export type SiteImageAsset = { id: string; filename: string; altText: string };

function unpackSetting(value: unknown) {
  if (typeof value !== "string") return value;
  try { return JSON.parse(value) as unknown; } catch { return undefined; }
}

export function readCompanyLogos(value: unknown): CompanyLogo[] {
  const input = unpackSetting(value);
  if (!Array.isArray(input)) return [];
  return input.slice(0, 30).flatMap((row) => {
    const parsed = companyLogoSchema.safeParse(row);
    return parsed.success ? [parsed.data] : [];
  });
}

export function readPageImages(value: unknown): PageImages {
  if (value === undefined || value === null) return defaultPageImages;
  const input = unpackSetting(value);
  return Object.fromEntries(Object.keys(pageImagePlacements).flatMap((key) => {
    const parsed = pageImageSchema.safeParse((input as Record<string, unknown> | undefined)?.[key]);
    return parsed.success ? [[key, parsed.data]] : [];
  }));
}

export function adminImageSrc(url: string) {
  const id = publicMediaId(url);
  return id ? `/api/admin/media/${id}` : url;
}
