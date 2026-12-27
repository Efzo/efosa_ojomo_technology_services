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

/** Published projects with a live demo, in display order. */
export function publicPortfolioProjects<T extends Pick<PortfolioProject, "isPublished" | "demoUrl" | "order" | "title">>(items: T[]): T[] {
  return items
    .filter((item) => item.isPublished && item.demoUrl.trim().length > 0)
    .slice()
    .sort((a, b) => a.order - b.order || a.title.localeCompare(b.title));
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
