"use client";

import Link from "next/link";
import { ArrowDown, ArrowUp, ChevronDown, Trash2 } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { updatePricingPlans } from "@/app/actions/cms";
import { services } from "@/data/services";
import { pricingModelLabel, pricingPlans, pricingPlansSchema, type PricingPlan } from "@/data/pricing";

const inputClass = "mt-2 w-full rounded-lg border border-glass bg-midnight px-3 py-2 text-white outline-none focus:border-electric";
const offerActionClass = "btn-secondary size-11 min-h-11 px-0 py-0 disabled:opacity-40";
const fieldLabels: Partial<Record<keyof PricingPlan, string>> = {
  id: "Offer ID", name: "Name", description: "Description", features: "Example deliverables",
  addOns: "Optional add-ons", serviceSlug: "Related service capability", cta: "CTA label",
};

function nameInputId(key: number) {
  return `offer-editor-name-${key}`;
}

export default function PricingEditor({ plans }: { plans: PricingPlan[] }) {
  const [rows, setRows] = useState(() => plans.map((plan, key) => ({ key, plan })));
  const [savedRows, setSavedRows] = useState(rows);
  const nextKey = useRef(plans.length);
  const [focusRequest, setFocusRequest] = useState<{ key: number } | null>(null);
  const [message, setMessage] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!focusRequest) return;
    const input = document.getElementById(nameInputId(focusRequest.key));
    const details = input?.closest("details");
    if (details) details.open = true;
    details?.scrollIntoView?.({ block: "start" });
    input?.focus({ preventScroll: true });
  }, [focusRequest]);

  const update = (key: number, patch: Partial<PricingPlan>) => {
    setRows((current) => current.map((row) => row.key === key ? { ...row, plan: { ...row.plan, ...patch } } : row));
    setMessage("Unsaved changes.");
  };

  function add() {
    const key = nextKey.current++;
    const plan: PricingPlan = {
      id: `offer-${Date.now().toString(36)}-${key}`, name: "", price: "", showPrice: false, isPublished: false,
      description: "", features: [], type: "fixed", cta: "Request details", ctaDestination: "contact",
    };
    setRows((current) => [...current, { key, plan }]);
    setFocusRequest({ key });
    setMessage("New draft added. Enter the offer details, then select Save offers.");
  }

  function move(index: number, offset: -1 | 1) {
    setRows((current) => {
      const target = index + offset;
      if (target < 0 || target >= current.length) return current;
      const reordered = [...current];
      [reordered[index], reordered[target]] = [reordered[target], reordered[index]];
      return reordered;
    });
    setMessage(`Offer moved to position ${index + offset + 1}. Save offers to apply the order.`);
  }

  function remove(key: number, name: string) {
    if (!confirm(`Delete “${name}”? The deletion takes effect when you save the list.`)) return;
    setRows((current) => current.filter((row) => row.key !== key));
    setMessage(`“${name}” marked for deletion. Save offers to apply the change.`);
  }

  function loadDefaults() {
    if (!confirm("Replace the list in this editor with the business model offers? Saving this list applies the replacement.")) return;
    setRows(pricingPlans.map((plan) => ({ key: nextKey.current++, plan })));
    setMessage("Business model offers loaded for review. Save offers to apply this list.");
  }

  const save = async () => {
    const clean = (items: string[]) => items.map((item) => item.trim()).filter(Boolean);
    const parsed = pricingPlansSchema.safeParse(rows.map(({ plan }) => ({
      ...plan, features: clean(plan.features), addOns: clean(plan.addOns ?? []),
    })));
    if (!parsed.success) {
      const issue = parsed.error.issues[0];
      const [index, field] = issue.path;
      if (typeof index === "number" && rows[index]) {
        const label = fieldLabels[field as keyof PricingPlan];
        setFocusRequest({ key: rows[index].key });
        setMessage(`Offer ${index + 1}${label && issue.code !== "custom" ? ` · ${label}` : ""}. ${issue.message}`);
      } else {
        setMessage(issue.message);
      }
      return;
    }
    setSaving(true);
    setMessage("Saving offers…");
    try {
      const result = await updatePricingPlans(parsed.data);
      if (result.success) {
        const saved = rows.map((row, index) => ({ ...row, plan: parsed.data[index] }));
        setSavedRows(saved);
        setRows(saved);
      }
      setMessage(result.message);
    } catch { setMessage("The offers could not be saved. Please try again."); }
    finally { setSaving(false); }
  };
  return <div className="space-y-4">
    <datalist id="service-slugs">{services.map((service) => <option key={service.slug} value={service.slug}>{service.title}</option>)}</datalist>
    <fieldset disabled={saving} className="space-y-3">
      <div className="flex flex-wrap items-center gap-3"><button type="button" onClick={add} className="btn-secondary">Add offer</button><Link href="/engagements" target="_blank" className="inline-flex min-h-11 items-center text-sm text-electric">View public page ↗</Link></div>
      {rows.length === 0 && <p className="glass-panel p-6 text-sm text-slate-muted">No offers in this list. Select Add offer to create one.</p>}
      {rows.map(({ key, plan }, index) => {
        const name = plan.name.trim() || "New offer";
        return (
          <article key={key} className="relative glass-panel">
            <details className="group scroll-mt-24">
              <summary className="flex cursor-pointer list-none items-center gap-3 p-4 sm:p-5 lg:pr-48 [&::-webkit-details-marker]:hidden">
                <ChevronDown aria-hidden="true" className="size-5 shrink-0 -rotate-90 text-slate-muted transition-transform group-open:rotate-0" />
                <span className="min-w-0 flex-1 break-words font-semibold">{index + 1}. {name}</span>
                <span className="hidden text-sm text-slate-muted sm:block">{pricingModelLabel(plan)}</span>
                <span className="shrink-0 text-sm text-slate-muted">{plan.isPublished === false ? "Unpublished" : "Published"}</span>
              </summary>
              <div className="space-y-4 border-t border-glass p-5 sm:p-6">
                <div className="grid gap-4 md:grid-cols-2">
                  <label className="text-sm text-slate-muted">Name<input id={nameInputId(key)} value={plan.name} onChange={(e) => update(key, { name: e.target.value })} className={inputClass} maxLength={120} /></label>
                  <label className="text-sm text-slate-muted">Offer ID (unique slug, used in links)<input value={plan.id} onChange={(e) => update(key, { id: e.target.value })} className={inputClass} maxLength={80} /></label>
                  <label className="text-sm text-slate-muted">Public price label (USD)<input value={plan.price} placeholder="Starting at $2,500 per engagement" onChange={(e) => update(key, { price: e.target.value })} className={inputClass} maxLength={160} /></label>
                  <label className="text-sm text-slate-muted">Engagement type<select value={plan.type} onChange={(e) => update(key, { type: e.target.value as PricingPlan['type'] })} className={inputClass}><option value="fixed">Fixed-scope engagement</option><option value="milestone">Custom delivery project</option><option value="retainer">Monthly care & management</option></select></label>
                </div>
                <label className="block text-sm text-slate-muted">Related service capability<input list="service-slugs" value={plan.serviceSlug ?? ""} onChange={(e) => update(key, { serviceSlug: e.target.value })} placeholder="Service slug, or blank for general" className={inputClass} /></label>
                <label className="block text-sm text-slate-muted">Description<textarea value={plan.description} onChange={(e) => update(key, { description: e.target.value })} rows={2} className={inputClass} maxLength={1000} /></label>
                <label className="block text-sm text-slate-muted">Who it’s for<textarea value={plan.audience ?? ""} onChange={(e) => update(key, { audience: e.target.value })} rows={2} className={inputClass} maxLength={500} /></label>
                <label className="block text-sm text-slate-muted">Business problem<textarea value={plan.problem ?? ""} onChange={(e) => update(key, { problem: e.target.value })} rows={2} className={inputClass} maxLength={500} /></label>
                <label className="block text-sm text-slate-muted">Engagement model, capacity & responsibilities<textarea value={plan.engagementModel ?? ""} onChange={(e) => update(key, { engagementModel: e.target.value })} rows={2} className={inputClass} maxLength={500} /></label>
                <label className="block text-sm text-slate-muted">Example deliverables, one per line<textarea value={plan.features.join("\n")} onChange={(e) => update(key, { features: e.target.value.split("\n") })} rows={4} className={inputClass} /></label>
                <label className="block text-sm text-slate-muted">Optional add-ons, one per line<textarea value={(plan.addOns ?? []).join("\n")} onChange={(e) => update(key, { addOns: e.target.value.split("\n") })} rows={2} className={inputClass} /></label>
                <div className="grid gap-4 md:grid-cols-2">
                  <label className="text-sm text-slate-muted">CTA label<input value={plan.cta} onChange={(e) => update(key, { cta: e.target.value })} className={inputClass} maxLength={80} /></label>
                  <label className="text-sm text-slate-muted">CTA destination<select value={plan.ctaDestination ?? "contact"} onChange={(e) => update(key, { ctaDestination: e.target.value as PricingPlan['ctaDestination'] })} className={inputClass}><option value="book">Existing discovery booking workflow</option><option value="contact">Existing contact workflow (includes offer)</option></select></label>
                </div>
                <div className="flex flex-wrap gap-5"><label className="flex items-center gap-2"><input type="checkbox" checked={plan.showPrice === true} onChange={(e) => update(key, { showPrice: e.target.checked })} className="accent-electric" />Display price publicly</label><label className="flex items-center gap-2"><input type="checkbox" checked={plan.isPublished !== false} onChange={(e) => update(key, { isPublished: e.target.checked })} className="accent-electric" />Published</label></div>
              </div>
            </details>
            <div className="flex items-center gap-2 border-t border-glass px-4 py-2 lg:absolute lg:right-5 lg:top-3 lg:border-0 lg:p-0">
              <button type="button" onClick={() => move(index, -1)} disabled={index === 0} className={offerActionClass} aria-label={`Move ${name} up`} title="Move up"><ArrowUp aria-hidden="true" size={16} /></button>
              <button type="button" onClick={() => move(index, 1)} disabled={index === rows.length - 1} className={offerActionClass} aria-label={`Move ${name} down`} title="Move down"><ArrowDown aria-hidden="true" size={16} /></button>
              <button type="button" onClick={() => remove(key, name)} className={offerActionClass} aria-label={`Delete ${name}`} title="Delete offer"><Trash2 aria-hidden="true" size={16} /></button>
            </div>
          </article>
        );
      })}
    </fieldset>
    <details className="glass-panel p-4">
      <summary className="cursor-pointer font-semibold">Offer settings and help</summary>
      <p className="mt-3 text-sm text-slate-muted">Use the arrows to set the display order. Save offers to apply edits and deletions. Clear Published to hide an offer from the public site.</p>
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <Link href="/admin/pages/engagements" className="inline-flex min-h-11 items-center text-sm text-electric">Edit page introduction &amp; SEO →</Link>
        <button type="button" onClick={loadDefaults} disabled={saving} className="btn-secondary">Review business model offers</button>
      </div>
    </details>
    <div className={`${(rows !== savedRows || message) ? "sticky bottom-0 z-20" : ""} flex flex-wrap items-center justify-between gap-3 rounded-xl border border-glass bg-midnight/95 p-3 pb-[max(.75rem,env(safe-area-inset-bottom))] backdrop-blur-xl`}><p role="status" aria-live="polite" className="min-w-0 flex-1 text-sm text-cyan-ai">{message}</p><button type="button" onClick={save} disabled={saving} className="btn-primary disabled:opacity-60">{saving ? "Saving…" : "Save offers"}</button></div>
  </div>;
}
