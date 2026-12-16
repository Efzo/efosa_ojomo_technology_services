"use client";

import { useState } from "react";
import { updateSeoSettings } from "@/app/actions/cms";
import type { SeoSettings } from "@/lib/site-settings";

// The footer description is the site-wide SEO description, so saving keeps the title and image unchanged.
export default function FooterDescriptionEditor({ settings, defaultDescription }: { settings: SeoSettings; defaultDescription: string }) {
  const [description, setDescription] = useState(settings.description);
  const [message, setMessage] = useState("");
  const [saving, setSaving] = useState(false);
  const length = description.trim().length;
  async function save() {
    setSaving(true); setMessage("");
    try { const result = await updateSeoSettings({ ...settings, description }); setMessage(result.success ? "Footer description saved. It is now live in the footer and search metadata." : result.message); }
    catch { setMessage("The description could not be saved. Reload the page and try again."); }
    finally { setSaving(false); }
  }
  return <div id="footer-description" className="glass-panel scroll-mt-28 space-y-4 p-6">
    <div>
      <h2 className="text-lg font-semibold text-white">Footer description</h2>
      <p className="mt-1 text-sm text-slate-muted">The short text under your name in the footer. Search engines and link previews use the same text as your site description.</p>
    </div>
    <label className="block text-sm text-slate-muted">Description
      <span className="mt-1 block text-xs">One or two sentences, ideally under 160 characters.</span>
      <textarea value={description} onChange={(event) => setDescription(event.target.value)} rows={3} maxLength={320} className="mt-2 w-full rounded-lg border border-glass bg-white/5 px-3 py-2 text-white outline-none focus:border-electric" />
      <span className={`mt-1 block text-right text-xs ${length > 160 ? "font-semibold text-red-600" : "text-slate-muted"}`}>{length} / 160 recommended</span>
    </label>
    <div className="flex flex-wrap items-center justify-between gap-4">
      <button type="button" className="btn-secondary" onClick={() => setDescription(defaultDescription)}>Use default description</button>
      <button type="button" onClick={save} disabled={saving} className="btn-primary disabled:opacity-60">{saving ? "Saving…" : "Save description"}</button>
    </div>
    {message && <p role="status" aria-live="polite" className="text-sm text-cyan-ai">{message}</p>}
  </div>;
}
