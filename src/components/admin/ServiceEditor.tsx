"use client";

import { useEffect, useRef, useState } from "react";
import { Check, ChevronDown, Plus, Trash2 } from "lucide-react";
import { serviceAliases } from "@/data/services";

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

type NewService = Omit<Service, "id" | "isPublished"> & { price: string };
const emptyService: NewService = {
  slug: "", title: "", shortDescription: "", fullDescription: "", targetAudience: "",
  ctaText: "Book a consultation", price: "", metaTitle: "", metaDescription: "",
  problemsSolved: [], deliverables: [], engagementProcess: [],
};
const serviceListFields = [
  { key: "problemsSolved", label: "Problems solved" },
  { key: "deliverables", label: "Deliverables" },
  { key: "engagementProcess", label: "Engagement process" },
] as const;
type ServiceListField = (typeof serviceListFields)[number]["key"];
type ServiceDetails = Pick<Service, ServiceListField | "metaTitle" | "metaDescription">;
const createFields = [
  { key: "title", label: "Service title", min: 2, max: 160 },
  { key: "shortDescription", label: "Short description", min: 10, max: 500 },
  { key: "targetAudience", label: "Best fit for", min: 2, max: 500 },
  { key: "ctaText", label: "Button label", min: 2, max: 80 },
] as const;

function ServiceDetailsFields({ service, onChange }: {
  service: ServiceDetails;
  onChange: (patch: Partial<ServiceDetails>) => void;
}) {
  const fieldClass = "mt-2 block w-full rounded-lg border border-glass bg-white/5 px-3 py-2 text-platinum";
  return <div className="space-y-5 border-t border-glass pt-5">
    <div>
      <h3 className="font-semibold">Service details</h3>
      <p className="mt-1 text-sm text-slate-muted">Optional. Enter one item per line.</p>
    </div>
    {serviceListFields.map(({ key, label }) => (
      <label key={key} className="block text-sm text-slate-muted">
        {label}
        <textarea rows={3} value={service[key].join("\n")} onChange={(event) => onChange({ [key]: event.target.value.split("\n") })} className={fieldClass} />
      </label>
    ))}
    <div>
      <h3 className="font-semibold">Search engine details</h3>
      <p className="mt-1 text-sm text-slate-muted">Optional. Defaults to the service title and short description.</p>
    </div>
    <label className="block text-sm text-slate-muted">
      SEO title
      <input maxLength={160} value={service.metaTitle ?? ""} onChange={(event) => onChange({ metaTitle: event.target.value })} className={fieldClass} />
    </label>
    <label className="block text-sm text-slate-muted">
      SEO description
      <textarea rows={2} maxLength={320} value={service.metaDescription ?? ""} onChange={(event) => onChange({ metaDescription: event.target.value })} className={fieldClass} />
    </label>
  </div>;
}

function cleanServiceLists(service: Pick<Service, ServiceListField>) {
  return {
    problemsSolved: service.problemsSolved.map((item) => item.trim()).filter(Boolean),
    deliverables: service.deliverables.map((item) => item.trim()).filter(Boolean),
    engagementProcess: service.engagementProcess.map((item) => item.trim()).filter(Boolean),
  };
}

type ServiceRequest =
  | { operation: "create"; service: typeof emptyService & { isPublished: boolean } }
  | { operation: "update"; service: Service }
  | { operation: "delete"; id: string };

type SaveFeedback = { status: "saving" | "success" | "error"; message: string };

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
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [message, setMessage] = useState("");
  const [createMessage, setCreateMessage] = useState("");
  const [saveFeedback, setSaveFeedback] = useState<Partial<Record<string, SaveFeedback>>>({});
  const [publishedSlug, setPublishedSlug] = useState<string | null>(null);
  const [pending, setPending] = useState<"draft" | "publish" | "update" | "delete" | null>(null);
  const busy = pending !== null;
  const [serviceToDelete, setServiceToDelete] = useState<Service | null>(null);
  const [deleteError, setDeleteError] = useState("");
  const dialogRef = useRef<HTMLDialogElement>(null);
  const suggestedSlug = newService.title.normalize("NFKD").replace(/\p{Mark}/gu, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");

  useEffect(() => {
    const dialog = dialogRef.current;
    if (serviceToDelete && dialog && !dialog.open) dialog.showModal();
  }, [serviceToDelete]);

  const save = async (service: Service) => {
    setPending("update");
    setSaveFeedback((current) => ({ ...current, [service.id]: { status: "saving", message: "Saving service…" } }));
    try {
      const result = await requestService({ operation: "update", service: { ...service, ...cleanServiceLists(service) } });
      setSaveFeedback((current) => ({
        ...current,
        [service.id]: result.success
          ? { status: "success", message: "Saved successfully." }
          : { status: "error", message: result.message },
      }));
    } catch {
      setSaveFeedback((current) => ({
        ...current,
        [service.id]: { status: "error", message: "The editor could not confirm the save. Your edits are still here." },
      }));
    }
    finally { setPending(null); }
  };

  const create = async (isPublished: boolean) => {
    setPublishedSlug(null);
    const slug = newService.slug.trim() || suggestedSlug;
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) {
      setCreateMessage("In Service URL and planning price, enter a slug with lowercase letters, numbers, and single hyphens.");
      return;
    }
    setCreateMessage("");
    setPending(isPublished ? "publish" : "draft");
    try {
      const result = await requestService({ operation: "create", service: { ...newService, ...cleanServiceLists(newService), slug, isPublished } });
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

  function closeDeleteDialog() {
    dialogRef.current?.close();
    setServiceToDelete(null);
    setDeleteError("");
  }

  const remove = async () => {
    if (!serviceToDelete || busy) return;
    setPending("delete");
    setDeleteError("");
    try {
      const result = await requestService({ operation: "delete", id: serviceToDelete.id });
      if (!result.success) {
        setDeleteError(result.message);
        return;
      }
      setRows((current) => current.filter((item) => item.id !== serviceToDelete.id));
      if (publishedSlug === serviceToDelete.slug) setPublishedSlug(null);
      setMessage(result.message);
      closeDeleteDialog();
    } catch { setDeleteError("The editor could not confirm the deletion. Check the service list before retrying."); }
    finally { setPending(null); }
  };

  function update(id: string, patch: Partial<Service>) {
    setRows((current) => current.map((service) => service.id === id ? { ...service, ...patch } : service));
    if (saveFeedback[id]) setSaveFeedback((current) => ({ ...current, [id]: undefined }));
  }

  return <div className="space-y-6">
    <p role="status" aria-live="polite" className="text-sm text-cyan-ai">{message}</p>
    <fieldset disabled={busy} className="space-y-6">
    <button type="button" aria-expanded={showCreateForm} aria-controls="new-service-form" className={showCreateForm ? "btn-secondary" : "btn-primary"} onClick={() => setShowCreateForm((open) => !open)}>
      {!showCreateForm && <Plus aria-hidden="true" className="mr-2 size-4" />}
      {showCreateForm ? "Hide new service form" : "Create new service"}
    </button>
    <div id="new-service-form" hidden={!showCreateForm}>
    {showCreateForm && <form className="glass-panel space-y-5 border-electric/20 p-6" onSubmit={(event) => {
      event.preventDefault();
      const { submitter } = event.nativeEvent as SubmitEvent;
      void create(submitter?.id === "publish-new-service");
    }}>
      <div>
        <h2 className="text-xl font-bold">New service</h2>
        <p className="mt-2 text-sm text-slate-muted">Enter your service details, then save a draft or publish it to Services.</p>
      </div>
      <div className="grid gap-5 md:grid-cols-2">
        {createFields.map(({ key, label, min, max }) => (
          <label key={key} className="text-sm text-slate-muted">
            {label}
            <input autoFocus={key === "title"} required minLength={min} maxLength={max} value={newService[key]} onChange={(event) => setNewService((current) => ({ ...current, [key]: event.target.value }))} className="mt-2 w-full rounded-lg border border-glass bg-white/5 px-3 py-2 text-white outline-none focus:border-electric" />
          </label>
        ))}
      </div>
      <label className="block text-sm text-slate-muted">Full description<textarea required minLength={10} maxLength={4000} value={newService.fullDescription} onChange={(event) => setNewService((current) => ({ ...current, fullDescription: event.target.value }))} rows={4} className="mt-2 w-full rounded-lg border border-glass bg-white/5 px-3 py-2 text-white outline-none focus:border-electric" /></label>
      <ServiceDetailsFields service={newService} onChange={(patch) => setNewService((current) => ({ ...current, ...patch }))} />
      <details className="rounded-xl border border-glass p-4">
        <summary className="cursor-pointer text-sm font-semibold">Service URL and planning price</summary>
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
    </form>}
    </div>

    {rows.map((service) => {
      const feedback = saveFeedback[service.id];
      return (
        <details key={service.id} className="group glass-panel scroll-mt-24">
          <summary className="flex cursor-pointer list-none items-center gap-3 rounded-none p-5 text-left [&::-webkit-details-marker]:hidden">
            <ChevronDown aria-hidden="true" className="size-5 shrink-0 -rotate-90 text-slate-muted transition-transform group-open:rotate-0" />
            <span className="min-w-0 flex-1 break-words font-semibold">{service.title}</span>
            {feedback?.status === "success" && <span className="inline-flex items-center gap-1.5 text-sm text-emerald-300"><Check aria-hidden="true" className="size-4" />Saved</span>}
          </summary>
          <div className="space-y-5 border-t border-glass p-5 sm:p-6">
            {service.slug === "introductory-discovery-call" && <p className="text-sm text-amber-200">Discovery calls are managed under Engagements &amp; Pricing and booking. This historical record is hidden from service listings; its public URL redirects to /book.</p>}
            {Object.hasOwn(serviceAliases, service.slug) && <p className="text-sm text-amber-200">Historical service alias. Hidden from public listings; this URL resolves to /services/{serviceAliases[service.slug]}. Edit that current service for public changes.</p>}
            <p className="text-sm text-slate-muted">{service.isPublished ? "Publication selected: published" : "Publication selected: draft (hidden from the public website)"}. Save changes to apply this setting.</p>
            <div className="grid gap-5 md:grid-cols-2">
              <label className="text-sm text-slate-muted">Title
                <input value={service.title} onChange={(event) => update(service.id, { title: event.target.value })} className="mt-2 w-full rounded-lg border border-glass bg-white/5 px-3 py-2 text-white outline-none focus:border-electric" />
              </label>
              <label className="text-sm text-slate-muted">CTA label
                <input value={service.ctaText} onChange={(event) => update(service.id, { ctaText: event.target.value })} className="mt-2 w-full rounded-lg border border-glass bg-white/5 px-3 py-2 text-white outline-none focus:border-electric" />
              </label>
            </div>
            <label className="block text-sm text-slate-muted">Short description
              <textarea value={service.shortDescription} onChange={(event) => update(service.id, { shortDescription: event.target.value })} rows={3} className="mt-2 w-full rounded-lg border border-glass bg-white/5 px-3 py-2 text-white outline-none focus:border-electric" />
            </label>
            <label className="block text-sm text-slate-muted">Full description
              <textarea value={service.fullDescription} onChange={(event) => update(service.id, { fullDescription: event.target.value })} rows={5} className="mt-2 w-full rounded-lg border border-glass bg-white/5 px-3 py-2 text-white outline-none focus:border-electric" />
            </label>
            <div className="grid gap-5 md:grid-cols-2">
              <label className="text-sm text-slate-muted">Best fit for
                <input value={service.targetAudience} onChange={(event) => update(service.id, { targetAudience: event.target.value })} className="mt-2 w-full rounded-lg border border-glass bg-white/5 px-3 py-2 text-white outline-none focus:border-electric" />
              </label>
              <label className="text-sm text-slate-muted">Planning price
                <input value={service.price ?? ""} onChange={(event) => update(service.id, { price: event.target.value })} className="mt-2 w-full rounded-lg border border-glass bg-white/5 px-3 py-2 text-white outline-none focus:border-electric" />
              </label>
            </div>
            <ServiceDetailsFields service={service} onChange={(patch) => update(service.id, patch)} />
            <div className="flex flex-wrap items-center justify-between gap-4">
              <label className="flex items-center gap-2 text-sm text-slate-muted">
                <input type="checkbox" checked={service.isPublished} onChange={(event) => update(service.id, { isPublished: event.target.checked })} className="accent-electric" /> Published on public site
              </label>
              <div className="flex flex-wrap items-center gap-3">
                <p role="status" className={`text-sm empty:hidden ${feedback?.status === "error" ? "text-red-300" : "text-emerald-300"}`}>{feedback?.message}</p>
                <button type="button" onClick={(event) => {
                  const card = event.currentTarget.closest("details");
                  if (card) {
                    card.open = false;
                    card.querySelector("summary")?.focus();
                  }
                }} className="btn-secondary">Collapse</button>
                <button type="button" onClick={() => setServiceToDelete(service)} className="rounded-full border border-red-400/30 px-5 py-2 text-sm text-red-300">Delete</button>
                <button type="button" onClick={() => save(service)} className="btn-primary">{feedback?.status === "saving" ? "Saving…" : "Save service"}</button>
              </div>
            </div>
          </div>
        </details>
      );
    })}
    </fieldset>
    {serviceToDelete && (
      <dialog
        ref={dialogRef}
        aria-labelledby="service-confirmation-heading"
        aria-describedby="service-confirmation-description"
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
            <h2 id="service-confirmation-heading" className="text-xl font-semibold">Delete service?</h2>
            <p id="service-confirmation-description" className="mt-2 text-sm leading-relaxed text-slate-muted">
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
