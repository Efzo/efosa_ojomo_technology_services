"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowDown, ArrowUp, ChevronDown } from "lucide-react";
import { updatePortfolioProjects } from "@/app/actions/portfolio";
import CaseImageUpload from "@/components/admin/CaseImageUpload";
import { isPortfolioHttpsUrl, parsePortfolioTags, portfolioLimits, type PortfolioProject } from "@/lib/portfolio";

type Row = PortfolioProject & { tagsText: string };
type CaseStudyOption = { slug: string; title: string };

const inputClass = "mt-2 w-full rounded-lg border border-glass bg-white/5 px-3 py-2 text-white outline-none placeholder:text-slate-muted/60 focus:border-electric";

// Managed uploads are only public once a saved, visible project uses them, so preview them through the admin route.
function previewUrl(url: string) { return url.trim().replace(/^\/api\/media\//, "/api/admin/media/"); }

function toRow(project: PortfolioProject): Row { return { ...project, tagsText: project.tags.join(", ") }; }
function toProject({ tagsText, ...project }: Row, index: number): PortfolioProject {
  return { ...project, title: project.title.trim(), category: project.category.trim(), summary: project.summary.trim(), demoUrl: project.demoUrl.trim(), repoUrl: project.repoUrl.trim(), imageUrl: project.imageUrl.trim(), imageAlt: project.imageAlt.trim(), tags: parsePortfolioTags(tagsText), order: index + 1 };
}

// The problems that would stop this project from saving.
function problems(row: Row) {
  const issues: string[] = [];
  const title = row.title.trim().length;
  const summary = row.summary.trim().length;
  const tags = parsePortfolioTags(row.tagsText);
  if (title < portfolioLimits.titleMin || title > portfolioLimits.title) issues.push(`Title needs ${portfolioLimits.titleMin} to ${portfolioLimits.title} characters`);
  if (row.category.trim().length > portfolioLimits.category) issues.push(`Category must be ${portfolioLimits.category} characters or fewer`);
  if (summary < portfolioLimits.summaryMin || summary > portfolioLimits.summary) issues.push(`Short description needs ${portfolioLimits.summaryMin} to ${portfolioLimits.summary} characters`);
  if (!row.demoUrl.trim() && !row.caseStudySlug) issues.push("Add a live demo URL or link a case study");
  if (row.demoUrl.trim() && !isPortfolioHttpsUrl(row.demoUrl)) issues.push("Live demo URL must be a complete https:// address");
  if (row.repoUrl.trim() && !isPortfolioHttpsUrl(row.repoUrl)) issues.push("Source code URL must be a complete https:// address or left blank");
  if (tags.length > portfolioLimits.tags) issues.push(`Use ${portfolioLimits.tags} tags or fewer`);
  if (tags.some((tag) => tag.length > portfolioLimits.tag)) issues.push(`Each tag must be ${portfolioLimits.tag} characters or fewer`);
  if (row.imageUrl.trim() && row.imageAlt.trim().length < 2) issues.push("Add an image description (alt text)");
  return issues;
}

export default function PortfolioEditor({ projects, caseStudies }: { projects: PortfolioProject[]; caseStudies: CaseStudyOption[] }) {
  const [rows, setRows] = useState<Row[]>(() => projects.map(toRow));
  const [open, setOpen] = useState<Set<string>>(() => new Set());
  const [dirty, setDirty] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [message, setMessage] = useState("");
  const [saving, setSaving] = useState(false);
  const nextId = useRef(0);
  const linkedStudies = new Set(rows.filter((row) => row.isPublished).map((row) => row.caseStudySlug).filter(Boolean));
  const autoIncluded = caseStudies.filter((study) => !linkedStudies.has(study.slug));

  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => { event.preventDefault(); };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  const changed = () => { setDirty(true); setMessage(""); };
  const toggle = (id: string) => setOpen((current) => { const next = new Set(current); if (next.has(id)) next.delete(id); else next.add(id); return next; });
  const update = <K extends keyof Row>(index: number, key: K, value: Row[K]) => {
    setRows((current) => current.map((row, rowIndex) => rowIndex === index ? { ...row, [key]: value } : row));
    changed();
  };
  const move = (index: number, step: -1 | 1) => {
    setRows((current) => {
      const target = index + step;
      if (target < 0 || target >= current.length) return current;
      const next = current.slice();
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });
    changed();
  };
  const add = () => {
    const id = `project-${Date.now()}-${nextId.current++}`;
    setRows((current) => [{ id, title: "", category: "", summary: "", demoUrl: "", repoUrl: "", caseStudySlug: "", tags: [], tagsText: "", imageUrl: "", imageAlt: "", order: 0, isPublished: false }, ...current]);
    setOpen((current) => new Set(current).add(id));
    changed();
    requestAnimationFrame(() => document.getElementById(`portfolio-${id}`)?.scrollIntoView({ behavior: "smooth", block: "start" }));
  };
  const remove = (index: number) => {
    const title = rows[index]?.title.trim() || "this project";
    if (!confirm(`Remove ${title} from the portfolio? It's gone from the public page once you save.`)) return;
    setRows((current) => current.filter((_, rowIndex) => rowIndex !== index));
    setDirty(true);
    setMessage("Removed. Click Save portfolio to apply.");
  };
  const save = async () => {
    const invalid = rows.map((row, index) => ({ row, index, issues: problems(row) })).filter(({ issues }) => issues.length);
    if (invalid.length) {
      setOpen((current) => new Set([...current, ...invalid.map(({ row }) => row.id)]));
      setMessage(invalid.map(({ row, index, issues }) => `${row.title.trim() || `Project ${index + 1}`}: ${issues.join(", ")}.`).join(" "));
      return;
    }
    setSaving(true);
    try {
      const saved = rows.map(toProject);
      const result = await updatePortfolioProjects(saved);
      setMessage(result.message);
      if (result.success) { setRows(saved.map(toRow)); setDirty(false); setOpen(new Set()); }
    } catch {
      setMessage("The portfolio could not be saved. Your edits are still here. If your session expired, copy your edits, sign in again, and paste them back.");
    } finally {
      setSaving(false);
    }
  };

  return <div className="space-y-6">
    <div className="flex flex-wrap items-center justify-between gap-4">
      <div>
        <h2 className="text-lg font-semibold">Projects</h2>
        <p className="mt-1 text-sm text-slate-muted">Visible projects appear on the public <a href="/portfolio" target="_blank" rel="noopener noreferrer" className="text-cyan-ai">Portfolio page ↗</a> in the order shown here. Use the arrows to reorder. Each project needs a live demo, a linked case study, or both.</p>
      </div>
      <button type="button" onClick={add} className="btn-secondary">Add project</button>
    </div>
    {rows.length === 0 && <div className="glass-panel p-8 text-center text-sm text-slate-muted">No projects yet. Add a project with a live demo or a case study to begin.</div>}
    {rows.map((row, index) => {
      const isOpen = open.has(row.id);
      const linkedStudyMissing = Boolean(row.caseStudySlug) && !caseStudies.some((study) => study.slug === row.caseStudySlug);
      return <article key={row.id} id={`portfolio-${row.id}`} className="glass-panel scroll-mt-28">
        <div className="flex flex-wrap items-center gap-3 p-5 sm:p-6">
          <div className="flex flex-col gap-1">
            <button type="button" aria-label={`Move ${row.title || "project"} up`} disabled={index === 0} onClick={() => move(index, -1)} className="rounded border border-glass p-1 text-slate-muted hover:text-white disabled:opacity-30"><ArrowUp aria-hidden="true" className="h-4 w-4" /></button>
            <button type="button" aria-label={`Move ${row.title || "project"} down`} disabled={index === rows.length - 1} onClick={() => move(index, 1)} className="rounded border border-glass p-1 text-slate-muted hover:text-white disabled:opacity-30"><ArrowDown aria-hidden="true" className="h-4 w-4" /></button>
          </div>
          <button type="button" aria-expanded={isOpen} aria-controls={`portfolio-form-${row.id}`} onClick={() => toggle(row.id)} className="flex min-w-0 flex-1 flex-wrap items-center gap-3 text-left">
            <span className="min-w-0 flex-1">
              <span className="block truncate font-semibold">{row.title.trim() || "New project"}{row.category.trim() && <span className="font-normal text-slate-muted"> · {row.category.trim()}</span>}</span>
              <span className="mt-1 block truncate text-sm text-slate-muted">{row.demoUrl.trim() || (row.caseStudySlug ? "Case study only, no live demo" : "No live demo or case study yet")}</span>
            </span>
            <span className={`rounded-full border px-2.5 py-1 text-xs ${row.isPublished ? "border-electric/40 text-electric" : "border-glass text-slate-muted"}`}>{row.isPublished ? "Visible" : "Hidden"}</span>
            <ChevronDown aria-hidden="true" className={`h-5 w-5 shrink-0 text-slate-muted transition-transform ${isOpen ? "rotate-180" : ""}`} />
          </button>
        </div>
        <div id={`portfolio-form-${row.id}`} hidden={!isOpen} className="space-y-4 border-t border-glass p-5 sm:p-6">
          <div className="grid gap-4 md:grid-cols-2">
            <label className="text-sm text-slate-muted">Project name<input value={row.title} maxLength={portfolioLimits.title} onChange={(event) => update(index, "title", event.target.value)} placeholder="e.g. Citewise" className={inputClass} /></label>
            <label className="text-sm text-slate-muted">Category (optional)<input value={row.category} maxLength={portfolioLimits.category} onChange={(event) => update(index, "category", event.target.value)} placeholder="e.g. AI Agent · Documentation Q&A" className={inputClass} /></label>
          </div>
          <label className="block text-sm text-slate-muted">Short description
            <span className="mt-1 block text-xs">What it does and who it&apos;s for, in two or three sentences. {portfolioLimits.summaryMin} to {portfolioLimits.summary} characters ({row.summary.trim().length} now).</span>
            <textarea value={row.summary} rows={3} maxLength={portfolioLimits.summary} onChange={(event) => update(index, "summary", event.target.value)} className={inputClass} />
          </label>
          <div className="grid gap-4 md:grid-cols-2">
            <label className="text-sm text-slate-muted">Live demo URL (optional if a case study is linked)<input type="url" value={row.demoUrl} onChange={(event) => update(index, "demoUrl", event.target.value)} placeholder="https://your-app.vercel.app/" className={inputClass} /></label>
            <label className="text-sm text-slate-muted">Source code URL (optional)<input type="url" value={row.repoUrl} onChange={(event) => update(index, "repoUrl", event.target.value)} placeholder="https://github.com/you/project" className={inputClass} /></label>
          </div>
          <div className="grid gap-4 md:grid-cols-2">
            <label className="text-sm text-slate-muted">Tech &amp; tags (comma-separated)<input value={row.tagsText} onChange={(event) => update(index, "tagsText", event.target.value)} placeholder="e.g. Next.js, RAG, OpenAI API" className={inputClass} /></label>
            <label className="text-sm text-slate-muted">Linked case study (optional)
              <select value={row.caseStudySlug} onChange={(event) => update(index, "caseStudySlug", event.target.value)} className={`${inputClass} bg-midnight`}>
                <option value="">None</option>
                {caseStudies.map((study) => <option key={study.slug} value={study.slug}>{study.title}</option>)}
                {linkedStudyMissing && <option value={row.caseStudySlug}>{row.caseStudySlug} (not published yet)</option>}
              </select>
              {linkedStudyMissing && <span className="mt-1 block text-xs">The &ldquo;Read case study&rdquo; link appears once that case study is published.</span>}
            </label>
          </div>
          <section className="space-y-3 rounded-xl border border-glass p-4">
            <h3 className="text-sm font-semibold">Screenshot (optional)</h3>
            {row.imageUrl.trim() && <div className="flex flex-wrap items-start gap-4">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={previewUrl(row.imageUrl)} alt={row.imageAlt || "Project screenshot preview"} className="h-28 w-auto rounded border border-glass object-contain" />
              <button type="button" onClick={() => { update(index, "imageUrl", ""); update(index, "imageAlt", ""); }} className="rounded-lg border border-red-400/30 px-3 py-2 text-sm text-red-300">Remove image</button>
            </div>}
            <CaseImageUpload key={`${row.id}-${row.imageUrl}`} initialAlt={row.imageAlt || (row.title.trim() ? `${row.title.trim()} screenshot` : "")} disabled={saving} onBusyChange={setUploading} onUpload={(url, alt) => { update(index, "imageUrl", url); if (alt) update(index, "imageAlt", alt); }} />
            <div className="grid gap-4 md:grid-cols-2">
              <label className="text-sm text-slate-muted">Or paste an image URL<input value={row.imageUrl} onChange={(event) => update(index, "imageUrl", event.target.value)} placeholder="https://example.com/screenshot.png" className={inputClass} /></label>
              <label className="text-sm text-slate-muted">Image description (alt text)<input value={row.imageAlt} maxLength={portfolioLimits.imageAlt} onChange={(event) => update(index, "imageAlt", event.target.value)} placeholder="e.g. Citewise answer with footnoted sources" className={inputClass} /></label>
            </div>
          </section>
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-4">
              <label className="flex items-center gap-2 text-sm text-slate-muted"><input type="checkbox" checked={row.isPublished} onChange={(event) => update(index, "isPublished", event.target.checked)} className="accent-electric" /> Visible publicly</label>
              {isPortfolioHttpsUrl(row.demoUrl) && <a href={row.demoUrl.trim()} target="_blank" rel="noopener noreferrer" className="text-sm text-cyan-ai">Test live demo ↗</a>}
            </div>
            <button type="button" onClick={() => remove(index)} className="rounded-lg border border-red-400/30 px-3 py-2 text-sm text-red-300">Remove project</button>
          </div>
        </div>
      </article>;
    })}
    {autoIncluded.length > 0 && <section className="glass-panel p-5 text-sm text-slate-muted sm:p-6">
      <h3 className="font-semibold text-white">Also shown on the Portfolio page</h3>
      <p className="mt-1">These published case studies aren&apos;t linked to a visible project above, so they appear after your projects automatically: {autoIncluded.map((study) => study.title).join(", ")}. To place one elsewhere or add a demo link, add a project and link that case study. Edit or unpublish the write-ups under <a href="/admin/case-studies" className="text-cyan-ai">Project Case Studies</a>.</p>
    </section>}
    <div className="flex flex-wrap items-center justify-between gap-4">
      <p role="status" aria-live="polite" className="text-sm text-cyan-ai">{message || (dirty ? "You have unsaved changes." : "")}</p>
      <button type="button" onClick={save} disabled={saving || uploading} className="btn-primary disabled:opacity-60">{saving ? "Saving…" : uploading ? "Uploading image…" : "Save portfolio"}</button>
    </div>
  </div>;
}
