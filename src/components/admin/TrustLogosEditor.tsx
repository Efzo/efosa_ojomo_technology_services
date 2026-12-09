"use client";

import { useRef, useState } from "react";
import SiteImagePicker, { appearanceInput, saveSiteAppearance } from "@/components/admin/SiteImagePicker";
import { companyLogosSchema, type CompanyLogo, type SiteImageAsset } from "@/lib/site-appearance";

export default function TrustLogosEditor({ logos, assets, canEdit }: { logos: CompanyLogo[]; assets: SiteImageAsset[]; canEdit: boolean }) {
  const [rows, setRows] = useState(() => logos.map((logo, id) => ({ ...logo, id })));
  const nextId = useRef(logos.length);
  const [saving, setSaving] = useState(false);
  const [uploads, setUploads] = useState<number[]>([]);
  const [message, setMessage] = useState("");
  const disabled = !canEdit || saving || uploads.length > 0;

  function update(id: number, changes: Partial<CompanyLogo>) {
    setRows((current) => current.map((row) => row.id === id ? { ...row, ...changes } : row));
    setMessage("");
  }
  async function save() {
    const parsed = companyLogosSchema.safeParse(rows);
    if (!parsed.success) { setMessage("Choose a valid image for every company logo."); return; }
    setSaving(true);
    setMessage("");
    try { setMessage(await saveSiteAppearance("logos", parsed.data)); }
    catch (error) { setMessage(error instanceof Error ? error.message : "The logos could not be saved."); }
    finally { setSaving(false); }
  }

  return <div className="glass-panel space-y-4 p-5">
    {rows.length === 0 && <p className="text-sm text-slate-muted">Add a logo to display the company logo strip on the homepage.</p>}
    {rows.map((row, index) => <details key={row.id} open={row.id >= logos.length || undefined} className="rounded-lg border border-glass p-4">
      <summary className="cursor-pointer font-medium">{row.name || `Company logo ${index + 1}`}</summary>
      <div className="mt-4 space-y-4">
        <label className="block text-sm">Company name (optional)<input className={appearanceInput} maxLength={120} value={row.name} disabled={disabled} onChange={(event) => update(row.id, { name: event.target.value })} /></label>
        <SiteImagePicker logo url={row.logoUrl} alt={row.alt} assets={assets} disabled={disabled} onBusy={(busy) => setUploads((current) => busy ? [...current, row.id] : current.filter((id) => id !== row.id))} onChange={(logoUrl, alt) => update(row.id, { logoUrl, alt })} />
        <button type="button" className="btn-secondary" disabled={disabled} onClick={() => { setRows((current) => current.filter((item) => item.id !== row.id)); setMessage(""); }}>Remove logo</button>
      </div>
    </details>)}
    <div className="flex flex-wrap gap-3">
      <button type="button" className="btn-secondary" disabled={disabled || rows.length >= 30} onClick={() => { const id = nextId.current++; setRows((current) => [...current, { id, name: "", logoUrl: "", alt: "" }]); setMessage(""); }}>Add company logo</button>
      <button type="button" className="btn-primary" disabled={disabled} onClick={save}>{saving ? "Saving…" : "Save company logos"}</button>
    </div>
    {message && <p role="status" className="text-sm text-cyan-ai">{message}</p>}
  </div>;
}
