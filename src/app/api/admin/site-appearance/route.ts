import { getServerSession } from "next-auth";
import { revalidatePath, revalidateTag } from "next/cache";
import { z } from "zod";
import { authOptions } from "@/lib/auth";
import { blogImageTypes } from "@/lib/blog-image-upload";
import { prisma } from "@/lib/prisma";
import { PUBLIC_CONTENT_TAG } from "@/lib/public-cache";
import { companyLogosKey, companyLogosSchema, pageImagesKey, pageImagesSchema, publicMediaId } from "@/lib/site-appearance";
import { isSiteSettingsDatabaseReady, setDemoSiteSetting } from "@/lib/site-settings";

const inputSchema = z.discriminatedUnion("section", [
  z.object({ section: z.literal("logos"), value: companyLogosSchema }),
  z.object({ section: z.literal("images"), value: pageImagesSchema }),
]);

function failure(message: string, status: number) {
  return Response.json({ message }, { status });
}

export async function POST(request: Request) {
  const url = new URL(request.url);
  const host = request.headers.get("host") ?? url.host;
  if (request.headers.get("origin") !== `${url.protocol}//${host}`) return failure("Open Site Settings directly before saving.", 403);

  try {
    const session = await getServerSession(authOptions);
    const user = session?.user as { id?: string; role?: string } | undefined;
    if ((session as { verificationUnavailable?: boolean } | null)?.verificationUnavailable) {
      return failure("Account verification is unavailable. Try again shortly.", 503);
    }
    if (!user?.id) return failure("Sign in again before saving these settings.", 401);
    if (user.role !== "OWNER") return failure("Only the site owner can publish these settings.", 403);

    const parsed = inputSchema.safeParse(await request.json().catch(() => null));
    if (!parsed.success) return failure("Check that each entry has a valid image and its text fits the field limits.", 400);

    const { section, value } = parsed.data;
    const key = section === "logos" ? companyLogosKey : pageImagesKey;
    if (isSiteSettingsDatabaseReady()) {
      const ids = [...new Set((section === "logos" ? parsed.data.value.map((item) => item.logoUrl)
        : Object.values(parsed.data.value).flatMap((item) => item ? [item.url] : [])).flatMap((image) => {
          const id = publicMediaId(image);
          return id ? [id] : [];
        }))];
      if (ids.length && await prisma.mediaAsset.count({ where: { id: { in: ids }, mimeType: { in: blogImageTypes } } }) !== ids.length) {
        return failure("One of these library images is unavailable. Select it again or upload a replacement.", 400);
      }
      await prisma.$transaction([
        prisma.siteSetting.upsert({ where: { key }, create: { key, value }, update: { value } }),
        prisma.auditEvent.create({ data: { actorId: user.id, action: "setting.updated", target: key } }),
      ]);
    } else if (process.env.DEMO_MODE === "true") {
      setDemoSiteSetting(key, JSON.stringify(value));
    } else {
      return failure("Connect the site database before publishing these settings.", 503);
    }
    revalidateTag(PUBLIC_CONTENT_TAG, { expire: 0 });
    revalidatePath("/", "layout");
    return Response.json({ message: section === "logos" ? "Company logos saved." : "Page images saved." });
  } catch {
    return failure("The settings could not be confirmed. Your edits are still here.", 503);
  }
}
