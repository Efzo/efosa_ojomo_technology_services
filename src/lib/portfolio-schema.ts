import { z } from "zod";
import { screenshotUrlSchema } from "@/lib/case-details";
import { isPortfolioHttpsUrl, portfolioLimits } from "@/lib/portfolio";

const httpsUrl = z.string().trim().max(2000).refine(isPortfolioHttpsUrl, "Use a complete HTTPS address, e.g. https://example.com.");

export const portfolioProjectSchema = z.object({
  id: z.string().trim().min(1).max(80),
  title: z.string().trim().min(portfolioLimits.titleMin).max(portfolioLimits.title),
  category: z.string().trim().max(portfolioLimits.category).default(""),
  summary: z.string().trim().min(portfolioLimits.summaryMin).max(portfolioLimits.summary),
  demoUrl: httpsUrl.or(z.literal("")).default(""),
  repoUrl: httpsUrl.or(z.literal("")).default(""),
  caseStudySlug: z.string().trim().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/).or(z.literal("")).default(""),
  tags: z.array(z.string().trim().min(1).max(portfolioLimits.tag)).max(portfolioLimits.tags).default([]),
  imageUrl: screenshotUrlSchema.or(z.literal("")).default(""),
  imageAlt: z.string().trim().max(portfolioLimits.imageAlt).default(""),
  order: z.number().int().min(0).max(portfolioLimits.order).default(0),
  isPublished: z.boolean().default(true),
})
  .refine((value) => Boolean(value.demoUrl || value.caseStudySlug), { message: "Add a live demo URL or link a case study", path: ["demoUrl"] })
  .refine((value) => !value.imageUrl || value.imageAlt.length >= 2, { message: "Add an image description (alt text)", path: ["imageAlt"] });

export const portfolioProjectsSchema = z.array(portfolioProjectSchema)
  .max(portfolioLimits.projects)
  .refine((items) => new Set(items.map((item) => item.id)).size === items.length, "Two projects share the same ID");
