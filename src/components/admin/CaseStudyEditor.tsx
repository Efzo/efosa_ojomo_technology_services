"use client";

import CaseStudyMediaEditor from "./CaseStudyMediaEditor";
import { useRef, useState } from "react";
import { ChevronDown } from "lucide-react";
import { saveCaseStudy, deleteCaseStudy } from "@/app/actions/cms";
import type { CaseStudy } from "@/types";
import { emptyCaseDetails } from "@/lib/case-details";

export default function CaseStudyEditor({ studies }: { studies: CaseStudy[] }) {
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

  const update = (index: number, key: keyof CaseStudy, value: CaseStudy[keyof CaseStudy]) =>
    setRows((current) => current.map((study, studyIndex) => studyIndex === index ? { ...study, [key]: value } : study));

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
      const result = await saveCaseStudy(rows[index]);
      setMessage(result.message);
      if (result.success && result.id) update(index, "id", result.id);
    } catch { setMessage("The case study could not be saved. Your edits are still here; please try again."); }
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
            {!study.id && <span className="rounded-full border border-electric/40 px-2.5 py-1 text-xs text-electric">Not saved yet</span>}
            <span className="rounded-full border border-glass px-2.5 py-1 text-xs text-slate-muted">{statusLabel[study.status || "DRAFT"]}{study.isPublished ? " · Live" : " · Hidden"}</span>
            <ChevronDown aria-hidden="true" className={`h-5 w-5 shrink-0 text-slate-muted transition-transform ${isOpen ? "rotate-180" : ""}`} />
          </button>
          <div id={`case-study-form-${key}`} hidden={!isOpen} className="space-y-4 border-t border-glass p-5 sm:p-6">
          <div className="grid gap-4 md:grid-cols-3">
            <label className="text-sm text-slate-muted">Title
              <input value={study.title || ""} onChange={(e) => update(index, "title", e.target.value)} className="mt-2 w-full rounded-lg border border-glass bg-white/5 px-3 py-2 text-white outline-none focus:border-electric" />
            </label>
            <label className="text-sm text-slate-muted">Slug
              <input value={study.slug || ""} onChange={(e) => update(index, "slug", e.target.value)} className="mt-2 w-full rounded-lg border border-glass bg-white/5 px-3 py-2 text-white outline-none focus:border-electric" />
            </label>
            <label className="text-sm text-slate-muted">Category
              <input value={study.category || ""} onChange={(e) => update(index, "category", e.target.value)} className="mt-2 w-full rounded-lg border border-glass bg-white/5 px-3 py-2 text-white outline-none focus:border-electric" />
            </label>
          </div>

          <label className="block text-sm text-slate-muted">Summary
            <textarea value={study.summary || ""} onChange={(e) => update(index, "summary", e.target.value)} rows={2} className="mt-2 w-full rounded-lg border border-glass bg-white/5 px-3 py-2 text-white outline-none focus:border-electric" />
          </label>

          <div className="grid gap-4 md:grid-cols-2">
            <label className="text-sm text-slate-muted">Business Problem
              <textarea value={study.businessProblem || ""} onChange={(e) => update(index, "businessProblem", e.target.value)} rows={4} className="mt-2 w-full rounded-lg border border-glass bg-white/5 px-3 py-2 text-white outline-none focus:border-electric" />
            </label>
            <label className="text-sm text-slate-muted">Implementation Approach
              <textarea value={study.implementation || ""} onChange={(e) => update(index, "implementation", e.target.value)} rows={4} className="mt-2 w-full rounded-lg border border-glass bg-white/5 px-3 py-2 text-white outline-none focus:border-electric" />
            </label>
          </div>

          <label className="block text-sm text-slate-muted">Outcomes & Results
            <textarea value={study.outcomes || ""} onChange={(e) => update(index, "outcomes", e.target.value)} rows={3} className="mt-2 w-full rounded-lg border border-glass bg-white/5 px-3 py-2 text-white outline-none focus:border-electric" />
          </label>

          <div className="grid gap-4 md:grid-cols-2">
            <label className="text-sm text-slate-muted">Technical Stack (comma separated)
              <input value={(study.stack || []).join(", ") || ""} onChange={(e) => update(index, "stack", e.target.value.split(",").map(s => s.trim()).filter(Boolean))} className="mt-2 w-full rounded-lg border border-glass bg-white/5 px-3 py-2 text-white outline-none focus:border-electric" />
            </label>
            <label className="text-sm text-slate-muted">Challenges & Trade-offs
              <textarea value={study.challenges || ""} onChange={(e) => update(index, "challenges", e.target.value)} rows={3} className="mt-2 w-full rounded-lg border border-glass bg-white/5 px-3 py-2 text-white outline-none focus:border-electric" />
            </label>
          </div>

          <div className="grid gap-4 md:grid-cols-3">
            <label className="text-sm text-slate-muted">Role
              <input value={study.role || ""} onChange={(e) => update(index, "role", e.target.value)} className="mt-2 w-full rounded-lg border border-glass bg-white/5 px-3 py-2 text-white outline-none focus:border-electric" />
            </label>
            <label className="text-sm text-slate-muted">Requirements
              <input value={study.requirements || ""} onChange={(e) => update(index, "requirements", e.target.value)} className="mt-2 w-full rounded-lg border border-glass bg-white/5 px-3 py-2 text-white outline-none focus:border-electric" />
            </label>
            <label className="text-sm text-slate-muted">Architecture
              <input value={study.architecture || ""} onChange={(e) => update(index, "architecture", e.target.value)} className="mt-2 w-full rounded-lg border border-glass bg-white/5 px-3 py-2 text-white outline-none focus:border-electric" />
            </label>
          </div>

          <CaseStudyMediaEditor images={study.images ?? []} details={{ ...emptyCaseDetails, ...study.details }} disabled={saving} onChange={(images, details) => setRows((current) => current.map((row, rowIndex) => rowIndex === index ? { ...row, images, details } : row))} />
          <label className="block text-sm">Technical trade-offs<textarea className="block w-full mt-2 p-3 bg-midnight border border-glass rounded" value={study.details?.tradeoffs ?? ""} onChange={(e) => update(index, "details", { ...emptyCaseDetails, ...study.details, tradeoffs: e.target.value })} /></label>
          <label className="block text-sm">Product features, one per line<textarea className="block w-full mt-2 p-3 bg-midnight border border-glass rounded" value={(study.details?.features ?? []).join("\n")} onChange={(e) => update(index, "details", { ...emptyCaseDetails, ...study.details, features: e.target.value.split("\n").filter(Boolean) })} /></label>
          <label className="block text-sm">Lessons learned<textarea className="block w-full mt-2 p-3 bg-midnight border border-glass rounded" value={study.details?.lessons ?? ""} onChange={(e) => update(index, "details", { ...emptyCaseDetails, ...study.details, lessons: e.target.value })} /></label>
          <div className="flex items-center justify-between gap-4 border-t border-glass pt-4">
            <div className="flex items-center gap-4">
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
              {messageKey === key && <p role="status" aria-live="polite" className="text-sm text-cyan-ai">{message}</p>}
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
