import { z } from "zod";
export const screenshotUrlSchema = z.string().trim().max(2000).refine((value) => /^\/api\/media\/[a-z0-9-]+$/.test(value) || isPublicHttpsUrl(value), "Use an HTTPS screenshot URL or a managed image.");
function isPublicHttpsUrl(value: string) {
  try { const url = new URL(value); return url.protocol === "https:" && !url.username && !url.password; }
  catch { return false; }
}
const optionalWebUrl = z.string().trim().max(2000).refine((value) => !value || isPublicHttpsUrl(value), "Use a complete HTTPS URL without embedded credentials.").default("");
// Character limits shared by the admin form and saveCaseStudy. Generous on purpose: the database columns are unbounded text.
export const caseStudyLimits = { summary: 1000, businessProblem: 10000, role: 5000, requirements: 10000, architecture: 10000, implementation: 20000, challenges: 10000, outcomes: 10000, tradeoffs: 10000, lessons: 10000, feature: 500, features: 50 } as const;
export const caseDetailsSchema = z.object({
  tradeoffs: z.string().trim().max(caseStudyLimits.tradeoffs).default(""),
  features: z.array(z.string().trim().min(1).max(caseStudyLimits.feature)).max(caseStudyLimits.features).default([]),
  lessons: z.string().trim().max(caseStudyLimits.lessons).default(""),
  productUrl: optionalWebUrl,
  embedUrl: optionalWebUrl,
  showEmbed: z.boolean().default(false),
  screenshots: z.array(z.object({ url: screenshotUrlSchema, alt: z.string().trim().max(300).default(""), caption: z.string().trim().max(500).default("") })).max(20).default([]),
}).refine((value) => !value.showEmbed || Boolean(value.embedUrl), "Add a preview URL before enabling the embedded preview.");
export type CaseDetails = z.infer<typeof caseDetailsSchema>;
export const emptyCaseDetails: CaseDetails = { tradeoffs: "", features: [], lessons: "", productUrl: "", embedUrl: "", showEmbed: false, screenshots: [] };
