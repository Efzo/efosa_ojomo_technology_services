import type { ManagedTestimonial } from "@/lib/site-settings";

// The original editor pre-filled new rows with this text. It must never appear publicly.
export function hasTemplateText(item: Pick<ManagedTestimonial, "quote" | "name" | "role" | "company">) {
  return /^approved client quote$/i.test(item.quote.trim()) || /^client name$/i.test(item.name.trim()) || /^role$/i.test(item.role.trim()) || /^company$/i.test(item.company.trim());
}

export function publicTestimonials<T extends ManagedTestimonial>(items: T[]) {
  return items.filter((item) => item.isPublished && !hasTemplateText(item));
}
