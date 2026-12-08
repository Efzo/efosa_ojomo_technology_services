"use client";

import { useEffect, useRef, useState } from "react";
import { FileText, Trash2 } from "lucide-react";
import { serviceAliases, services as serviceTemplates, type Service as ServiceTemplate } from "@/data/services";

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

const emptyService = { slug: "", title: "", shortDescription: "", fullDescription: "", targetAudience: "", ctaText: "Book a consultation", price: "", problemsSolved: [] as string[], deliverables: [] as string[], engagementProcess: [] as string[] };
const createFields = [
  { key: "title", label: "Service title", min: 2, max: 160 },
  { key: "shortDescription", label: "Short description", min: 10, max: 500 },
  { key: "targetAudience", label: "Best fit for", min: 2, max: 500 },
  { key: "ctaText", label: "Button label", min: 2, max: 80 },
] as const;

type Confirmation =
  | { kind: "delete"; service: Service }
  | { kind: "template"; template: ServiceTemplate; serviceId?: string };

type ServiceRequest =
  | { operation: "create"; service: typeof emptyService & { isPublished: boolean } }
  | { operation: "update"; service: Service }
  | { operation: "delete"; id: string };

async function requestService(input: ServiceRequest) {
  const response = await fetch("/api/admin/services", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
    signal: AbortSignal.timeout(20_000),
  });
  const result: { success: boolean; message: string; service?: Service } = await response.json();
  if (typeof result?.success !== "boolean" || typeof result.message !== "string") {
    throw new Error("Unexpected service response");
  }
  return result;
}

export default function ServiceEditor({ services }: { services: Service[] }) {
  const [rows, setRows] = useState(services);
  const [newService, setNewService] = useState(emptyService);
  const [message, setMessage] = useState("");
  const [createMessage, setCreateMessage] = useState("");
  const [publishedSlug, setPublishedSlug] = useState<string | null>(null);
  const [pending, setPending] = useState<"draft" | "publish" | "update" | "delete" | null>(null);
  const busy = pending !== null;
  const [confirmation, setConfirmation] = useState<Confirmation | null>(null);
  const [deleteError, setDeleteError] = useState("");
  const dialogRef = useRef<HTMLDialogElement>(null);
  const suggestedSlug = newService.title.normalize("NFKD").replace(/\p{Mark}/gu, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
  const availableTemplates = serviceTemplates.filter((template) => !rows.some((row) => row.slug === template.slug));
  const isDelete = confirmation?.kind === "delete";

  useEffect(() => {
    const dialog = dialogRef.current;
    if (confirmation && dialog && !dialog.open) dialog.showModal();
  }, [confirmation]);

  const save = async (service: Service) => {
    setPending("update");
    try {
      const result = await requestService({ operation: "update", service });
      setMessage(result.message);
    } catch { setMessage("The editor could not confirm the save. Your edits are still here."); }
    finally { setPending(null); }
  };

  const create = async (isPublished: boolean) => {
    setPublishedSlug(null);
    const slug = newService.slug.trim() || suggestedSlug;
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) {
      setCreateMessage("In Service URL and optional details, enter a slug with lowercase letters, numbers, and single hyphens.");
      return;
    }
    setCreateMessage("");
    setPending(isPublished ? "publish" : "draft");
    try {
      const result = await requestService({ operation: "create", service: { ...newService, slug, isPublished } });
      setCreateMessage(result.message);
      if (result.success && result.service) {
        const service = result.service;
        setRows((current) => [...current, service]);
        setNewService(emptyService);
        if (service.isPublished) setPublishedSlug(service.slug);
      }
    } catch { setCreateMessage("The editor could not confirm the save. Your entries are still here. Check the service list before retrying."); }
    finally { setPending(null); }
  };

  function closeConfirmation() {
    dialogRef.current?.close();
    setConfirmation(null);
    setDeleteError("");
  }

  function loadTemplate(template: ServiceTemplate, serviceId?: string) {
    const content = structuredClone(template);
    if (serviceId) {
      setRows((current) => current.map((row) => row.id === serviceId ? { ...row, ...content } : row));
      setMessage("Template loaded. Review the fields and select Save service to apply them.");
    } else {
      setNewService({ ...emptyService, ...content });
      setPublishedSlug(null);
      setCreateMessage(`“${template.title}” template loaded. Review the fields before saving.`);
    }
    closeConfirmation();
  }

  function chooseTemplate(slug: string, serviceId?: string) {
    const template = serviceTemplates.find((item) => item.slug === slug);
    if (!template) return;
    if (!serviceId && JSON.stringify(newService) === JSON.stringify(emptyService)) {
      loadTemplate(template);
    } else {
      setConfirmation({ kind: "template", template, serviceId });
    }
  }

  const remove = async () => {
    if (confirmation?.kind !== "delete" || busy) return;
    const { service } = confirmation;
    setPending("delete");
    setDeleteError("");
    try {
      const result = await requestService({ operation: "delete", id: service.id });
      if (!result.success) {
        setDeleteError(result.message);
        return;
      }
      setRows((current) => current.filter((item) => item.id !== service.id));
      if (publishedSlug === service.slug) setPublishedSlug(null);
      setMessage(result.message);
      closeConfirmation();
    } catch { setDeleteError("The editor could not confirm the deletion. Check the service list before retrying."); }
    finally { setPending(null); }
  };

  const update = (id: string, field: keyof Service, value: string | boolean | string[]) => setRows((current) => current.map((service) => service.id === id ? { ...service, [field]: value } : service));

  return <div className="space-y-6">
    <p role="status" aria-live="polite" className="text-sm text-cyan-ai">{message}</p>
    <fieldset disabled={busy} className="space-y-6">
    <form className="glass-panel space-y-5 border-electric/20 p-6" onSubmit={(event) => {
      event.preventDefault();
      const { submitter } = event.nativeEvent as SubmitEvent;
      void create(submitter?.id === "publish-new-service");
    }}>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold">Add a service</h2>
          <p className="mt-2 text-sm text-slate-muted">Enter your own service details, then save a draft or publish it to Services.</p>
        </div>
        {availableTemplates.length > 0 && (
          <label className="w-full text-sm text-slate-muted sm:w-auto">
            Service template (optional)
            <select className="mt-2 block w-full rounded-lg border border-glass bg-midnight px-3 py-2.5 text-platinum" value="" onChange={(event) => chooseTemplate(event.target.value)}>
              <option value="">Choose a template</option>
              {availableTemplates.map((template) => <option key={template.slug} value={template.slug}>{template.title}</option>)}
            </select>
          </label>
        )}
      </div>
      <div className="grid gap-5 md:grid-cols-2">
        {createFields.map(({ key, label, min, max }) => (
          <label key={key} className="text-sm text-slate-muted">
            {label}
            <input required minLength={min} maxLength={max} value={newService[key]} onChange={(event) => setNewService((current) => ({ ...current, [key]: event.target.value }))} className="mt-2 w-full rounded-lg border border-glass bg-white/5 px-3 py-2 text-white outline-none focus:border-electric" />
          </label>
        ))}
      </div>
      <label className="block text-sm text-slate-muted">Full description<textarea required minLength={10} maxLength={4000} value={newService.fullDescription} onChange={(event) => setNewService((current) => ({ ...current, fullDescription: event.target.value }))} rows={4} className="mt-2 w-full rounded-lg border border-glass bg-white/5 px-3 py-2 text-white outline-none focus:border-electric" /></label>
      <details className="rounded-xl border border-glass p-4">
        <summary className="cursor-pointer text-sm font-semibold">Service URL and optional details</summary>
        <div className="mt-4 grid gap-5 md:grid-cols-2">
          <label className="text-sm text-slate-muted">Service URL slug
            <input value={newService.slug} placeholder={suggestedSlug || "your-service-name"} onChange={(event) => setNewService((current) => ({ ...current, slug: event.target.value }))} className="mt-2 w-full rounded-lg border border-glass bg-white/5 px-3 py-2 text-platinum" />
            <span className="mt-1 block text-xs">Leave blank to generate the URL from the title.</span>
          </label>
          <label className="text-sm text-slate-muted">Planning price
            <input maxLength={80} value={newService.price} onChange={(event) => setNewService((current) => ({ ...current, price: event.target.value }))} className="mt-2 w-full rounded-lg border border-glass bg-white/5 px-3 py-2 text-platinum" />
          </label>
        </div>
      </details>
      <div className="flex flex-wrap gap-3">
        <button type="submit" className="btn-secondary">{pending === "draft" ? "Saving draft…" : "Save draft"}</button>
        <button type="submit" id="publish-new-service" className="btn-primary">{pending === "publish" ? "Publishing…" : "Create & publish"}</button>
      </div>
      <p role="status" className="text-sm text-cyan-ai empty:hidden">{createMessage}</p>
      {publishedSlug && <a href={`/services/${publishedSlug}`} target="_blank" rel="noreferrer" className="inline-block text-sm text-electric underline">View published service</a>}
    </form>

    {rows.map((service) => <article key={service.id} className="glass-panel space-y-5 p-6">{service.slug === "introductory-discovery-call" && <p className="text-sm text-amber-200">Discovery calls are managed under Engagements &amp; Pricing and booking. This historical record is hidden from service listings; its public URL redirects to /book.</p>}{Object.hasOwn(serviceAliases, service.slug) && <p className="text-sm text-amber-200">Historical service alias. Hidden from public listings; this URL resolves to /services/{serviceAliases[service.slug]}. Edit that current service for public changes.</p>}{serviceTemplates.some((template) => template.slug === service.slug) && <button type="button" className="btn-secondary" onClick={() => chooseTemplate(service.slug, service.id)}>Review business model service</button>}<p className="text-sm text-slate-muted">{service.isPublished ? "Publication selected: published" : "Publication selected: draft (hidden from the public website)"}. Save changes to apply this setting.</p><div className="grid gap-5 md:grid-cols-2"><label className="text-sm text-slate-muted">Title<input value={service.title} onChange={(event) => update(service.id, "title", event.target.value)} className="mt-2 w-full rounded-lg border border-glass bg-white/5 px-3 py-2 text-white outline-none focus:border-electric" /></label><label className="text-sm text-slate-muted">CTA label<input value={service.ctaText} onChange={(event) => update(service.id, "ctaText", event.target.value)} className="mt-2 w-full rounded-lg border border-glass bg-white/5 px-3 py-2 text-white outline-none focus:border-electric" /></label></div><label className="block text-sm text-slate-muted">Short description<textarea value={service.shortDescription} onChange={(event) => update(service.id, "shortDescription", event.target.value)} rows={3} className="mt-2 w-full rounded-lg border border-glass bg-white/5 px-3 py-2 text-white outline-none focus:border-electric" /></label><label className="block text-sm text-slate-muted">Full description<textarea value={service.fullDescription} onChange={(event) => update(service.id, "fullDescription", event.target.value)} rows={5} className="mt-2 w-full rounded-lg border border-glass bg-white/5 px-3 py-2 text-white outline-none focus:border-electric" /></label><div className="grid gap-5 md:grid-cols-2"><label className="text-sm text-slate-muted">Best fit for<input value={service.targetAudience} onChange={(event) => update(service.id, "targetAudience", event.target.value)} className="mt-2 w-full rounded-lg border border-glass bg-white/5 px-3 py-2 text-white outline-none focus:border-electric" /></label><label className="text-sm text-slate-muted">Planning price<input value={service.price ?? ""} onChange={(event) => update(service.id, "price", event.target.value)} className="mt-2 w-full rounded-lg border border-glass bg-white/5 px-3 py-2 text-white outline-none focus:border-electric" /></label></div>{(["problemsSolved", "deliverables", "engagementProcess"] as const).map((field) => <label key={field} className="block text-sm text-slate-muted">{field.replace(/([A-Z])/g, " $1")} (one per line)<textarea className="block w-full mt-2 rounded border border-glass p-3 bg-midnight" value={service[field].join("\n")} onChange={(e) => update(service.id, field, e.target.value.split("\n"))} /></label>)}{(["metaTitle", "metaDescription"] as const).map((field) => <label key={field} className="block text-sm text-slate-muted">{field}<input className="block w-full mt-2 rounded border border-glass p-3 bg-midnight" value={service[field] ?? ""} onChange={(e) => update(service.id, field, e.target.value)} /></label>)}<div className="flex flex-wrap items-center justify-between gap-4"><label className="flex items-center gap-2 text-sm text-slate-muted"><input type="checkbox" checked={service.isPublished} onChange={(event) => update(service.id, "isPublished", event.target.checked)} className="accent-electric" /> Published on public site</label><div className="flex gap-3"><button type="button" onClick={() => setConfirmation({ kind: "delete", service })} className="rounded-full border border-red-400/30 px-5 py-2 text-sm text-red-300">Delete</button><button type="button" disabled={busy} onClick={() => save(service)} className="btn-primary">Save service</button></div></div></article>)}
    </fieldset>
    {confirmation && (
      <dialog
        ref={dialogRef}
        aria-labelledby="service-confirmation-heading"
        aria-describedby="service-confirmation-description"
        aria-busy={busy}
        onCancel={(event) => {
          event.preventDefault();
          if (!busy) closeConfirmation();
        }}
        className="m-auto max-h-[85vh] w-[min(92vw,30rem)] overflow-y-auto rounded-2xl border border-glass bg-midnight p-6 text-platinum shadow-2xl backdrop:bg-black/70 sm:p-7"
      >
        <div className="flex items-start gap-4">
          <div className={`rounded-xl border p-2.5 ${isDelete ? "border-red-400/25 bg-red-400/10 text-red-300" : "border-electric/25 bg-electric/10 text-electric"}`}>
            {isDelete ? <Trash2 aria-hidden="true" className="size-5" /> : <FileText aria-hidden="true" className="size-5" />}
          </div>
          <div className="min-w-0">
            <h2 id="service-confirmation-heading" className="text-xl font-semibold">{isDelete ? "Delete service?" : "Load service template?"}</h2>
            <p id="service-confirmation-description" className="mt-2 text-sm leading-relaxed text-slate-muted">
              {confirmation.kind === "delete" ? (
                <><strong className="break-words font-semibold text-platinum">{confirmation.service.title}</strong> will be permanently deleted.</>
              ) : (
                <>Loading <strong className="break-words font-semibold text-platinum">{confirmation.template.title}</strong> will replace the service details in this form. Review the template before saving.</>
              )}
            </p>
          </div>
        </div>
        {deleteError && <p role="alert" className="mt-5 rounded-lg border border-red-400/30 bg-red-400/10 p-3 text-sm text-red-200">{deleteError}</p>}
        <div className="mt-6 flex flex-wrap justify-end gap-3 border-t border-glass pt-5">
          <button type="button" autoFocus disabled={busy} onClick={closeConfirmation} className="btn-secondary">Cancel</button>
          {confirmation.kind === "delete" ? (
            <button type="button" disabled={busy} onClick={remove} className="rounded-full bg-red-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-red-600 disabled:opacity-60">
              {busy ? "Deleting…" : "Delete service"}
            </button>
          ) : (
            <button type="button" className="btn-primary" onClick={() => loadTemplate(confirmation.template, confirmation.serviceId)}>Load template</button>
          )}
        </div>
      </dialog>
    )}
  </div>;
}
