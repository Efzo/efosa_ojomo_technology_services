"use client";

import { useRef, useState } from "react";
import SiteImagePicker, { appearanceInput, saveSiteAppearance } from "@/components/admin/SiteImagePicker";
import { companyLogosSchema, siteImageUrl, type CompanyLogo, type SiteImageAsset } from "@/lib/site-appearance";

export default function TrustLogosEditor({ logos, assets, canEdit }: { logos: CompanyLogo[]; assets: SiteImageAsset[]; canEdit: boolean }) {
  const [rows, setRows] = useState(() => logos.map((logo, id) => ({ ...logo, id })));
  const nextId = useRef(logos.length);
  const editor = useRef<HTMLDivElement>(null);
  const [saving, setSaving] = useState(false);
  const [uploads, setUploads] = useState<number[]>([]);
  const [feedback, setFeedback] = useState<{ text: string; error: boolean } | null>(null);
  const disabled = !canEdit || saving || uploads.length > 0;

  function update(id: number, changes: Partial<CompanyLogo>) {
    setRows((current) => current.map((row) => row.id === id ? { ...row, ...changes } : row));
    setFeedback(null);
  }
  async function save() {
    const parsed = companyLogosSchema.safeParse(rows);
    if (!parsed.success) {
      const issue = parsed.error.issues[0]?.path[0];
      const firstRow = typeof issue === "number" ? issue : -1;
      const row = rows[firstRow];
      if (row) {
        const details = editor.current?.querySelector<HTMLDetailsElement>(`details[data-logo-row="${row.id}"]`);
        if (details) {
          details.open = true;
          details.querySelector("summary")?.focus();
        }
      }
      setFeedback({
        text: row ? `Check ${row.name.trim() || `company logo ${firstRow + 1}`}. Every entry needs a valid image before it can be saved.` : "Check the company logo entries before saving.",
        error: true,
      });
      return;
    }
    setSaving(true);
    setFeedback(null);
    try { setFeedback({ text: await saveSiteAppearance("logos", parsed.data), error: false }); }
    catch (error) { setFeedback({ text: error instanceof Error ? error.message : "The logos could not be saved.", error: true }); }
    finally { setSaving(false); }
  }

  return <div ref={editor} className="glass-panel space-y-4 p-5">
    {rows.length === 0 && <p className="text-sm text-slate-muted">Add a logo to display the company logo strip on the homepage.</p>}
    {rows.map((row, index) => {
      const hasImage = siteImageUrl.safeParse(row.logoUrl).success;
      return <details key={row.id} data-logo-row={row.id} open={row.id >= logos.length || undefined} className="rounded-lg border border-glass p-4">
        <summary className="cursor-pointer font-medium">
          {row.name.trim() || `Company logo ${index + 1}`}
          <span className={`ml-3 text-sm font-normal ${hasImage ? "text-slate-muted" : "text-red-300"}`}>{uploads.includes(row.id) ? "Uploading…" : hasImage ? "Image selected" : "Image needed"}</span>
        </summary>
        <div className="mt-4 space-y-4">
          <label className="block text-sm">Company name (optional)<input className={appearanceInput} maxLength={120} value={row.name} disabled={disabled} onChange={(event) => update(row.id, { name: event.target.value })} /></label>
          {!hasImage && <p className="text-sm text-slate-muted">Choose a library image or select a file to upload.</p>}
          <SiteImagePicker logo url={row.logoUrl} alt={row.alt} assets={assets} disabled={disabled} onBusy={(busy) => setUploads((current) => busy ? [...current, row.id] : current.filter((id) => id !== row.id))} onChange={(logoUrl, alt) => update(row.id, { logoUrl, alt })} />
          <button type="button" className="btn-secondary" disabled={disabled} onClick={() => { setRows((current) => current.filter((item) => item.id !== row.id)); setFeedback(null); }}>Remove logo</button>
        </div>
      </details>;
    })}
    <div className="flex flex-wrap gap-3">
      <button type="button" className="btn-secondary" disabled={disabled || rows.length >= 30} onClick={() => { const id = nextId.current++; setRows((current) => [...current, { id, name: "", logoUrl: "", alt: "" }]); setFeedback(null); }}>Add company logo</button>
      <button type="button" className="btn-primary" disabled={disabled} onClick={save}>{saving ? "Saving…" : "Save company logos"}</button>
    </div>
    {feedback && <p role={feedback.error ? "alert" : "status"} className={feedback.error ? "text-sm text-red-300" : "text-sm text-cyan-ai"}>{feedback.text}</p>}
  </div>;
}
