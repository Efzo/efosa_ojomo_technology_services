"use client";

import Image from "next/image";
import BlogImageUpload from "@/components/admin/BlogImageUpload";
import { adminImageSrc, bundledSiteImages, siteImageUrl, type SiteImageAsset } from "@/lib/site-appearance";

export const appearanceInput = "mt-2 block w-full rounded-lg border border-glass bg-midnight p-3";

export async function saveSiteAppearance(section: "logos" | "images", value: unknown): Promise<string> {
  const response = await fetch("/api/admin/site-appearance", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ section, value }),
    signal: AbortSignal.timeout(20_000),
  });
  const result = await response.json().catch(() => null);
  if (!response.ok) throw new Error(result?.message || "The settings could not be saved.");
  return result.message;
}

export default function SiteImagePicker({ url, alt, assets, logo = false, disabled, onBusy, onChange }: {
  url: string; alt: string; assets: SiteImageAsset[]; logo?: boolean; disabled: boolean;
  onBusy: (busy: boolean) => void; onChange: (url: string, alt: string) => void;
}) {
  const choices = [
    ...(logo ? [] : bundledSiteImages),
    ...assets.map((asset) => ({ url: `/api/media/${asset.id}`, name: asset.filename, alt: asset.altText })),
  ];
  const preview = siteImageUrl.safeParse(url);
  return <div className="space-y-4">
    {preview.success && <Image src={adminImageSrc(preview.data)} width={320} height={180} alt={alt || "Selected image"} unoptimized className="h-28 w-auto max-w-full rounded-md border border-glass bg-white object-contain" />}
    <label className="block text-sm">Choose from the image library
      <select disabled={disabled} className={appearanceInput} value={choices.some((item) => item.url === url) ? url : ""} onChange={(event) => {
        const selected = choices.find((item) => item.url === event.target.value);
        if (selected) onChange(selected.url, selected.alt);
      }}>
        <option value="" disabled>Choose an image</option>
        {choices.map((item) => <option key={item.url} value={item.url}>{item.name}</option>)}
      </select>
    </label>
    <details className="rounded-lg border border-glass p-3">
      <summary className="cursor-pointer text-sm font-medium">Upload an image</summary>
      <div className="mt-4"><BlogImageUpload label="Upload and select" purpose={logo ? "logo" : "site"} disabled={disabled} onBusy={onBusy} onUploaded={(image) => onChange(image.url, image.alt)} /></div>
    </details>
    <details>
      <summary className="cursor-pointer text-sm text-slate-muted">Use an image URL</summary>
      <label className="mt-3 block text-sm">Image URL<input className={appearanceInput} disabled={disabled} value={url} maxLength={1600} onChange={(event) => onChange(event.target.value, alt)} /></label>
    </details>
  </div>;
}
