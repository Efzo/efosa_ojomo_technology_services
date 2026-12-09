"use client";

import { useState } from "react";
import ImageFramingEditor from "@/components/admin/ImageFramingEditor";
import SiteImagePicker, { appearanceInput, saveSiteAppearance } from "@/components/admin/SiteImagePicker";
import { pageImagePlacements, pageImagesSchema, siteImageUrl, type PageImage, type PageImagePlacement, type PageImages, type SiteImageAsset } from "@/lib/site-appearance";

const emptyImage: PageImage = { url: "", alt: "", placement: "split" };
const placements = Object.keys(pageImagePlacements) as PageImagePlacement[];

function changed(selected?: PageImage, saved?: PageImage) {
  if (!selected?.url.trim()) return Boolean(saved?.url);
  return selected.url.trim() !== saved?.url || selected.alt.trim() !== saved.alt || selected.placement !== saved.placement
    || JSON.stringify(selected.framing?.desktop) !== JSON.stringify(saved.framing?.desktop)
    || JSON.stringify(selected.framing?.mobile) !== JSON.stringify(saved.framing?.mobile);
}

export default function PageImagesEditor({ images, assets, canEdit }: { images: PageImages; assets: SiteImageAsset[]; canEdit: boolean }) {
  const [entries, setEntries] = useState(images);
  const [published, setPublished] = useState(images);
  const [saving, setSaving] = useState(false);
  const [uploads, setUploads] = useState<PageImagePlacement[]>([]);
  const [feedback, setFeedback] = useState<{ text: string; error: boolean } | null>(null);
  const disabled = !canEdit || saving || uploads.length > 0;
  const changedPlacements = placements.filter((key) => changed(entries[key], published[key]));

  function update(key: PageImagePlacement, changes: Partial<PageImage>) {
    setEntries((current) => ({ ...current, [key]: { ...(current[key] ?? emptyImage), ...changes } }));
    setFeedback(null);
  }

  async function save() {
    const selected = Object.fromEntries(Object.entries(entries).filter(([, image]) => image?.url.trim()));
    const parsed = pageImagesSchema.safeParse(selected);
    if (!parsed.success) {
      const key = parsed.error.issues[0]?.path[0] as PageImagePlacement | undefined;
      setFeedback({ text: key && pageImagePlacements[key] ? `Check the image selected for ${pageImagePlacements[key].label}.` : "Check the image URLs before saving.", error: true });
      return;
    }
    setSaving(true);
    setFeedback(null);
    try {
      await saveSiteAppearance("images", parsed.data);
      setPublished(parsed.data);
      setEntries(parsed.data);
      const labels = changedPlacements.map((key) => pageImagePlacements[key].label);
      setFeedback({ text: `Page images saved for ${new Intl.ListFormat("en").format(labels)}.`, error: false });
    } catch (error) {
      setFeedback({ text: error instanceof Error ? error.message : "The page images could not be saved.", error: true });
    } finally {
      setSaving(false);
    }
  }

  return <div className="glass-panel space-y-4 p-5">
    {placements.map((key) => {
      const image = entries[key] ?? emptyImage;
      const placement = pageImagePlacements[key];
      const status = uploads.includes(key) ? "Uploading…" : changedPlacements.includes(key) ? "Unsaved change" : published[key]?.url ? "Saved image" : "No custom image";
      return <details key={key} className="rounded-lg border border-glass p-4">
        <summary className="cursor-pointer font-medium">{placement.label}<span className="ml-3 text-sm font-normal text-slate-muted">{status}</span></summary>
        <div className="mt-4 space-y-4">
          <SiteImagePicker url={image.url} alt={image.alt} assets={assets} disabled={disabled} onBusy={(busy) => setUploads((current) => busy ? [...current, key] : current.filter((item) => item !== key))} onChange={(url, alt) => update(key, { url, alt, framing: url === image.url ? image.framing : undefined })} />
          <label className="block text-sm">Image description<input className={appearanceInput} maxLength={300} value={image.alt} disabled={disabled} onChange={(event) => update(key, { alt: event.target.value })} /></label>
          {!("fixed" in placement) && <label className="block text-sm">Placement<select className={appearanceInput} disabled={disabled} value={image.placement} onChange={(event) => update(key, { placement: event.target.value === "background" ? "background" : "split" })}><option value="split">Beside the heading</option><option value="background">Behind the heading</option></select></label>}
          {siteImageUrl.safeParse(image.url).success && <ImageFramingEditor image={{ ...image, url: image.url.trim() }} pageImage={key} disabled={disabled} onChange={(framing) => update(key, { framing })} />}
          <div className="flex flex-wrap items-center gap-4">
            {image.url && <button type="button" className="btn-secondary" disabled={disabled} onClick={() => update(key, emptyImage)}>Remove page image</button>}
            <a href={placement.href} target="_blank" rel="noopener" className="text-sm text-cyan-ai underline">View public page</a>
          </div>
        </div>
      </details>;
    })}
    <button type="button" className="btn-primary" disabled={disabled || !changedPlacements.length} onClick={save}>{saving ? "Saving…" : "Save page images"}</button>
    {feedback && <p role={feedback.error ? "alert" : "status"} className={feedback.error ? "text-sm text-red-300" : "text-sm text-cyan-ai"}>{feedback.text}</p>}
  </div>;
}
