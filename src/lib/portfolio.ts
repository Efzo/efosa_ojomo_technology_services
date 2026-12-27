// The Portfolio page lists live demo projects and published case studies together.
// Portfolio projects are stored as one JSON list in SiteSetting, like testimonials,
// so the feature needs no database migration. Keep this file free of imports: the
// unit tests transpile it on its own.

export type PortfolioProject = {
  id: string;
  title: string;
  category: string;
  summary: string;
  demoUrl: string;
  repoUrl: string;
  caseStudySlug: string;
  tags: string[];
  imageUrl: string;
  imageAlt: string;
  order: number;
  isPublished: boolean;
};

export const portfolioSettingKey = "portfolio.projects";

// Shared by the admin form and the server-side schema.
export const portfolioLimits = {
  projects: 50,
  titleMin: 2,
  title: 120,
  category: 80,
  summaryMin: 10,
  summary: 600,
  tags: 12,
  tag: 40,
  imageAlt: 300,
  order: 999,
} as const;

// Shown until the first save from Admin → Portfolio & Live Demos.
export const portfolioDefaults: PortfolioProject[] = [
  {
    id: "citewise",
    title: "Citewise",
    category: "AI Agent · Documentation Q&A",
    summary: "Ask a framework question and get an answer drawn from the official documentation for FastAPI, NestJS, Next.js, TypeScript, Spring Boot, Django, and Flask. Every claim is footnoted to the page it came from, and answers the sources can't fully support are held for human review.",
    demoUrl: "https://citewise-mu.vercel.app/",
    repoUrl: "",
    caseStudySlug: "",
    tags: ["AI Agents", "RAG", "Citations", "Self-check", "Vercel"],
    imageUrl: "",
    imageAlt: "",
    order: 1,
    isPublished: true,
  },
  {
    id: "forma",
    title: "Forma",
    category: "AI Agent · Study Workspace",
    summary: "An AI workspace that turns textbooks, documentation, and PDFs into organized, source-grounded conversations, with page-cited answers, generated practice quizzes, live web research, and a bounded multi-step agent for research and study materials.",
    demoUrl: "https://forma-ai-agent.vercel.app/",
    repoUrl: "",
    caseStudySlug: "forma",
    tags: ["Next.js", "TypeScript", "Postgres", "Vercel Blob", "OpenAI API"],
    imageUrl: "",
    imageAlt: "",
    order: 2,
    isPublished: true,
  },
];

/** The fields of a published case study the Portfolio page shows. */
export type PortfolioCaseStudy = { slug: string; title: string; category: string; summary: string; images: string[]; stack: string[] };

/** One row on the public Portfolio page: a project, a case study, or a project linked to its case study. */
export type PortfolioWorkItem = Pick<PortfolioProject, "title" | "category" | "summary" | "demoUrl" | "repoUrl" | "caseStudySlug" | "tags" | "imageUrl" | "imageAlt"> & { key: string };

/**
 * Builds the public Portfolio list. Visible projects come first, in their admin order.
 * A project's case study link is kept only while that case study is published, and a
 * project with neither a demo nor a published case study is left out. Every published
 * case study that no visible project links to follows, so no write-up disappears.
 */
export function buildPortfolioWork(projects: PortfolioProject[], caseStudies: PortfolioCaseStudy[]): PortfolioWorkItem[] {
  const published = new Set(caseStudies.map((study) => study.slug));
  const visible = projects
    .filter((project) => project.isPublished)
    .slice()
    .sort((a, b) => a.order - b.order || a.title.localeCompare(b.title));
  const items: PortfolioWorkItem[] = visible.flatMap((project) => {
    const caseStudySlug = project.caseStudySlug && published.has(project.caseStudySlug) ? project.caseStudySlug : "";
    const demoUrl = project.demoUrl.trim();
    if (!demoUrl && !caseStudySlug) return [];
    const { id, title, category, summary, repoUrl, tags, imageUrl, imageAlt } = project;
    return [{ key: id, title, category, summary, demoUrl, repoUrl, caseStudySlug, tags, imageUrl, imageAlt }];
  });
  const linked = new Set(visible.map((project) => project.caseStudySlug).filter(Boolean));
  for (const study of caseStudies) {
    if (linked.has(study.slug)) continue;
    linked.add(study.slug);
    items.push({ key: `case-study-${study.slug}`, title: study.title, category: study.category, summary: study.summary, demoUrl: "", repoUrl: "", caseStudySlug: study.slug, tags: study.stack.slice(0, portfolioLimits.tags), imageUrl: study.images[0] ?? "", imageAlt: "" });
  }
  return items;
}

/** Turns "Next.js, RAG,  rag" into ["Next.js", "RAG"]: trimmed, no blanks, no repeats. */
export function parsePortfolioTags(text: string): string[] {
  const seen = new Set<string>();
  const tags: string[] = [];
  for (const raw of text.split(",")) {
    const tag = raw.trim().replace(/\s+/g, " ");
    const key = tag.toLowerCase();
    if (!tag || seen.has(key)) continue;
    seen.add(key);
    tags.push(tag);
  }
  return tags;
}

/** A complete HTTPS address with no embedded username or password. */
export function isPortfolioHttpsUrl(value: string): boolean {
  try {
    const url = new URL(value.trim());
    return url.protocol === "https:" && Boolean(url.hostname) && !url.username && !url.password;
  } catch {
    return false;
  }
}
