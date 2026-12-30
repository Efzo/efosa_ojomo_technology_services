"use client";

import { useState, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import { ChevronDown, History } from "lucide-react";
import { applyOfferCopy, homeDefaults, homeSchema, type HomeContent } from "@/lib/home-content";

type Section = HomeContent["sections"][number];
const homepageFieldLabels: Record<string, string> = {
  "hero.secondaryHref": "Second button URL",
  "demo.demoUrl": "Live demo link (https)",
  "demo.offerHref": "Offer page URL",
  "hero.contactCta": "Contact button text",
  "hero.contactHref": "Contact button URL",
  "hero.logosLabel": "Logo strip heading (leave empty to hide)",
  "engagements.title": "Section heading",
  "engagements.subheadline": "Section introduction",
};
const defaultMetaTitle = "Efosa Ojomo — Technical Product Manager & AI Engineer";
const inputClass ="block w-full mt-2 p-3 rounded bg-midnight border border-glass";
const recoveryKey = "ojomo.admin.homepageRecovery";
const recoveryLifetimeMs = 30 * 60_000;

function readRecovery() {
  try { return window.sessionStorage.getItem(recoveryKey); }
  catch { return null; }
}

// A recovery snapshot is written immediately before a full reload.
const subscribeToRecovery = () => () => {};
const serverRecovery = () => null;

type HomepageRequest =
  | { operation: "save"; content: HomeContent; metaTitle: string; metaDescription: string }
  | { operation: "publish" }
  | { operation: "restore"; versionId: string };

async function requestHomepage(input: HomepageRequest) {
  const response = await fetch("/api/admin/homepage", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });
  const result: { success: boolean; message: string; id?: string } = await response.json();
  if (typeof result?.success !== "boolean" || typeof result.message !== "string") {
    throw new Error("Unexpected homepage response");
  }
  return { ...result, signInRequired: response.status === 401 };
}

export default function HomeEditor({ page, versions }: {
  page?: { id: string; content: unknown; metaTitle: string | null; metaDescription: string | null };
  versions: { id: string; version: number; createdAt: string }[];
}) {
  const parsed = homeSchema.safeParse(page?.content);
  const [content, setContent] = useState(parsed.success ? parsed.data : homeDefaults);
  const [id, setId] = useState(page?.id);
  const [metaTitle, setMetaTitle] = useState(page?.metaTitle ?? defaultMetaTitle);
  const [metaDescription, setMetaDescription] = useState(page?.metaDescription ?? homeDefaults.hero.subheadline);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [reloadAvailable, setReloadAvailable] = useState(false);
  const [recoveryDismissed, setRecoveryDismissed] = useState(false);
  const savedRecovery = useSyncExternalStore(subscribeToRecovery, readRecovery, serverRecovery);
  const router = useRouter();

  function reloadEditor() {
    try {
      window.sessionStorage.setItem(recoveryKey, JSON.stringify({ content, metaTitle, metaDescription, expiresAt: Date.now() + recoveryLifetimeMs }));
    } catch {
      setMessage("This browser could not hold a copy of your edits. Copy the changed fields before reloading.");
      return;
    }
    window.location.reload();
  }

  function restoreEdits() {
    try {
      const snapshot = JSON.parse(savedRecovery ?? "null");
      const recovered = homeSchema.safeParse(snapshot?.content);
      if (!recovered.success || !(snapshot.expiresAt > Date.now()) || typeof snapshot.metaTitle !== "string" || typeof snapshot.metaDescription !== "string") {
        setMessage("The browser copy of your edits has expired or could not be read.");
      } else {
        setContent(recovered.data);
        setMetaTitle(snapshot.metaTitle);
        setMetaDescription(snapshot.metaDescription);
        setMessage("Unsaved edits restored. Save a draft to keep them.");
      }
      window.sessionStorage.removeItem(recoveryKey);
    } catch {
      setMessage("The browser copy of your edits could not be read.");
    } finally {
      setRecoveryDismissed(true);
    }
  }

  async function save(publish: boolean, preview = false) {
    setReloadAvailable(false);
    const validation = homeSchema.safeParse(content);
    if (!validation.success) {
      setMessage(validation.error.issues.map((issue) => `${issue.path.join(" / ")}: ${issue.message}`).join("; "));
      return;
    }
    setBusy(true);
    let draftSaved = false;
    try {
      const result = await requestHomepage({ operation: "save", content: validation.data, metaTitle, metaDescription });
      setMessage(result.message);
      setReloadAvailable(result.signInRequired);
      if (result.success && result.id) {
        draftSaved = true;
        setId(result.id);
        if (publish) {
          const publication = await requestHomepage({ operation: "publish" });
          setMessage(publication.success ? publication.message : `Draft saved. ${publication.message}`);
          setReloadAvailable(publication.signInRequired);
        }
        if (preview) { window.location.assign(new URL("/api/admin/preview?slug=home", window.location.origin).href); return; }
        router.refresh();
      }
    } catch {
      setMessage(draftSaved ? "Draft saved. Publishing could not be confirmed." : "The editor could not confirm the save. Your edits are still here.");
      setReloadAvailable(true);
    }
    finally { setBusy(false); }
  }

  function toggle(key: Section) {
    if (key === "hero") return;
    setContent((current) => ({ ...current, sections: current.sections.includes(key) ? current.sections.filter((item) => item !== key) : [...current.sections, key] }));
  }
  function move(index: number, direction: number) {
    const sections = [...content.sections];
    const target = index + direction;
    if (target < 0 || target >= sections.length) return;
    [sections[index], sections[target]] = [sections[target], sections[index]];
    setContent({ ...content, sections });
  }

  return <div className="space-y-6">
    <h1 className="text-3xl font-bold">Edit Homepage</h1>
    <p className="text-slate-muted">Edit sections, FAQs, links, and metadata. Drafts stay private until published.</p>
    <div className="flex flex-wrap gap-3">
      <a href="/admin/settings#page-images" className="btn-secondary" target="_blank" rel="noreferrer">Change homepage hero image</a>
      <a href="/admin/settings#logos" className="btn-secondary" target="_blank" rel="noreferrer">Manage homepage logos</a>
      <a href="#homepage-engagements" className="btn-secondary">Edit homepage engagements</a>
    </div>
    {savedRecovery && !recoveryDismissed && <button className="btn-secondary" disabled={busy} onClick={restoreEdits}>Restore unsaved homepage edits</button>}
    <section className="glass-panel p-6 space-y-4"><h2 className="text-xl font-bold">Default homepage</h2><p className="text-slate-muted">Load the built-in homepage (product management and AI engineering positioning) into this form. The site also shows this version if the database is unavailable. Review and preview before publishing.</p><button className="btn-secondary" disabled={busy} onClick={() => { if (confirm("Replace this form with the default homepage? Published content stays unchanged until you publish.")) { setContent(structuredClone(homeDefaults)); setMetaTitle(defaultMetaTitle); setMetaDescription(homeDefaults.hero.subheadline); setMessage("Default homepage loaded. Review, save a draft, or preview before publishing."); } }}>Load default homepage</button></section>
    <section className="glass-panel p-6 space-y-4"><h2 className="text-xl font-bold">Docs Assistant offer</h2><p className="text-slate-muted">Put the Docs Assistant Sprint offer in the hero and show the Citewise live demo right under it. Only the hero text, its two buttons, and the demo section change. Review the form, then save and publish.</p><button className="btn-secondary" disabled={busy} onClick={() => { setContent((current) => applyOfferCopy(current)); setMessage("Offer copy applied to the form. Review it, then Save and publish."); }}>Apply offer copy</button></section>
    <label className="block">SEO title<input className={inputClass} value={metaTitle} onChange={(event) => setMetaTitle(event.target.value)} /></label>
    <label className="block">SEO description<textarea className={inputClass} value={metaDescription} onChange={(event) => setMetaDescription(event.target.value)} /></label>
    <section className="glass-panel p-6 space-y-4">
      <h2 className="text-xl font-bold">Section order and visibility</h2>
      {content.sections.map((key, index) => <div className="flex flex-wrap items-center gap-3" key={key}>
        <span className="flex-1 capitalize">{key}</span>
        <button disabled={index === 0} className="btn-secondary" aria-label={`Move ${key} up`} onClick={() => move(index, -1)}>↑</button>
        <button disabled={index === content.sections.length - 1} className="btn-secondary" aria-label={`Move ${key} down`} onClick={() => move(index, 1)}>↓</button>
        <button disabled={key === "hero"} className="btn-secondary" onClick={() => toggle(key)}>Hide {key}</button>
      </div>)}
      {homeDefaults.sections.filter((key) => !content.sections.includes(key)).map((key) => <button key={key} className="btn-secondary mr-3" onClick={() => toggle(key)}>Show {key}</button>)}
    </section>
    {Object.entries(content).filter(([key]) => key !== "sections").map(([key, value]) => <fieldset key={key} id={key === "engagements" ? "homepage-engagements" : undefined} className="glass-panel scroll-mt-28 p-6 space-y-4">
      <legend className="capitalize text-xl font-bold">{key === "engagements" ? "Homepage engagements" : key}</legend>
      {key === "engagements" && <p className="text-sm text-slate-muted">Edit the heading and introduction here. To change which offers appear, their descriptions, or prices, open <a href="/admin/packages" target="_blank" rel="noreferrer" className="text-cyan-ai underline">Engagements &amp; Pricing</a>.</p>}
      {Object.entries(value).filter(([, text]) => typeof text === "string").map(([field, text]) => <label className="block text-sm" key={field}>{homepageFieldLabels[`${key}.${field}`] ?? field.replace(/([A-Z])/g, " $1")}<textarea rows={2} value={text as string} onChange={(event) => setContent({ ...content, [key]: { ...value, [field]: event.target.value } })} className={inputClass} /></label>)}
    </fieldset>)}
    <section className="glass-panel p-6 space-y-4"><h2 className="text-xl font-bold">Featured service pillars</h2><p className="text-slate-muted">Enter service slugs in display order, one per line. Only published services appear. Clear the list to show none. Manage the service text and publication under Service Pages.</p><label className="block">Service slugs<textarea rows={5} className={inputClass} value={(content.pillars.serviceSlugs ?? ["technical-product-management", "software-engineering", "ai-solutions", "software-architecture"]).join("\n")} onChange={(event) => setContent({ ...content, pillars: { ...content.pillars, serviceSlugs: event.target.value.split("\n").map((slug) => slug.trim()).filter(Boolean) } })} /></label></section>
    <section className="glass-panel p-6 space-y-5"><h2 className="text-xl font-bold">Customer paths</h2><p className="text-slate-muted">Add, remove, or reorder the paths visitors can take. Edit the destination pages in Website Pages.</p>{content.audiences.items.map((item, index) => <fieldset key={index} className="rounded border border-glass p-4 space-y-3"><legend>Path {index + 1}</legend>{(["title", "description", "cta", "href"] as const).map((field) => <label key={field} className="block">{field === "href" ? "Destination URL" : field === "cta" ? "Button text" : field}<textarea className={inputClass} value={item[field]} onChange={(event) => setContent({ ...content, audiences: { ...content.audiences, items: content.audiences.items.map((row, i) => i === index ? { ...row, [field]: event.target.value } : row) } })} /></label>)}<div className="flex flex-wrap gap-3"><button className="btn-secondary" disabled={index === 0} onClick={() => { const items = [...content.audiences.items]; [items[index - 1], items[index]] = [items[index], items[index - 1]]; setContent({ ...content, audiences: { ...content.audiences, items } }); }}>Move path up</button><button className="btn-secondary" onClick={() => setContent({ ...content, audiences: { ...content.audiences, items: content.audiences.items.filter((_, i) => i !== index) } })}>Remove path</button></div></fieldset>)}<button className="btn-secondary" disabled={content.audiences.items.length >= 6} onClick={() => setContent({ ...content, audiences: { ...content.audiences, items: [...content.audiences.items, { title: "New customer path", description: "Describe who this path helps.", cta: "Explore services", href: "/services" }] } })}>Add customer path</button></section>
    <section className="glass-panel p-6"><h2 className="text-xl font-bold">Business problems</h2><label className="block mt-4">One problem per line<textarea rows={6} className={inputClass} value={content.problems.items.join("\n")} onChange={(event) => setContent({ ...content, problems: { ...content.problems, items: event.target.value.split("\n") } })} /></label></section>
    <section className="glass-panel p-6 space-y-5">
      <h2 className="text-xl font-bold">Frequently asked questions</h2>
      {content.faq.items.map((item, index) => <div key={index} className="border border-glass rounded p-4 space-y-3">
        <label className="block">Question<input className={inputClass} value={item.q} onChange={(event) => setContent({ ...content, faq: { ...content.faq, items: content.faq.items.map((row, i) => i === index ? { ...row, q: event.target.value } : row) } })} /></label>
        <label className="block">Answer<textarea className={inputClass} value={item.a} onChange={(event) => setContent({ ...content, faq: { ...content.faq, items: content.faq.items.map((row, i) => i === index ? { ...row, a: event.target.value } : row) } })} /></label>
        <button className="btn-secondary" onClick={() => setContent({ ...content, faq: { ...content.faq, items: content.faq.items.filter((_, i) => i !== index) } })}>Remove question</button>
      </div>)}
      <button className="btn-secondary" onClick={() => setContent({ ...content, faq: { ...content.faq, items: [...content.faq.items, { q: "", a: "" }] } })}>Add question</button>
    </section>
    <p role="status">{message}</p>
    {reloadAvailable && <button className="btn-secondary" disabled={busy} onClick={reloadEditor}>Reload editor and keep edits</button>}
    <div className="flex gap-4"><button disabled={busy} onClick={() => save(false)} className="btn-secondary">Save draft</button><button disabled={busy} onClick={() => save(false, true)} className="btn-secondary">Save & Preview</button><button disabled={busy} onClick={() => save(true)} className="btn-primary">Save and publish</button></div>
    <details className="group glass-panel overflow-hidden">
      <summary className="flex cursor-pointer list-none flex-wrap items-center gap-3 p-5 sm:p-6 [&::-webkit-details-marker]:hidden">
        <History aria-hidden="true" className="h-5 w-5 shrink-0 text-electric" />
        <h2 className="flex-1 text-lg font-semibold">Revision history</h2>
        <span className="rounded-full border border-glass px-2.5 py-1 text-xs text-slate-muted">{versions.length} recent</span>
        <ChevronDown aria-hidden="true" className="h-4 w-4 text-slate-muted transition-transform group-open:rotate-180" />
      </summary>
      <div className="border-t border-glass">
        <p className="px-5 py-4 text-sm text-slate-muted sm:px-6">Showing up to 10 recent revisions. Restoring replaces your editor content with a saved revision as a new draft. Publish it when ready to update the website.</p>
        {versions.length ? <div role="region" aria-label="Recent homepage revisions" tabIndex={0} className="max-h-80 overflow-y-auto overscroll-contain px-5 pb-2 sm:px-6">
          <ul className="divide-y divide-glass">{versions.map((version, index) => <li key={version.id} className="flex flex-wrap items-center justify-between gap-3 py-4">
            <div><p className="text-sm font-medium">Version {version.version}{index === 0 && <span className="ml-2 text-xs font-normal text-electric">Latest saved</span>}</p><time dateTime={version.createdAt} className="mt-1 block text-xs text-slate-muted">{new Date(version.createdAt).toLocaleString("en-US", { timeZone: "UTC", month: "short", day: "numeric", year: "numeric", hour: "numeric", minute: "2-digit" })} UTC</time></div>
            <button type="button" className="btn-secondary text-sm" disabled={busy || !id} aria-label={`Restore version ${version.version} as a draft`} onClick={async () => {
              if (!id || !confirm(`Restore version ${version.version} as a new draft? This replaces any unsaved edits. Your published homepage stays unchanged until you publish.`)) return;
              setBusy(true);
              try { const result = await requestHomepage({ operation: "restore", versionId: version.id }); setMessage(result.message); if (result.success) window.location.reload(); }
              catch { setMessage("The version could not be restored."); }
              finally { setBusy(false); }
            }}>Restore as draft</button>
          </li>)}</ul>
        </div> : <p className="px-5 pb-5 text-sm text-slate-muted sm:px-6">Revisions will appear after you save your first draft.</p>}
      </div>
    </details>
  </div>;
}
