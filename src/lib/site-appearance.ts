import { z } from "zod";

export const companyLogosKey = "trust.logos";
export const pageImagesKey = "appearance.pageImages";
export const pageImagePlacementNames = {
  home: "Homepage hero",
  "for-businesses": "Business owner landing page",
  "for-founders": "Founder landing page",
  services: "Services page",
  about: "About page",
  "case-studies": "Case Studies page",
} as const;
export type PageImagePlacement = keyof typeof pageImagePlacementNames;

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

const pageImageSchema = z.object({
  url: siteImageUrl,
  alt: z.string().trim().max(300).default(""),
  placement: z.enum(["split", "background"]).default("split"),
});
export type PageImage = z.infer<typeof pageImageSchema>;
export const pageImagesSchema = z.partialRecord(z.enum(Object.keys(pageImagePlacementNames) as PageImagePlacement[]), pageImageSchema);
export type PageImages = z.infer<typeof pageImagesSchema>;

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
  return Object.fromEntries(Object.keys(pageImagePlacementNames).flatMap((key) => {
    const parsed = pageImageSchema.safeParse((input as Record<string, unknown> | undefined)?.[key]);
    return parsed.success ? [[key, parsed.data]] : [];
  }));
}

export function adminImageSrc(url: string) {
  const id = publicMediaId(url);
  return id ? `/api/admin/media/${id}` : url;
}
