"use client";

import { useState } from "react";
import SiteImagePicker, { appearanceInput, saveSiteAppearance } from "@/components/admin/SiteImagePicker";
import { pageImagePlacementNames, pageImagesSchema, type PageImage, type PageImagePlacement, type PageImages, type SiteImageAsset } from "@/lib/site-appearance";

const emptyImage: PageImage = { url: "", alt: "", placement: "split" };

export default function PageImagesEditor({ images, assets, canEdit }: { images: PageImages; assets: SiteImageAsset[]; canEdit: boolean }) {
  const [entries, setEntries] = useState(images);
  const [saving, setSaving] = useState(false);
  const [uploads, setUploads] = useState<PageImagePlacement[]>([]);
  const [message, setMessage] = useState("");
  const disabled = !canEdit || saving || uploads.length > 0;

  function update(key: PageImagePlacement, changes: Partial<PageImage>) {
    setEntries((current) => ({ ...current, [key]: { ...(current[key] ?? emptyImage), ...changes } }));
    setMessage("");
  }
  async function save() {
    const selected = Object.fromEntries(Object.entries(entries).filter(([, image]) => image?.url.trim()));
    const parsed = pageImagesSchema.safeParse(selected);
    if (!parsed.success) { setMessage("Check the image URLs before saving."); return; }
    setSaving(true);
    setMessage("");
    try { setMessage(await saveSiteAppearance("images", parsed.data)); }
    catch (error) { setMessage(error instanceof Error ? error.message : "The page images could not be saved."); }
    finally { setSaving(false); }
  }

  return <div className="glass-panel space-y-4 p-5">
    {(Object.keys(pageImagePlacementNames) as PageImagePlacement[]).map((key) => {
      const image = entries[key] ?? emptyImage;
      return <details key={key} className="rounded-lg border border-glass p-4">
        <summary className="cursor-pointer font-medium">{pageImagePlacementNames[key]}{image.url && <span className="ml-3 text-sm font-normal text-slate-muted">Image selected</span>}</summary>
        <div className="mt-4 space-y-4">
          <SiteImagePicker url={image.url} alt={image.alt} assets={assets} disabled={disabled} onBusy={(busy) => setUploads((current) => busy ? [...current, key] : current.filter((item) => item !== key))} onChange={(url, alt) => update(key, { url, alt })} />
          <label className="block text-sm">Image description<input className={appearanceInput} maxLength={300} value={image.alt} disabled={disabled} onChange={(event) => update(key, { alt: event.target.value })} /></label>
          <label className="block text-sm">Placement<select className={appearanceInput} disabled={disabled} value={image.placement} onChange={(event) => update(key, { placement: event.target.value === "background" ? "background" : "split" })}><option value="split">Beside the heading</option><option value="background">Behind the heading</option></select></label>
          {image.url && <button type="button" className="btn-secondary" disabled={disabled} onClick={() => update(key, emptyImage)}>Remove page image</button>}
        </div>
      </details>;
    })}
    <button type="button" className="btn-primary" disabled={disabled} onClick={save}>{saving ? "Saving…" : "Save page images"}</button>
    {message && <p role="status" className="text-sm text-cyan-ai">{message}</p>}
  </div>;
}
