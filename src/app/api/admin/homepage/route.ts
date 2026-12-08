import { getServerSession } from "next-auth";
import { z } from "zod";
import { publishPage, restorePageVersion, savePageDraft } from "@/app/actions/cms";
import { authOptions } from "@/lib/auth";
import { homeSchema } from "@/lib/home-content";
import { prisma } from "@/lib/prisma";

const requestSchema = z.discriminatedUnion("operation", [
  z.object({
    operation: z.literal("save"),
    content: homeSchema,
    metaTitle: z.string().trim().max(160),
    metaDescription: z.string().trim().max(320),
  }),
  z.object({ operation: z.literal("publish") }),
  z.object({ operation: z.literal("restore"), versionId: z.string().min(1).max(100) }),
]);

function failure(message: string, status: number) {
  return Response.json({ success: false, message }, { status });
}

export async function POST(request: Request) {
  const url = new URL(request.url);
  // Next.js may normalize the hostname in request.url, including on localhost.
  const host = request.headers.get("host") ?? url.host;
  if (request.headers.get("origin") !== `${url.protocol}//${host}`) {
    return failure("Open the homepage editor directly before saving.", 403);
  }
  if (request.headers.get("content-type")?.split(";")[0]?.trim() !== "application/json") {
    return failure("The homepage request must be JSON.", 415);
  }
  const parsed = requestSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    const field = issue?.path[0];
    if (field === "metaTitle") return failure("Keep the SEO title to 160 characters or fewer.", 400);
    if (field === "metaDescription") return failure("Keep the SEO description to 320 characters or fewer.", 400);
    return failure("The homepage request is invalid.", 400);
  }

  try {
    const session = await getServerSession(authOptions);
    if ((session as { verificationUnavailable?: boolean } | null)?.verificationUnavailable) {
      return failure("Your session could not be verified right now. Try again shortly.", 503);
    }
    if (!session?.user) return failure("Sign in again to save your homepage edits.", 401);
    if (!["OWNER", "EDITOR"].includes((session.user as { role?: string }).role ?? "")) {
      return failure("Your account does not have permission to edit the homepage.", 403);
    }

    const input = parsed.data;
    const page = await prisma.page.findUnique({ where: { slug: "home" }, select: { id: true } });
    if (input.operation === "save") {
      return Response.json(await savePageDraft({ ...input, id: page?.id, slug: "home", title: "Homepage" }));
    }
    if (!page) return failure("Save a homepage draft first.", 404);
    if (input.operation === "publish") return Response.json(await publishPage(page.id));
    return Response.json(await restorePageVersion(page.id, input.versionId));
  } catch {
    return failure("The homepage operation could not be confirmed. Try again shortly.", 503);
  }
}
