"use client";

import { useRef, useState } from "react";
import { getSession } from "next-auth/react";
import { upload } from "@vercel/blob/client";
import { blogImageMaxBytes, blogImageTypes, siteUploadContentType, readUploadResponse } from "@/lib/blog-image-upload";
import type { BlogOptions } from "@/lib/blog-options";

type ArticleImage = BlogOptions["images"][number];
export default function BlogImageUpload({ label, disabled, onBusy, onUploaded, purpose = "article" }: { label: string; purpose?: "article" | "site" | "logo"; disabled: boolean; onBusy: (busy: boolean) => void; onUploaded: (image: ArticleImage) => void }) {
  const [file, setFile] = useState<File | null>(null);
  const [alt, setAlt] = useState("");
  const [caption, setCaption] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const picker = useRef<HTMLInputElement>(null);
  const staged = useRef<{ file: File; pathname: string } | null>(null);
  const isLogo = purpose === "logo";
  const autoUpload = purpose !== "article";
  const needsDescription = !autoUpload;
  async function send(selected: File | null) {
    if (disabled || busy) return;
    if (!selected || (needsDescription && alt.trim().length < 2)) { setMessage("Choose an image and add a meaningful description first."); return; }
    const description = needsDescription ? alt.trim() : isLogo ? "Company logo" : "Website image";
    setBusy(true); onBusy(true); setMessage("Uploading image…");
    try {
      const contentType = autoUpload ? await siteUploadContentType(selected) : selected.type;
      if (!contentType) throw new Error("Choose a valid PNG, JPG, JPEG, WebP, AVIF, or GIF image.");
      const session = await getSession();
      const userId = (session?.user as { id?: string } | undefined)?.id;
      if (!userId) throw new Error("Your session has expired. Sign in again before uploading.");
      if (staged.current?.file !== selected) {
        const safeName = selected.name.replace(/[^a-zA-Z0-9._-]/g, "-").slice(-140) || "image";
        const blob = await upload(`media/blog/${userId}/${crypto.randomUUID()}/${safeName}`, selected, { access: "private", handleUploadUrl: "/api/admin/media/image-upload", contentType, clientPayload: JSON.stringify({ filename: selected.name.slice(0, 200), alt: description }), onUploadProgress: ({ percentage }) => setMessage(`Uploading image… ${Math.round(percentage)}%`) });
        staged.current = { file: selected, pathname: blob.pathname };
      }
      const result = await readUploadResponse(await fetch("/api/admin/media/image-upload/complete", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ pathname: staged.current.pathname, filename: selected.name.slice(0, 200), alt: description }) }));
      if (!result.asset?.id) throw new Error("The image could not be attached. Please try again.");
      onUploaded({ url: `/api/media/${result.asset.id}`, alt: purpose === "site" ? "" : description, caption: caption.trim() });
      setFile(null); setAlt(""); setCaption(""); staged.current = null;
      if (picker.current) picker.current.value = "";
      setMessage(purpose === "article" ? "Image added. Save the article to keep your changes." : purpose === "site" ? "Image attached. Add an image description, then save page images to publish it." : "Image added. Save your settings to publish it.");
    } catch (error) {
      const text = error instanceof Error ? error.message : "Upload failed. Please try again.";
      setMessage(/Unexpected token|Request Entity|413|too large/i.test(text) ? "The image upload was rejected as too large. Use an image up to 10 MB and try again." : text);
    } finally { setBusy(false); onBusy(false); }
  }
  return <fieldset disabled={disabled || busy} className="space-y-3">
    <label className="block text-sm">{isLogo ? "Choose logo image" : "Choose image"}<input ref={picker} type="file" accept={autoUpload ? [...blogImageTypes, ".png", ".jpg", ".jpeg"].join(",") : blogImageTypes.join(",")} onChange={(event) => {
      const selected = event.target.files?.[0] ?? null; staged.current = null;
      if (selected && ((!autoUpload && !blogImageTypes.includes(selected.type)) || selected.size > blogImageMaxBytes || !selected.size)) { setFile(null); event.target.value = ""; setMessage("Use a non-empty PNG, JPG, JPEG, WebP, AVIF, or GIF, up to 10 MB."); return; }
      setFile(selected);
      setMessage("");
      if (autoUpload && selected) return send(selected);
    }} className="mt-2 block w-full text-sm file:mr-3 file:rounded-lg file:border file:border-glass file:bg-white/10 file:px-3 file:py-2 file:text-white" /></label>
    <p className="text-xs text-slate-muted">{autoUpload ? "PNG, JPG, and JPEG screenshots accepted. WebP, AVIF, and GIF also supported. Up to 10 MB." : "PNG, JPEG, WebP, AVIF, or GIF · Up to 10 MB"}</p>
    {needsDescription && <label className="block text-sm">Image description (alt text)<input value={alt} maxLength={300} onChange={(event) => setAlt(event.target.value)} placeholder="Describe what the image shows" className="mt-2 block w-full rounded-lg border border-glass bg-midnight p-3" /></label>}
    {purpose === "article" && <label className="block text-sm">Caption (optional)<input value={caption} maxLength={500} onChange={(event) => setCaption(event.target.value)} className="mt-2 block w-full rounded-lg border border-glass bg-midnight p-3" /></label>}
    {(!autoUpload || (file && !busy)) && <button type="button" disabled={disabled || busy || !file || (needsDescription && alt.trim().length < 2)} onClick={() => send(file)} className="btn-secondary disabled:opacity-60">{busy ? "Uploading…" : autoUpload ? "Retry upload" : label}</button>}
    {message && <p role="status" aria-live="polite" className="text-sm text-cyan-ai">{message}</p>}
  </fieldset>;
}
