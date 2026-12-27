import { get } from "@vercel/blob";
import { prisma } from "@/lib/prisma";
import { companyLogosKey, pageImagesKey, readCompanyLogos, readPageImages } from "@/lib/site-appearance";

// Same key as portfolioSettingKey in src/lib/portfolio.ts. Kept literal so this route's tests can load it on its own.
const portfolioProjectsKey = "portfolio.projects";

/** True when a visible portfolio project uses this image. */
function usedByVisibleProject(value: unknown, path: string) {
  return Array.isArray(value) && value.some((item) => Boolean(item) && typeof item === "object" && (item as { isPublished?: unknown }).isPublished === true && (item as { imageUrl?: unknown }).imageUrl === path);
}

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  try {
    let referenced = await prisma.caseStudy.findFirst({ where: { isPublished: true, status: "PUBLISHED", images: { has: `/api/media/${id}` } }, select: { id: true } });
    if (!referenced) referenced = await prisma.blogPost.findFirst({ where: { status: "PUBLISHED", OR: [{ featuredImage: `/api/media/${id}` }, { content: { contains: `<img src="/api/media/${id}"` } }] }, select: { id: true } });
    if (!referenced) {
      const snapshot = await prisma.siteSetting.findUnique({ where: { key: "page.about.published" } });
      const value = snapshot?.value as { content?: { imageUrl?: string; aboutImageUrl?: string }; unpublished?: boolean } | null;
      if (value && !value.unpublished && [value.content?.imageUrl, value.content?.aboutImageUrl].includes(`/api/media/${id}`)) referenced = { id: "about" };
      if (!snapshot) referenced = await prisma.page.findFirst({ where: { slug: "about", isPublished: true, status: "PUBLISHED", OR: [{ content: { path: ["imageUrl"], equals: `/api/media/${id}` } }, { content: { path: ["aboutImageUrl"], equals: `/api/media/${id}` } }] }, select: { id: true } });
    }
    const asset = await prisma.mediaAsset.findUnique({ where: { id } });
    if (!asset || !["image/png", "image/jpeg", "image/webp", "image/avif", "image/gif"].includes(asset.mimeType)) return new Response(null, { status: 404 });
    if (!referenced) {
      const [logos, images, portfolio] = await Promise.all([
        prisma.siteSetting.findUnique({ where: { key: companyLogosKey }, select: { value: true } }),
        prisma.siteSetting.findUnique({ where: { key: pageImagesKey }, select: { value: true } }),
        prisma.siteSetting.findUnique({ where: { key: portfolioProjectsKey }, select: { value: true } }),
      ]);
      const path = `/api/media/${id}`;
      const hasLogo = readCompanyLogos(logos?.value).some((logo) => logo.logoUrl === path || logo.logoUrl === asset.url);
      const hasImage = Object.values(readPageImages(images?.value)).some((image) => image?.url === path);
      const hasProject = usedByVisibleProject(portfolio?.value, path);
      if (!hasLogo && !hasImage && !hasProject) return new Response(null, { status: 404 });
    }
    const result = await get(asset.storageKey, { access: "private" });
    if (!result || result.statusCode !== 200 || !result.stream) return new Response(null, { status: 404 });
    return new Response(result.stream, { headers: { "Content-Type": asset.mimeType, "X-Robots-Tag": "index, follow, max-image-preview:large", "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff", "Content-Security-Policy": "default-src 'none'; sandbox" } });
  } catch { return new Response(null, { status: 503 }); }
}
