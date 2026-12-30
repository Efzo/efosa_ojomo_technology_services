// Pure helpers for scripts/sync-site-content.mjs: they merge the repo's
// content file into what the site database already holds, field by field,
// so anything the file doesn't mention stays as it was edited in the admin.
import { createHash } from "node:crypto";

const internalPath = /^\/(?!\/)[^\s\\]*$/;
const textFields = (object) => Object.entries(object ?? {}).every(([, value]) => typeof value === "string" && value.trim().length > 0);

export function contentHash(text) {
  return createHash("sha256").update(text).digest("hex");
}

export function validateSiteContent(content) {
  const problems = [];
  const home = content.homepage ?? {};
  if (home.hero && !textFields(home.hero)) problems.push("homepage.hero fields must be non-empty text");
  for (const key of ["primaryHref", "secondaryHref"]) if (home.hero?.[key] && !internalPath.test(home.hero[key])) problems.push(`homepage.hero.${key} must be a site path like /book`);
  if (home.demo) {
    if (!textFields(home.demo)) problems.push("homepage.demo fields must be non-empty text");
    if (!/^https:\/\//.test(home.demo.demoUrl ?? "")) problems.push("homepage.demo.demoUrl must start with https://");
    if (!internalPath.test(home.demo.offerHref ?? "")) problems.push("homepage.demo.offerHref must be a site path");
  }
  if (home.useCases) {
    const { cards, sources, ...rest } = home.useCases;
    if (!textFields(rest)) problems.push("homepage.useCases text fields must be non-empty text");
    if (!Array.isArray(cards) || !cards.length || !cards.every((card) => textFields(card) && card.title && card.question)) problems.push("homepage.useCases.cards need a title and a question");
    if (!Array.isArray(sources) || !sources.every((source) => typeof source === "string" && source.trim())) problems.push("homepage.useCases.sources must be a list of names");
  }
  for (const item of content.navigation?.addFirst ?? []) if (!item?.label?.trim() || !internalPath.test(item?.href ?? "")) problems.push("navigation.addFirst items need a label and a site path");
  if (content.contact?.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(content.contact.email)) problems.push("contact.email must be an email address");
  return problems;
}

/** Applies the file's homepage fields to one stored homepage (published or draft). */
export function mergeHomepage(current, patch) {
  if (!current || typeof current !== "object" || !patch) return current;
  const next = { ...current };
  if (patch.hero) next.hero = { ...current.hero, ...patch.hero };
  // Other sections the file lists (demo, useCases) replace the stored ones whole.
  for (const [key, value] of Object.entries(patch)) {
    if (key !== "hero" && key !== "showAfterHero" && value && typeof value === "object") next[key] = structuredClone(value);
  }
  // Each listed section goes after the one before it in the list (the first after
  // the hero), but only if it's hidden; a section already shown keeps its place.
  const sections = Array.isArray(current.sections) ? [...current.sections] : [];
  let anchor = "hero";
  for (const key of patch.showAfterHero ?? []) {
    if (!sections.includes(key)) {
      const anchorIndex = sections.indexOf(anchor);
      sections.splice(anchorIndex < 0 ? 0 : anchorIndex + 1, 0, key);
    }
    anchor = key;
  }
  next.sections = sections;
  return next;
}

/** Adds links the file lists to the front of a saved menu when they're missing. */
export function mergeNavigation(current, patch) {
  if (!Array.isArray(current) || !patch?.addFirst?.length) return current;
  const missing = patch.addFirst.filter((item) => !current.some((saved) => saved?.href === item.href));
  return [...missing, ...current];
}

export function mergeContact(current, patch) {
  if (!patch?.email) return current;
  return { availability: "", ...(current && typeof current === "object" ? current : {}), email: patch.email };
}
