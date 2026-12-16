"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronDown } from "lucide-react";
import { updateTestimonials } from "@/app/actions/cms";
import type { ManagedTestimonial } from "@/lib/site-settings";

const inputClass = "mt-2 w-full rounded-lg border border-glass bg-white/5 px-3 py-2 text-white outline-none placeholder:text-slate-muted/60 focus:border-electric";
const limits = { quote: [10, 1000], name: [2, 120], role: [2, 120], company: [2, 120] } as const;
const labels = { quote: "Quote", name: "Name", role: "Role", company: "Company" } as const;

// Returns the problems that would stop this testimonial from saving.
function problems(item: ManagedTestimonial) {
  return (Object.keys(limits) as (keyof typeof limits)[]).flatMap((field) => {
    const length = item[field].trim().length;
    const [min, max] = limits[field];
    if (length < min) return [`${labels[field]} needs at least ${min} characters`];
    if (length > max) return [`${labels[field]} must be ${max} characters or fewer`];
    return [];
  });
}

export default function TestimonialEditor({ testimonials }: { testimonials: ManagedTestimonial[] }) {
  const [rows, setRows] = useState(testimonials);
  const [open, setOpen] = useState<Set<string>>(() => new Set());
  const [dirty, setDirty] = useState(false);
  const [message, setMessage] = useState("");
  const [saving, setSaving] = useState(false);
  const nextId = useRef(0);

  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => { event.preventDefault(); };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  const toggle = (id: string) => setOpen((current) => { const next = new Set(current); if (next.has(id)) next.delete(id); else next.add(id); return next; });
  const update = (index: number, key: keyof ManagedTestimonial, value: string | boolean) => {
    setRows((current) => current.map((item, itemIndex) => itemIndex === index ? { ...item, [key]: value } : item));
    setDirty(true);
  };
  const add = () => {
    const id = `testimonial-${Date.now()}-${nextId.current++}`;
    setRows((current) => [{ id, quote: "", name: "", role: "", company: "", isPublished: false }, ...current]);
    setOpen((current) => new Set(current).add(id));
    setDirty(true);
    setMessage("");
    requestAnimationFrame(() => document.getElementById(`testimonial-${id}`)?.scrollIntoView({ behavior: "smooth", block: "start" }));
  };
  const remove = (index: number) => { setRows((current) => current.filter((_, itemIndex) => itemIndex !== index)); setDirty(true); setMessage("Removed. Click Save testimonials to apply."); };
  const save = async () => {
    const invalid = rows.map((item, index) => ({ item, index, issues: problems(item) })).filter(({ issues }) => issues.length);
    if (invalid.length) {
      setOpen((current) => new Set([...current, ...invalid.map(({ item }) => item.id)]));
      setMessage(invalid.map(({ item, index, issues }) => `${item.name.trim() || `Testimonial ${index + 1}`}: ${issues.join(", ")}.`).join(" "));
      return;
    }
    setSaving(true);
    try {
      const result = await updateTestimonials(rows);
      setMessage(result.message);
      if (result.success) { setDirty(false); setOpen(new Set()); }
    } catch { setMessage("The testimonials could not be saved. Your edits are still here. If the admin was just updated, copy your edits, reload the page, and paste them back."); }
    finally { setSaving(false); }
  };

  return <div className="space-y-6">
    <div className="flex flex-wrap items-center justify-between gap-4">
      <div><h2 className="text-lg font-semibold">Testimonials</h2><p className="mt-1 text-sm text-slate-muted">Only publish quotes the person has approved for public use. Visible testimonials appear on the homepage under &ldquo;What clients say&rdquo;.</p></div>
      <button type="button" onClick={add} className="btn-secondary">Add testimonial</button>
    </div>
    {rows.length === 0 && <div className="glass-panel p-8 text-center text-sm text-slate-muted">No testimonials yet. Add an approved client quote to begin.</div>}
    {rows.map((item, index) => {
      const isOpen = open.has(item.id);
      return <article key={item.id} id={`testimonial-${item.id}`} className="glass-panel scroll-mt-28">
        <button type="button" aria-expanded={isOpen} aria-controls={`testimonial-form-${item.id}`} onClick={() => toggle(item.id)} className="flex w-full flex-wrap items-center gap-3 p-5 text-left sm:p-6">
          <span className="min-w-0 flex-1">
            <span className="block truncate font-semibold">{item.name.trim() || "New testimonial"}{(item.role.trim() || item.company.trim()) && <span className="font-normal text-slate-muted"> · {[item.role.trim(), item.company.trim()].filter(Boolean).join(", ")}</span>}</span>
            <span className="mt-1 block truncate text-sm text-slate-muted">{item.quote.trim() ? `“${item.quote.trim()}”` : "No quote yet"}</span>
          </span>
          <span className={`rounded-full border px-2.5 py-1 text-xs ${item.isPublished ? "border-electric/40 text-electric" : "border-glass text-slate-muted"}`}>{item.isPublished ? "Visible" : "Hidden"}</span>
          <ChevronDown aria-hidden="true" className={`h-5 w-5 shrink-0 text-slate-muted transition-transform ${isOpen ? "rotate-180" : ""}`} />
        </button>
        <div id={`testimonial-form-${item.id}`} hidden={!isOpen} className="space-y-4 border-t border-glass p-5 sm:p-6">
          <label className="block text-sm text-slate-muted">Quote
            <span className="mt-1 block text-xs">The client&apos;s exact words, as they approved them. 10 to 1,000 characters.</span>
            <textarea value={item.quote} onChange={(event) => update(index, "quote", event.target.value)} rows={4} placeholder="e.g. Efosa turned our rough idea into a clear roadmap and a working product in eight weeks." className={inputClass} />
          </label>
          <div className="grid gap-4 md:grid-cols-3">
            <label className="text-sm text-slate-muted">Name<input value={item.name} onChange={(event) => update(index, "name", event.target.value)} placeholder="e.g. Jane Smith" className={inputClass} /></label>
            <label className="text-sm text-slate-muted">Role<input value={item.role} onChange={(event) => update(index, "role", event.target.value)} placeholder="e.g. Head of Product" className={inputClass} /></label>
            <label className="text-sm text-slate-muted">Company<input value={item.company} onChange={(event) => update(index, "company", event.target.value)} placeholder="e.g. Acme Inc." className={inputClass} /></label>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-4">
            <label className="flex items-center gap-2 text-sm text-slate-muted"><input type="checkbox" checked={item.isPublished} onChange={(event) => update(index, "isPublished", event.target.checked)} className="accent-electric" /> Visible publicly</label>
            <button type="button" onClick={() => remove(index)} className="rounded-lg border border-red-400/30 px-3 py-2 text-sm text-red-300">Remove</button>
          </div>
        </div>
      </article>;
    })}
    <div className="flex flex-wrap items-center justify-between gap-4">
      <p role="status" aria-live="polite" className="text-sm text-cyan-ai">{message || (dirty ? "You have unsaved changes." : "")}</p>
      <button type="button" onClick={save} disabled={saving} className="btn-primary disabled:opacity-60">{saving ? "Saving…" : "Save testimonials"}</button>
    </div>
  </div>;
}
