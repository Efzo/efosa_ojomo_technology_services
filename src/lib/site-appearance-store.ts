import { prisma } from "@/lib/prisma";
import { publicRead } from "@/lib/public-cache";
import { getDemoSiteSetting, isSiteSettingsDatabaseReady } from "@/lib/site-settings";
import { companyLogosKey, pageImagesKey, readCompanyLogos, readPageImages, type SiteImageAsset } from "@/lib/site-appearance";
import { blogImageTypes } from "@/lib/blog-image-upload";

async function readAppearanceSetting(key: string) {
  if (!isSiteSettingsDatabaseReady()) return getDemoSiteSetting(key);
  return publicRead(`setting:${key}`, async () => (await prisma.siteSetting.findUnique({ where: { key }, select: { value: true } }))?.value).catch(() => undefined);
}

export async function getCompanyLogos() {
  const logos = readCompanyLogos(await readAppearanceSetting(companyLogosKey));
  const privateUrls = logos.map(({ logoUrl }) => logoUrl).filter((url) => url.includes(".private.blob.vercel-storage.com/"));
  if (!privateUrls.length || !isSiteSettingsDatabaseReady()) return logos;
  const assets = await publicRead("legacy-logo-assets", () => prisma.mediaAsset.findMany({
    where: { url: { in: privateUrls }, mimeType: { in: blogImageTypes } },
    select: { id: true, url: true, altText: true },
  })).catch(() => []);
  return logos.map((logo) => {
    const asset = assets.find((item) => item.url === logo.logoUrl);
    return asset ? { ...logo, logoUrl: `/api/media/${asset.id}`, alt: logo.alt || asset.altText } : logo;
  });
}

export async function getPageImages() {
  return readPageImages(await readAppearanceSetting(pageImagesKey));
}

export async function getSiteImageAssets(): Promise<SiteImageAsset[]> {
  if (!isSiteSettingsDatabaseReady()) return [];
  return prisma.mediaAsset.findMany({
    where: { mimeType: { in: blogImageTypes } },
    orderBy: { createdAt: "desc" }, take: 150,
    select: { id: true, filename: true, altText: true },
  }).catch(() => []);
}
