import { publicRead } from "@/lib/public-cache";
import { prisma } from "@/lib/prisma";
import { getDemoSiteSetting, isSiteSettingsDatabaseReady } from "@/lib/site-settings";
import { portfolioDefaults, portfolioSettingKey, type PortfolioProject } from "@/lib/portfolio";
import { portfolioProjectSchema } from "@/lib/portfolio-schema";

// A saved list is used as is, even when empty. Rows that no longer validate are skipped.
function fromSavedValue(value: unknown): PortfolioProject[] {
  if (!Array.isArray(value)) return portfolioDefaults;
  return value.flatMap((item) => {
    const parsed = portfolioProjectSchema.safeParse(item);
    return parsed.success ? [parsed.data] : [];
  });
}

/** Saved portfolio projects, or the starter projects (Citewise and Forma) until the first save. */
export async function getPortfolioProjects(): Promise<PortfolioProject[]> {
  if (!isSiteSettingsDatabaseReady()) {
    const demoValue = getDemoSiteSetting(portfolioSettingKey);
    if (!demoValue) return portfolioDefaults;
    try { return fromSavedValue(JSON.parse(demoValue)); } catch { return portfolioDefaults; }
  }
  try {
    const record = await publicRead(`setting:${portfolioSettingKey}`, () => prisma.siteSetting.findUnique({ where: { key: portfolioSettingKey } }));
    return record ? fromSavedValue(record.value) : portfolioDefaults;
  } catch {
    return portfolioDefaults;
  }
}
