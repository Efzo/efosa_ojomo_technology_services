"use client";

import Link from "next/link";
import { trackEvent } from "@/lib/analytics";
import { FormEvent, useState } from "react";
import { submitInquiry } from "@/app/actions/contact";
import type { ContactBudgetOption, ContactDetails } from "@/lib/site-settings";

import type { ManagedPageContent } from "@/lib/page-content-schema";

type FormValues = {
  name: string;
  email: string;
  company: string;
  website: string;
  service: string;
  challenge: string;
  timeline: string;
  budget: string;
  budgetCustom: string;
  consent: boolean;
};

type ServiceOption = { slug: string; title: string };

const initialValues: FormValues = {
  name: "",
  email: "",
  company: "",
  website: "",
  service: "",
  challenge: "",
  timeline: "immediate",
  budget: "undetermined",
  budgetCustom: "",
  consent: false,
};

const fieldLabels: Record<string, string> = {
  name: "Full name",
  email: "Business email",
  company: "Company name",
  website: "Company website",
  service: "Engagement of interest",
  challenge: "Business challenge",
  timeline: "Expected timeline",
  budget: "Estimated budget",
  consent: "Consent",
};

export default function ContactForm({ budgetOptions, services, initialService, offer, details, content }: { budgetOptions: ContactBudgetOption[]; services: ServiceOption[]; initialService?: string; offer?: string; details?: ContactDetails; content: ManagedPageContent<"contact"> }) {
  const [status, setStatus] = useState<"idle" | "submitting" | "success" | "error">("idle");
  const [message, setMessage] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [values, setValues] = useState<FormValues>({ ...initialValues, service: initialService ?? "", challenge: offer ? `I would like to discuss ${offer}. ` : "" });

  function update<K extends keyof FormValues>(key: K, value: FormValues[K]) {
    setValues((current) => ({ ...current, [key]: value }));
    setFieldErrors((current) => {
      if (!current[key]) return current;
      const next = { ...current };
      delete next[key];
      return next;
    });
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setStatus("submitting");
    setMessage("");
    setFieldErrors({});

    const formData = new FormData();
    formData.set("name", values.name);
    formData.set("email", values.email);
    formData.set("company", values.company);
    formData.set("website", values.website);
    formData.set("service", values.service);
    formData.set("challenge", values.challenge);
    formData.set("timeline", values.timeline);
    formData.set("budget", values.budget === "custom" ? values.budgetCustom : values.budget);
    formData.set("consent", values.consent ? "on" : "");
    formData.set("bot-field", String(new FormData(event.currentTarget).get("bot-field") ?? ""));

    try {
      const result = await submitInquiry(formData);
      if (result.success && !result.message.startsWith("Demo")) trackEvent("generate_lead", { form_name: "consulting_inquiry" });
      setStatus(result.success ? "success" : "error");
      setMessage(result.message);
      setFieldErrors(result.fieldErrors ?? {});
    } catch {
      setStatus("error");
      setMessage("We could not send your inquiry. Your entries are still here—please try again.");
    }
  }

  if (status === "success") {
    return (
      <main className="min-h-screen bg-midnight px-6 pb-20 pt-32 text-platinum">
        <div className="glass-panel mx-auto flex max-w-2xl items-center justify-center p-12 text-center">
          <div>
            <div className="mx-auto mb-6 flex h-20 w-20 items-center justify-center rounded-full border border-electric/30 bg-electric/20 text-3xl text-electric">✓</div>
            <h1 className="mb-4 text-3xl font-bold">{content.successTitle}</h1>
            <p className="mb-10 text-lg text-slate-muted">{message}</p>
            <Link href={content.returnUrl} className="btn-primary inline-block">{content.returnText}</Link>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-midnight px-6 pb-20 pt-32 text-platinum">
      <div className="section-inner">
        <section className="page-intro">
          <h1 className="mb-6 text-4xl font-bold tracking-tight md:text-6xl">{content.title}</h1>
          <p className="mx-auto max-w-2xl text-xl text-slate-muted">{content.description}</p>
          {details?.email && <a className="mt-4 inline-block text-electric" href={`mailto:${details.email}`}>{details.email}</a>}
          {details?.availability && <p className="mt-3 text-slate-muted">{details.availability}</p>}
        </section>

        <div className="grid grid-cols-1 gap-12 lg:grid-cols-3">
          <div className="lg:col-span-2">
            <form onSubmit={handleSubmit} className="space-y-6">
              <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                <label className="space-y-2 text-sm font-medium text-slate-muted">Full Name
                  <input name="name" autoComplete="name" required value={values.name} onChange={(event) => update("name", event.target.value)} className="mt-2 w-full rounded-xl border border-glass bg-white/5 px-4 py-3 text-white outline-none transition-all focus:border-electric" placeholder="Jane Doe" />
                </label>
                <label className="space-y-2 text-sm font-medium text-slate-muted">Business Email
                  <input name="email" type="email" autoComplete="email" required value={values.email} onChange={(event) => update("email", event.target.value)} className="mt-2 w-full rounded-xl border border-glass bg-white/5 px-4 py-3 text-white outline-none transition-all focus:border-electric" placeholder="jane@company.com" />
                </label>
              </div>

              <label className="block space-y-2 text-sm font-medium text-slate-muted">Company Name
                <input name="company" autoComplete="organization" required value={values.company} onChange={(event) => update("company", event.target.value)} className="mt-2 w-full rounded-xl border border-glass bg-white/5 px-4 py-3 text-white outline-none transition-all focus:border-electric" placeholder="Company name" />
              </label>

              <label className="block space-y-2 text-sm font-medium text-slate-muted">Engagement of Interest
                <select name="service" required value={values.service} onChange={(event) => update("service", event.target.value)} className="mt-2 w-full appearance-none rounded-xl border border-glass bg-white/5 px-4 py-3 text-white outline-none transition-all focus:border-electric">
                  <option value="" disabled className="bg-midnight">Select an engagement</option>
                  {services.map((service) => <option key={service.slug} value={service.slug} className="bg-midnight">{service.title}</option>)}
                </select>
                <span className="block text-xs font-normal">The same engagements listed on <Link href="/engagements" className="text-electric underline">Engagements & Pricing</Link>. Not sure which fits? Describe your challenge below.</span>
              </label>

              <label className="block space-y-2 text-sm font-medium text-slate-muted">Business Challenge
                <textarea name="challenge" required minLength={20} rows={4} value={values.challenge} onChange={(event) => update("challenge", event.target.value)} className="mt-2 w-full rounded-xl border border-glass bg-white/5 px-4 py-3 text-white outline-none transition-all focus:border-electric" placeholder="Describe the product, technology, or business challenge you are trying to solve..." />
              </label>

              <div className="absolute -left-[10000px]" aria-hidden="true"><label htmlFor="bot-field">Leave this field empty</label><input id="bot-field" name="bot-field" tabIndex={-1} autoComplete="off" /></div>

              <label className="block space-y-2 text-sm font-medium text-slate-muted">Expected Timeline
                <select name="timeline" required value={values.timeline} onChange={(event) => update("timeline", event.target.value)} className="mt-2 w-full appearance-none rounded-xl border border-glass bg-white/5 px-4 py-3 text-white outline-none transition-all focus:border-electric">
                  <option value="immediate" className="bg-midnight">Immediate (1-4 weeks)</option>
                  <option value="short-term" className="bg-midnight">Short-term (1-3 months)</option>
                  <option value="long-term" className="bg-midnight">Long-term (3+ months)</option>
                </select>
              </label>

              <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                <label className="space-y-2 text-sm font-medium text-slate-muted">Company Website <span className="font-normal">(optional)</span>
                  <input name="website" type="url" inputMode="url" autoComplete="url" value={values.website} onChange={(event) => update("website", event.target.value)} aria-invalid={Boolean(fieldErrors.website)} aria-describedby={fieldErrors.website ? "website-error" : undefined} className={`mt-2 w-full rounded-xl border bg-white/5 px-4 py-3 text-white outline-none transition-all focus:border-electric ${fieldErrors.website ? "border-red-400" : "border-glass"}`} placeholder="https://company.com" />
                  {fieldErrors.website && <span id="website-error" className="block text-xs text-red-300">{fieldErrors.website}</span>}
                </label>
                <label className="space-y-2 text-sm font-medium text-slate-muted">Estimated Budget Range <span className="font-normal">(optional)</span>
                  <select name="budget" value={values.budget} onChange={(event) => update("budget", event.target.value)} className="mt-2 w-full appearance-none rounded-xl border border-glass bg-white/5 px-4 py-3 text-white outline-none transition-all focus:border-electric">
                    {budgetOptions.map((option) => <option key={option.value} value={option.value} className="bg-midnight">{option.label}</option>)}
                    <option value="custom" className="bg-midnight">Other / custom amount</option>
                  </select>
                  {values.budget === "custom" && <input name="budgetCustom" required value={values.budgetCustom} onChange={(event) => update("budgetCustom", event.target.value)} className="mt-3 w-full rounded-xl border border-electric bg-white/5 px-4 py-3 text-white outline-none" placeholder="e.g. $75,000 or an approximate range" />}
                </label>
              </div>

              <label className="flex items-start gap-3 text-sm text-slate-muted"><input name="consent" type="checkbox" required checked={values.consent} onChange={(event) => update("consent", event.target.checked)} className="mt-1 accent-electric" /><span>I consent to being contacted about this inquiry and understand that this form is not an agreement to begin paid work.</span></label>

              <button type="submit" disabled={status === "submitting"} className="btn-primary w-full py-4 text-lg font-bold disabled:opacity-50">{status === "submitting" ? "Sending Inquiry..." : content.submitText}</button>
              {status === "error" && <div role="alert" className="rounded-xl border border-red-400/30 bg-red-400/10 p-4 text-sm text-red-200"><p className="font-medium">{message}</p>{Object.entries(fieldErrors).length > 0 && <ul className="mt-2 list-disc space-y-1 pl-5">{Object.entries(fieldErrors).map(([field, error]) => <li key={field}><span className="font-medium">{fieldLabels[field] ?? field}:</span> {error}</li>)}</ul>}</div>}
            </form>
          </div>

          <div className="space-y-8"><div className="border-t border-glass pt-6 lg:sticky lg:top-28"><h3 className="mb-6 text-xl font-bold">{content.callTitle}</h3><p className="mb-8 text-sm leading-relaxed text-slate-muted">{content.callDescription}</p><Link href={content.callUrl} className="editorial-link mb-5">{content.callText}</Link><div className="border-t border-glass pt-4"><p className="text-xs italic text-slate-muted">{content.note}</p></div></div></div>
        </div>
      </div>
    </main>
  );
}
