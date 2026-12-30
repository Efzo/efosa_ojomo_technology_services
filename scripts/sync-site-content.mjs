// Writes content/site-content.json into the site database during a production
// build, once per change to the file. Preview builds and local builds skip it.
// Fields the file doesn't mention keep their admin-edited values.
import { readFileSync } from "node:fs";
import { contentHash, mergeContact, mergeHomepage, mergeNavigation, validateSiteContent } from "./site-content-merge.mjs";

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
      writes.push(prisma.page.update({ where: { slug: "home" }, data: { content: mergeHomepage(draft.content, content.homepage) } }));
      changed.push("homepage editor draft");
    }
    if (navigation?.value && content.navigation) {
      writes.push(prisma.siteSetting.update({ where: { key: "navigation.items" }, data: { value: mergeNavigation(navigation.value, content.navigation) } }));
      changed.push("menu links");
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
