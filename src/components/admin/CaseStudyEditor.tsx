"use client";

import CaseStudyMediaEditor from "./CaseStudyMediaEditor";
import { useEffect, useRef, useState } from "react";
import { ChevronDown } from "lucide-react";
import { saveCaseStudy, deleteCaseStudy } from "@/app/actions/cms";
import type { CaseStudy } from "@/types";
import { caseStudyLimits as limits, emptyCaseDetails } from "@/lib/case-details";

// Long fields grow with their content (field-sizing) and keep line breaks, which the public page preserves.
const longField = "mt-2 block w-full resize-y rounded-lg border border-glass bg-white/5 px-3 py-2 leading-relaxed text-white outline-none focus:border-electric [field-sizing:content] min-h-24 max-h-[70vh]";
const longFields: [keyof CaseStudy, string, string, number][] = [
  ["businessProblem", "Business Problem", "Who had the problem, what was going wrong, and why it mattered. One or two short paragraphs.", limits.businessProblem],
  ["role", "Role and Responsibilities", "What you personally owned or did, e.g. product strategy, architecture, engineering, delivery.", limits.role],
  ["requirements", "Requirements", "What the product had to do or achieve. One point per line. Shown publicly as Product Objectives.", limits.requirements],
  ["architecture", "Architecture", "The main parts of the system and how they fit together: frontend, backend, data, AI, hosting. One point per line.", limits.architecture],
  ["implementation", "Implementation Approach", "How you built it: the key mechanisms, workflows, and decisions that make it work.", limits.implementation],
  ["challenges", "Challenges & Trade-offs", "The hardest problems and how you solved them. Start each with a short name, e.g. \"Trustworthy citations: ...\". Separate them with a blank line.", limits.challenges],
  ["outcomes", "Outcomes & Results", "What happened: launch status, users, metrics, or feedback. Only include results you can back up.", limits.outcomes],
];
const featureMax = limits.feature;
function Hint({ children }: { children: string }) {
  return <span className="mt-1 block text-xs font-normal leading-relaxed text-slate-muted/80">{children}</span>;
}
// Accept pasted bullet lists: drop blank lines and leading "-", "*" or "•" markers.
const cleanFeatures = (features: string[] = []) => features.map((feature) => feature.replace(/^\s*(?:[-*•]|\d+[.)])\s+/, "").trim()).filter(Boolean);
function Counter({ value, max }: { value?: string; max: number }) {
  const length = (value ?? "").trim().length;
  return <span className={`mt-1 block text-right text-xs ${length > max ? "text-red-300" : "text-slate-muted"}`}>{length.toLocaleString()} / {max.toLocaleString()}</span>;
}

export default function CaseStudyEditor({ studies, services = [] }: { studies: CaseStudy[]; services?: { slug: string; title: string }[] }) {
  const [rows, setRows] = useState<Partial<CaseStudy>[]>(studies);
  // Stable keys let new (unsaved) rows keep their open state while the list changes.
  const [keys, setKeys] = useState(() => studies.map((study) => study.id));
  const [open, setOpen] = useState<Set<string>>(() => new Set());
  const nextKey = useRef(0);
  const [message, setMessage] = useState("");
  const [messageKey, setMessageKey] = useState<string | null>(null);
  const toggle = (key: string) => setOpen((current) => {
    const next = new Set(current);
    if (next.has(key)) next.delete(key); else next.add(key);
    return next;
  });
  const statusLabel: Record<string, string> = { DRAFT: "Draft", IN_REVIEW: "In review", PUBLISHED: "Published", ARCHIVED: "Archived" };
  const [saving, setSaving] = useState(false);

  // Rows edited since their last successful save.
  const [dirty, setDirty] = useState<Set<string>>(() => new Set());
  const markDirty = (index: number, value: boolean) => setDirty((current) => {
    const next = new Set(current);
    if (value) next.add(keys[index]); else next.delete(keys[index]);
    return next;
  });
  useEffect(() => {
    if (!dirty.size) return;
    const warn = (event: BeforeUnloadEvent) => { event.preventDefault(); };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);
  const update = (index: number, key: keyof CaseStudy, value: CaseStudy[keyof CaseStudy]) => {
    setRows((current) => current.map((study, studyIndex) => studyIndex === index ? { ...study, [key]: value } : study));
    markDirty(index, true);
  };

  const add = () => {
    const key = `new-${nextKey.current++}`;
    setKeys((current) => [key, ...current]);
    setOpen((current) => new Set(current).add(key));
    requestAnimationFrame(() => document.getElementById(`case-study-${key}`)?.scrollIntoView({ behavior: "smooth", block: "start" }));
    setRows((current) => [{
      slug: `case-study-${current.length + 1}`,
      title: "New case study",
      category: "Custom Software Engineering",
      summary: "Short summary of the project.",
      businessProblem: "What was the core challenge?",
      role: "Architect / Lead",
      requirements: "What were the main requirements?",
      architecture: "How was the system designed?",
      stack: [],
      implementation: "How was it implemented?",
      challenges: "What were the trade-offs?",
      outcomes: "What were the results?",
      images: [],
      relatedServices: [],
      isPublished: false,
      status: "DRAFT"
    }, ...current]);
  };

  const remove = async (index: number) => {
    const study = rows[index];
    const drop = () => {
      setRows((current) => current.filter((_, studyIndex) => studyIndex !== index));
      setKeys((current) => current.filter((_, keyIndex) => keyIndex !== index));
    };
    setMessageKey(null);
    if (!study.id) { drop(); return; }
    if (!confirm("Are you sure you want to delete this case study?")) return;
    const result = await deleteCaseStudy(study.id);
    if (result.success) {
      drop();
      setMessage(result.message);
    } else {
      setMessage(result.message);
    }
  };

  const save = async (index: number) => {
    setSaving(true);
    setMessageKey(keys[index]);
    try {
      const row = rows[index];
      const result = await saveCaseStudy(row.details ? { ...row, details: { ...row.details, features: cleanFeatures(row.details.features) } } : row);
      setMessage(result.message);
      if (result.success) {
        markDirty(index, false);
        if (result.id) setRows((current) => current.map((study, studyIndex) => studyIndex === index ? { ...study, id: result.id } : study));
      }
    } catch { setMessage("The case study could not be saved. Your edits are still here. If the admin was just updated, copy your edits, reload the page, and paste them back."); }
    finally { setSaving(false); }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-semibold">Case study library</h2>
          <p className="mt-1 text-sm text-slate-muted">Manage your professional proof points and evidence-based narratives.</p>
        </div>
        <button type="button" onClick={add} className="btn-secondary">Add case study</button>
      </div>

      {!messageKey && <p role="status" aria-live="polite" className="text-sm text-cyan-ai empty:hidden">{message}</p>}

      {rows.map((study, index) => {
        const key = keys[index];
        const isOpen = open.has(key);
        return (
        <article key={key} id={`case-study-${key}`} className="glass-panel scroll-mt-28 border border-glass">
          <button type="button" aria-expanded={isOpen} aria-controls={`case-study-form-${key}`} onClick={() => toggle(key)} className="flex w-full flex-wrap items-center gap-3 p-5 text-left sm:p-6">
            <span className="min-w-0 flex-1">
              <span className="block truncate text-lg font-semibold">{study.title || "Untitled case study"}</span>
              <span className="mt-1 block truncate text-sm text-slate-muted">/{study.slug || ""}{study.category ? ` · ${study.category}` : ""}</span>
            </span>
            {!study.id ? <span className="rounded-full border border-electric/40 px-2.5 py-1 text-xs text-electric">Not saved yet</span> : dirty.has(key) && <span className="rounded-full border border-amber-400/50 px-2.5 py-1 text-xs text-amber-300">Unsaved changes</span>}
            <span className="rounded-full border border-glass px-2.5 py-1 text-xs text-slate-muted">{statusLabel[study.status || "DRAFT"]}{study.isPublished ? " · Live" : " · Hidden"}</span>
            <ChevronDown aria-hidden="true" className={`h-5 w-5 shrink-0 text-slate-muted transition-transform ${isOpen ? "rotate-180" : ""}`} />
          </button>
          <div id={`case-study-form-${key}`} hidden={!isOpen} className="space-y-4 border-t border-glass p-5 sm:p-6">
          <div className="grid gap-4 md:grid-cols-3">
            <label className="flex flex-col text-sm text-slate-muted">Title
              <Hint>The project or product name.</Hint><span className="h-2 shrink-0" aria-hidden="true" />
              <input value={study.title || ""} onChange={(e) => update(index, "title", e.target.value)} className="mt-auto w-full rounded-lg border border-glass bg-white/5 px-3 py-2 text-white outline-none focus:border-electric" />
            </label>
            <label className="flex flex-col text-sm text-slate-muted">Slug
              <Hint>Web address: lowercase words joined by hyphens, e.g. forma.</Hint><span className="h-2 shrink-0" aria-hidden="true" />
              <input value={study.slug || ""} onChange={(e) => update(index, "slug", e.target.value)} className="mt-auto w-full rounded-lg border border-glass bg-white/5 px-3 py-2 text-white outline-none focus:border-electric" />
            </label>
            <label className="flex flex-col text-sm text-slate-muted">Category
              <Hint>A short label, e.g. AI Agent Development.</Hint><span className="h-2 shrink-0" aria-hidden="true" />
              <input value={study.category || ""} onChange={(e) => update(index, "category", e.target.value)} className="mt-auto w-full rounded-lg border border-glass bg-white/5 px-3 py-2 text-white outline-none focus:border-electric" />
            </label>
          </div>

          <label className="block text-sm text-slate-muted">Summary
            <Hint>One or two sentences on what the project is and who it is for. Shown on case study cards and the homepage.</Hint>
            <textarea value={study.summary || ""} onChange={(e) => update(index, "summary", e.target.value)} rows={3} className={longField} />
            <Counter value={study.summary} max={limits.summary} />
          </label>

          {longFields.map(([field, label, hint, max]) => <label key={field} className="block text-sm text-slate-muted">{label}
            <Hint>{hint}</Hint>
            <textarea value={(study[field] as string | undefined) || ""} onChange={(e) => update(index, field, e.target.value)} rows={4} className={longField} />
            <Counter value={study[field] as string | undefined} max={max} />
          </label>)}

          <label className="block text-sm text-slate-muted">Technical Stack
            <Hint>Main technologies, separated by commas, e.g. Next.js, Postgres, OpenAI API.</Hint>
            <input value={(study.stack || []).join(", ") || ""} onChange={(e) => update(index, "stack", e.target.value.split(",").map(s => s.trim()).filter(Boolean))} className="mt-2 w-full rounded-lg border border-glass bg-white/5 px-3 py-2 text-white outline-none focus:border-electric" />
          </label>

          <fieldset className="space-y-3">
            <legend className="text-sm text-slate-muted">Related services</legend>
            <Hint>Services this project demonstrates. They appear as links on the case study page, in the order you tick them. Up to 10.</Hint>
            {(() => {
              const chosen = study.relatedServices ?? [];
              const options = [...services, ...chosen.filter((slug) => !services.some((service) => service.slug === slug)).map((slug) => ({ slug, title: `${slug} (not published, hidden publicly)` }))];
              if (!options.length) return <p className="text-sm text-slate-muted">No published services yet. Publish services under Service Pages to link them here.</p>;
              return <div className="grid gap-2 sm:grid-cols-2">{options.map((service) => {
                const selected = chosen.includes(service.slug);
                return <label key={service.slug} className={`flex cursor-pointer items-center gap-3 rounded-lg border px-3 py-2 text-sm ${selected ? "border-electric/60 bg-electric/10 text-white" : "border-glass text-slate-muted"}`}>
                  <input type="checkbox" className="accent-electric" checked={selected} disabled={!selected && chosen.length >= 10} onChange={(e) => update(index, "relatedServices", e.target.checked ? [...chosen, service.slug] : chosen.filter((slug) => slug !== service.slug))} />
                  {service.title}
                </label>;
              })}</div>;
            })()}
          </fieldset>

          <CaseStudyMediaEditor images={study.images ?? []} details={{ ...emptyCaseDetails, ...study.details }} disabled={saving} onChange={(images, details) => { setRows((current) => current.map((row, rowIndex) => rowIndex === index ? { ...row, images, details } : row)); markDirty(index, true); }} />
          <label className="block text-sm text-slate-muted">Technical trade-offs
            <Hint>Decisions where you chose one option over another, and why. Optional.</Hint>
            <textarea rows={4} className={longField} value={study.details?.tradeoffs ?? ""} onChange={(e) => update(index, "details", { ...emptyCaseDetails, ...study.details, tradeoffs: e.target.value })} />
            <Counter value={study.details?.tradeoffs} max={limits.tradeoffs} />
          </label>
          <label className="block text-sm text-slate-muted">Product features
            <Hint>{`What the product can do, one short feature per line (up to ${featureMax} characters each). Shown as a bulleted list.`}</Hint>
            <textarea rows={5} className={longField} value={(study.details?.features ?? []).join("\n")} onChange={(e) => update(index, "details", { ...emptyCaseDetails, ...study.details, features: e.target.value.split("\n") })} />
            {(() => {
              const long = cleanFeatures(study.details?.features).map((feature, line) => ({ line: line + 1, length: feature.length })).filter((item) => item.length > featureMax);
              const count = cleanFeatures(study.details?.features).length;
              return <span className={`mt-1 block text-right text-xs ${long.length || count > limits.features ? "text-red-300" : "text-slate-muted"}`}>
                {long.length ? `Shorten feature ${long.map((item) => `${item.line} (${item.length} characters)`).join(", ")} to ${featureMax} characters or fewer. Longer explanations belong in Challenges or Implementation.` : `${count} / ${limits.features} features`}
              </span>;
            })()}
          </label>
          <label className="block text-sm text-slate-muted">Lessons learned
            <Hint>What you learned or would do differently. Shown with Outcomes. Optional.</Hint>
            <textarea rows={4} className={longField} value={study.details?.lessons ?? ""} onChange={(e) => update(index, "details", { ...emptyCaseDetails, ...study.details, lessons: e.target.value })} />
            <Counter value={study.details?.lessons} max={limits.lessons} />
          </label>
          {messageKey === key && message && <p role="status" aria-live="polite" className="border-t border-glass pt-4 text-sm text-cyan-ai">{message}</p>}
          <div className={`flex flex-wrap items-center justify-between gap-4 ${messageKey === key && message ? "" : "border-t border-glass pt-4"}`}>
            <div className="flex flex-wrap items-center gap-4">
              <label className="flex items-center gap-2 text-sm text-slate-muted cursor-pointer">
                <input type="checkbox" checked={study.isPublished || false} onChange={(e) => update(index, "isPublished", e.target.checked)} className="accent-electric" />
                Published
              </label>
              <select value={study.status || "DRAFT"} onChange={(e) => update(index, "status", e.target.value)} className="rounded-lg border border-glass bg-white/5 px-3 py-1 text-xs text-white outline-none focus:border-electric">
                <option value="DRAFT">Draft</option>
                <option value="IN_REVIEW">In Review</option>
                <option value="PUBLISHED">Published</option>
                <option value="ARCHIVED">Archived</option>
              </select>
            </div>
            <div className="flex flex-wrap items-center justify-end gap-3">
              <button type="button" onClick={() => remove(index)} className="rounded-lg border border-red-400/30 px-3 py-2 text-sm text-red-300 hover:bg-red-400/10 transition-colors">Remove</button>
              <button type="button" onClick={() => save(index)} disabled={saving} className="btn-primary px-4 py-2 text-sm disabled:opacity-50">
                {saving ? "Saving..." : "Save"}
              </button>
            </div>
          </div>
          </div>
        </article>
        );
      })}
    </div>
  );
}
