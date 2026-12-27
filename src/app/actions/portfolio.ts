"use server";

import { getServerSession } from "next-auth";
import type { Prisma } from "@prisma/client";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { isSiteSettingsDatabaseReady, setDemoSiteSetting } from "@/lib/site-settings";
import { revalidatePublicPath as revalidatePath } from "@/lib/public-cache";
import { portfolioSettingKey } from "@/lib/portfolio";
import { portfolioProjectsSchema } from "@/lib/portfolio-schema";

const fieldNames: Record<string, string> = {
  title: "title", category: "category", summary: "short description", demoUrl: "live demo URL", repoUrl: "source code URL",
  caseStudySlug: "case study", tags: "tags", imageUrl: "image", imageAlt: "image description", order: "display order",
};

async function requireEditor() {
  const session = await getServerSession(authOptions);
  let role = (session?.user as { role?: string } | undefined)?.role;
  // Read the current role from the database so a downgraded admin can't keep editing.
  if (isSiteSettingsDatabaseReady()) {
    const user = session?.user?.email ? await prisma.user.findUnique({ where: { email: session.user.email } }) : null;
    role = user?.role;
  }
  if (role !== "OWNER" && role !== "EDITOR") throw new Error("Unauthorized");
  return session;
}

/** Replaces the whole portfolio list. Order, visibility, and removals are all saved together. */
export async function updatePortfolioProjects(input: unknown) {
  const session = await requireEditor();
  const parsed = portfolioProjectsSchema.safeParse(input);
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    const row = typeof issue?.path[0] === "number" ? `Project ${issue.path[0] + 1}` : "Portfolio";
    const field = typeof issue?.path[1] === "string" ? ` ${fieldNames[issue.path[1]] ?? issue.path[1]}` : "";
    return { success: false, message: `${row}${field}: ${issue?.message ?? "invalid value"}. Nothing was saved.` };
  }
  const value = parsed.data;
  try {
    if (!isSiteSettingsDatabaseReady()) {
      setDemoSiteSetting(portfolioSettingKey, JSON.stringify(value));
    } else {
      const json = value as unknown as Prisma.InputJsonValue;
      await prisma.siteSetting.upsert({ where: { key: portfolioSettingKey }, update: { value: json }, create: { key: portfolioSettingKey, value: json } });
    }
  } catch {
    return { success: false, message: "The portfolio could not be saved. Check the database connection and try again. Your edits are still here." };
  }
  if (isSiteSettingsDatabaseReady()) {
    const actorId = (session?.user as { id?: string } | undefined)?.id;
    // The save already succeeded; a missing history entry shouldn't report it as failed.
    await prisma.auditEvent.create({ data: { action: "portfolio.updated", target: portfolioSettingKey, metadata: { projects: value.length, published: value.filter((item) => item.isPublished).length }, actorId: actorId || null } }).catch(() => undefined);
  }
  revalidatePath("/portfolio");
  revalidatePath("/admin/portfolio");
  return { success: true, message: `Portfolio saved: ${value.filter((item) => item.isPublished).length} of ${value.length} projects visible publicly.` };
}
