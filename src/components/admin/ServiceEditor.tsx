"use client";

import { useEffect, useRef, useState } from "react";
import { Trash2 } from "lucide-react";
import { serviceAliases, services as serviceTemplates } from "@/data/services";
import { createService, deleteService, updateService } from "@/app/actions/cms";

type Service = {
  id: string;
  slug: string;
  title: string;
  shortDescription: string;
  fullDescription: string;
  targetAudience: string;
  ctaText: string;
  price: string | null;
  isPublished: boolean;
  problemsSolved: string[]; deliverables: string[]; engagementProcess: string[]; metaTitle: string | null; metaDescription: string | null;
};

const emptyService = { slug: "new-service", title: "", shortDescription: "", fullDescription: "", targetAudience: "", ctaText: "Book a consultation", price: "", problemsSolved: [] as string[], deliverables: [] as string[], engagementProcess: [] as string[] };

export default function ServiceEditor({ services }: { services: Service[] }) {
  const [rows, setRows] = useState(services);
  const [newService, setNewService] = useState(emptyService);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [serviceToDelete, setServiceToDelete] = useState<Service | null>(null);
  const [deleteError, setDeleteError] = useState("");
  const deleteDialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = deleteDialog.current;
    if (serviceToDelete && dialog && !dialog.open) dialog.showModal();
  }, [serviceToDelete]);

  const save = async (service: Service) => {
    setBusy(true);
    try {
      const result = await updateService(service);
      setMessage(result.message);
    } catch { setMessage("The service could not be saved. Your edits are still here; please try again."); }
    finally { setBusy(false); }
  };

  const create = async (isPublished: boolean) => {
    setBusy(true);
    try {
      const result = await createService({ ...newService, isPublished });
      setMessage(result.message);
      if (result.success && result.service) {
        setRows((current) => [...current, result.service]);
        setNewService(emptyService);
      }
    } catch { setMessage("The service could not be created. Your entries are still here; please try again."); }
    finally { setBusy(false); }
  };

  function closeDeleteDialog() {
    deleteDialog.current?.close();
    setServiceToDelete(null);
    setDeleteError("");
  }

  const remove = async () => {
    if (!serviceToDelete || busy) return;
    setBusy(true);
    setDeleteError("");
    try {
      const result = await deleteService(serviceToDelete.id);
      if (!result.success) {
        setDeleteError(result.message);
        return;
      }
      setRows((current) => current.filter((item) => item.id !== serviceToDelete.id));
      setMessage(result.message);
      closeDeleteDialog();
    } catch { setDeleteError("The service could not be deleted. Please try again."); }
    finally { setBusy(false); }
  };

  const update = (id: string, field: keyof Service, value: string | boolean | string[]) => setRows((current) => current.map((service) => service.id === id ? { ...service, [field]: value } : service));

  return <div className="space-y-6">
    <p role="status" aria-live="polite" className="text-sm text-cyan-ai">{message}</p>
    <fieldset disabled={busy} className="space-y-6">
    <section className="glass-panel p-6 space-y-3"><h2 className="text-xl font-bold">Business model service templates</h2><p className="text-sm text-slate-muted">Load a missing service into the create form, or use the template button on an existing service below. Review before saving. Existing records keep their URLs, price settings, and publication choices.</p><label className="block">Create from a template<select className="mt-2 block w-full rounded border border-glass bg-midnight p-3" value="" onChange={(event) => { const template = serviceTemplates.find((item) => item.slug === event.target.value); if (template && confirm("Load this template into the new-service form? Unsaved entries in that form will be replaced.")) setNewService({ ...structuredClone(template), price: "" }); }}><option value="">Choose a missing service</option>{serviceTemplates.filter((template) => !rows.some((row) => row.slug === template.slug)).map((template) => <option key={template.slug} value={template.slug}>{template.title}</option>)}</select></label></section>
    <article className="glass-panel space-y-5 border-electric/20 p-6">
      <div><p className="text-xs uppercase tracking-widest text-electric">Create service</p><h2 className="mt-2 text-xl font-bold">Add a new public offering</h2><p className="mt-2 text-sm text-slate-muted">Create & publish makes the service visible on /services immediately. Save draft keeps it private until you publish it below. You can edit problems, deliverables, steps, and metadata after creating it.</p></div>
      <div className="grid gap-5 md:grid-cols-2">
        {(["slug", "title", "shortDescription", "targetAudience", "ctaText", "price"] as const).map((field) => <label key={field} className="text-sm capitalize text-slate-muted">{field.replace(/([A-Z])/g, " $1")}<input value={newService[field]} onChange={(event) => setNewService((current) => ({ ...current, [field]: event.target.value }))} className="mt-2 w-full rounded-lg border border-glass bg-white/5 px-3 py-2 text-white outline-none focus:border-electric" /></label>)}
      </div>
      <label className="block text-sm text-slate-muted">Full description<textarea value={newService.fullDescription} onChange={(event) => setNewService((current) => ({ ...current, fullDescription: event.target.value }))} rows={4} className="mt-2 w-full rounded-lg border border-glass bg-white/5 px-3 py-2 text-white outline-none focus:border-electric" /></label>
      <div className="flex flex-wrap gap-3"><button type="button" onClick={() => create(false)} className="btn-secondary">Save draft</button><button type="button" onClick={() => create(true)} className="btn-primary">{busy ? "Saving…" : "Create & publish"}</button></div>
    </article>

    {rows.map((service) => <article key={service.id} className="glass-panel space-y-5 p-6">{service.slug === "introductory-discovery-call" && <p className="text-sm text-amber-200">Discovery calls are managed under Engagements &amp; Pricing and booking. This historical record is hidden from service listings; its public URL redirects to /book.</p>}{Object.hasOwn(serviceAliases, service.slug) && <p className="text-sm text-amber-200">Historical service alias. Hidden from public listings; this URL resolves to /services/{serviceAliases[service.slug]}. Edit that current service for public changes.</p>}{serviceTemplates.some((template) => template.slug === service.slug) && <button type="button" className="btn-secondary" onClick={() => { const template = serviceTemplates.find((item) => item.slug === service.slug); if (template && confirm("Load the business model copy for this service? Unsaved content in this card will be replaced. Save service to apply it.")) { setRows((current) => current.map((row) => row.id === service.id ? { ...row, ...structuredClone(template) } : row)); setMessage("Service template loaded for review. Save service to apply it."); } }}>Review business model service</button>}<p className="text-sm text-slate-muted">{service.isPublished ? "Publication selected: published" : "Publication selected: draft (hidden from the public website)"}. Save changes to apply this setting.</p><div className="grid gap-5 md:grid-cols-2"><label className="text-sm text-slate-muted">Title<input value={service.title} onChange={(event) => update(service.id, "title", event.target.value)} className="mt-2 w-full rounded-lg border border-glass bg-white/5 px-3 py-2 text-white outline-none focus:border-electric" /></label><label className="text-sm text-slate-muted">CTA label<input value={service.ctaText} onChange={(event) => update(service.id, "ctaText", event.target.value)} className="mt-2 w-full rounded-lg border border-glass bg-white/5 px-3 py-2 text-white outline-none focus:border-electric" /></label></div><label className="block text-sm text-slate-muted">Short description<textarea value={service.shortDescription} onChange={(event) => update(service.id, "shortDescription", event.target.value)} rows={3} className="mt-2 w-full rounded-lg border border-glass bg-white/5 px-3 py-2 text-white outline-none focus:border-electric" /></label><label className="block text-sm text-slate-muted">Full description<textarea value={service.fullDescription} onChange={(event) => update(service.id, "fullDescription", event.target.value)} rows={5} className="mt-2 w-full rounded-lg border border-glass bg-white/5 px-3 py-2 text-white outline-none focus:border-electric" /></label><div className="grid gap-5 md:grid-cols-2"><label className="text-sm text-slate-muted">Best fit for<input value={service.targetAudience} onChange={(event) => update(service.id, "targetAudience", event.target.value)} className="mt-2 w-full rounded-lg border border-glass bg-white/5 px-3 py-2 text-white outline-none focus:border-electric" /></label><label className="text-sm text-slate-muted">Planning price<input value={service.price ?? ""} onChange={(event) => update(service.id, "price", event.target.value)} className="mt-2 w-full rounded-lg border border-glass bg-white/5 px-3 py-2 text-white outline-none focus:border-electric" /></label></div>{(["problemsSolved", "deliverables", "engagementProcess"] as const).map((field) => <label key={field} className="block text-sm text-slate-muted">{field.replace(/([A-Z])/g, " $1")} (one per line)<textarea className="block w-full mt-2 rounded border border-glass p-3 bg-midnight" value={service[field].join("\n")} onChange={(e) => update(service.id, field, e.target.value.split("\n"))} /></label>)}{(["metaTitle", "metaDescription"] as const).map((field) => <label key={field} className="block text-sm text-slate-muted">{field}<input className="block w-full mt-2 rounded border border-glass p-3 bg-midnight" value={service[field] ?? ""} onChange={(e) => update(service.id, field, e.target.value)} /></label>)}<div className="flex flex-wrap items-center justify-between gap-4"><label className="flex items-center gap-2 text-sm text-slate-muted"><input type="checkbox" checked={service.isPublished} onChange={(event) => update(service.id, "isPublished", event.target.checked)} className="accent-electric" /> Published on public site</label><div className="flex gap-3"><button type="button" onClick={() => setServiceToDelete(service)} className="rounded-full border border-red-400/30 px-5 py-2 text-sm text-red-300">Delete</button><button type="button" disabled={busy} onClick={() => save(service)} className="btn-primary">Save service</button></div></div></article>)}
    </fieldset>
    {serviceToDelete && (
      <dialog
        ref={deleteDialog}
        aria-labelledby="service-delete-heading"
        aria-describedby="service-delete-description"
        aria-busy={busy}
        onCancel={(event) => {
          event.preventDefault();
          if (!busy) closeDeleteDialog();
        }}
        className="m-auto max-h-[85vh] w-[min(92vw,30rem)] overflow-y-auto rounded-2xl border border-glass bg-midnight p-6 text-platinum shadow-2xl backdrop:bg-black/70 sm:p-7"
      >
        <div className="flex items-start gap-4">
          <div className="rounded-xl border border-red-400/25 bg-red-400/10 p-2.5 text-red-300">
            <Trash2 aria-hidden="true" className="size-5" />
          </div>
          <div className="min-w-0">
            <h2 id="service-delete-heading" className="text-xl font-semibold">Delete service?</h2>
            <p id="service-delete-description" className="mt-2 text-sm leading-relaxed text-slate-muted">
              <strong className="break-words font-semibold text-platinum">{serviceToDelete.title}</strong> will be permanently deleted.
            </p>
          </div>
        </div>
        {deleteError && <p role="alert" className="mt-5 rounded-lg border border-red-400/30 bg-red-400/10 p-3 text-sm text-red-200">{deleteError}</p>}
        <div className="mt-6 flex flex-wrap justify-end gap-3 border-t border-glass pt-5">
          <button type="button" autoFocus disabled={busy} onClick={closeDeleteDialog} className="btn-secondary">Cancel</button>
          <button type="button" disabled={busy} onClick={remove} className="rounded-full bg-red-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-red-600 disabled:opacity-60">
            {busy ? "Deleting…" : "Delete service"}
          </button>
        </div>
      </dialog>
    )}
  </div>;
}
