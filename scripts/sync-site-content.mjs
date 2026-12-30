// Writes content/site-content.json into the site database during a production
// build, once per change to the file. Preview builds and local builds skip it.
// Fields the file doesn't mention keep their admin-edited values.
import { readFileSync } from "node:fs";
import { contentHash, mergeContact, mergeHomepage, mergeNavigation, mergePage, mergeSeo, syncedPageSlugs, validateSiteContent } from "./site-content-merge.mjs";

const SYNC_KEY = "content.sync";
const force = process.argv.includes("--force");
const isProduction = process.env.VERCEL_ENV === "production" || process.env.CONTEXT === "production";

async function main() {
  if (!isProduction && !force) return console.log("[content] Not a production build; skipping content sync.");
  if (!process.env.DATABASE_URL) return console.log("[content] DATABASE_URL is not set; skipping content sync.");

  const text = readFileSync(new URL("../content/site-content.json", import.meta.url), "utf8");
  const content = JSON.parse(text);
  const problems = validateSiteContent(content);
  if (problems.length) throw new Error(`content/site-content.json: ${problems.join("; ")}`);
  const hash = contentHash(text);

  const { PrismaClient } = await import("@prisma/client");
  const prisma = new PrismaClient();
  try {
    const synced = await prisma.siteSetting.findUnique({ where: { key: SYNC_KEY } });
    if (synced?.value?.hash === hash) return console.log("[content] Content file unchanged since the last sync; nothing to do.");

    const [published, draft, navigation, contact] = await Promise.all([
      prisma.siteSetting.findUnique({ where: { key: "homepage.published" } }),
      prisma.page.findUnique({ where: { slug: "home" } }),
      prisma.siteSetting.findUnique({ where: { key: "navigation.items" } }),
      prisma.siteSetting.findUnique({ where: { key: "contact.details" } }),
    ]);
    const writes = [];
    const changed = [];
    if (published?.value) {
      writes.push(prisma.siteSetting.update({ where: { key: "homepage.published" }, data: { value: mergeHomepage(published.value, content.homepage) } }));
      changed.push("published homepage");
    }
    if (draft?.content) {
      writes.push(prisma.page.update({ where: { slug: "home" }, data: { content: mergeHomepage(draft.content, content.homepage), ...(content.seo?.title ? { metaTitle: content.seo.title } : {}), ...(content.seo?.description ? { metaDescription: content.seo.description } : {}) } }));
      changed.push("homepage editor draft");
    }
    if (navigation?.value && content.navigation) {
      writes.push(prisma.siteSetting.update({ where: { key: "navigation.items" }, data: { value: mergeNavigation(navigation.value, content.navigation) } }));
      changed.push("menu links");
    }
    for (const [slug, patch] of Object.entries(content.pages ?? {})) {
      if (!syncedPageSlugs.includes(slug)) continue;
      const [snapshot, page] = await Promise.all([
        prisma.siteSetting.findUnique({ where: { key: `page.${slug}.published` } }),
        prisma.page.findUnique({ where: { slug } }),
      ]);
      const stored = snapshot?.value;
      if (stored && typeof stored === "object" && !Array.isArray(stored) && stored.content && typeof stored.content === "object") {
        writes.push(prisma.siteSetting.update({ where: { key: `page.${slug}.published` }, data: { value: { ...stored, content: mergePage(stored.content, patch) } } }));
        changed.push(`${slug} page`);
      }
      if (page?.content && typeof page.content === "object" && !Array.isArray(page.content)) {
        writes.push(prisma.page.update({ where: { slug }, data: { content: mergePage(page.content, patch) } }));
        changed.push(`${slug} page draft`);
      }
    }
    if (content.seo) {
      const [site, home] = await Promise.all([
        prisma.siteSetting.findUnique({ where: { key: "seo.settings" } }),
        prisma.siteSetting.findUnique({ where: { key: "homepage.seo" } }),
      ]);
      const siteValue = mergeSeo(site?.value, content.seo);
      writes.push(prisma.siteSetting.upsert({ where: { key: "seo.settings" }, create: { key: "seo.settings", value: siteValue }, update: { value: siteValue } }));
      if (home) writes.push(prisma.siteSetting.update({ where: { key: "homepage.seo" }, data: { value: mergeSeo(home.value, content.seo) } }));
      changed.push("search titles and descriptions");
    }
    if (content.contact) {
      const value = mergeContact(contact?.value, content.contact);
      writes.push(prisma.siteSetting.upsert({ where: { key: "contact.details" }, create: { key: "contact.details", value }, update: { value } }));
      changed.push("contact email");
    }
    writes.push(prisma.siteSetting.upsert({ where: { key: SYNC_KEY }, create: { key: SYNC_KEY, value: { hash, syncedAt: new Date().toISOString() } }, update: { value: { hash, syncedAt: new Date().toISOString() } } }));
    await prisma.$transaction(writes);
    console.log(`[content] Synced content/site-content.json: ${changed.join(", ") || "nothing stored yet to update"}.`);
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((error) => {
  // A failed sync leaves the database unchanged and stops the build, so the
  // live site keeps serving the last good deployment.
  console.error("[content] Content sync failed:", error.message);
  process.exit(1);
});
