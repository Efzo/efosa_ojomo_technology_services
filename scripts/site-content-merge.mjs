// Pure helpers for scripts/sync-site-content.mjs: they merge the repo's
// content file into what the site database already holds, field by field,
// so anything the file doesn't mention stays as it was edited in the admin.
import { createHash } from "node:crypto";

const sectionListKeys = new Set(["showAfterHero", "hideSections"]);
export const syncedPageSlugs = ["about", "book", "contact", "portfolio"];
const internalPath = /^\/(?!\/)[^\s\\]*$/;
const textFields = (object) => Object.entries(object ?? {}).every(([, value]) => typeof value === "string" && value.trim().length > 0);

const filled = (value) => typeof value === "string" ? value.trim().length > 0 : Array.isArray(value) ? value.length > 0 && value.every(filled) : value && typeof value === "object" ? Object.values(value).every((inner) => typeof inner !== "string" || inner.trim().length > 0 || inner === "") : true;

/** Applies the file's fields to one stored managed page's content. */
export function mergePage(current, patch) {
  if (!current || typeof current !== "object" || Array.isArray(current) || !patch) return current;
  return { ...current, ...structuredClone(patch) };
}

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
  if ((home.hideSections ?? []).includes("hero")) problems.push("homepage.hideSections can't hide the hero");
  for (const [slug, patch] of Object.entries(content.pages ?? {})) {
    if (!syncedPageSlugs.includes(slug)) problems.push(`pages.${slug} isn't a page the sync updates`);
    else if (!patch || typeof patch !== "object" || Array.isArray(patch) || !Object.keys(patch).length) problems.push(`pages.${slug} must list fields to change`);
    else if (!Object.values(patch).every(filled)) problems.push(`pages.${slug} has an empty field`);
  }
  for (const item of content.navigation?.addFirst ?? []) if (!item?.label?.trim() || !internalPath.test(item?.href ?? "")) problems.push("navigation.addFirst items need a label and a site path");
  if (content.seo && !["title", "description"].every((key) => content.seo[key] === undefined || (typeof content.seo[key] === "string" && content.seo[key].trim()))) problems.push("seo.title and seo.description must be text");
  if (content.contact?.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(content.contact.email)) problems.push("contact.email must be an email address");
  return problems;
}

/** Applies the file's homepage fields to one stored homepage (published or draft). */
export function mergeHomepage(current, patch) {
  if (!current || typeof current !== "object" || !patch) return current;
  const next = { ...current };
  // Each section object the file lists is merged field by field; a field the
  // file gives (text, or a whole list such as FAQ items) replaces the stored one.
  for (const [key, value] of Object.entries(patch)) {
    if (sectionListKeys.has(key) || !value || typeof value !== "object" || Array.isArray(value)) continue;
    next[key] = { ...(current[key] && typeof current[key] === "object" ? current[key] : {}), ...structuredClone(value) };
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
  next.sections = sections.filter((key) => key === "hero" || !(patch.hideSections ?? []).includes(key));
  return next;
}

/** Adds links the file lists to the front of a saved menu when they're missing. */
export function mergeNavigation(current, patch) {
  if (!Array.isArray(current) || !patch?.addFirst?.length) return current;
  const missing = patch.addFirst.filter((item) => !current.some((saved) => saved?.href === item.href));
  return [...missing, ...current];
}

export function mergeSeo(current, patch) {
  if (!patch) return current;
  return { ...(current && typeof current === "object" && !Array.isArray(current) ? current : {}), ...patch };
}

export function mergeContact(current, patch) {
  if (!patch?.email) return current;
  return { availability: "", ...(current && typeof current === "object" ? current : {}), email: patch.email };
}
