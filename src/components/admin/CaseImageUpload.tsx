"use client";

import { useRef, useState } from "react";
import { getSession } from "next-auth/react";
import { upload } from "@vercel/blob/client";
import { blogImageMaxBytes, blogImageTypes, readUploadResponse, siteUploadContentType } from "@/lib/blog-image-upload";

// Uploads go straight from the browser to private Blob storage (up to 10 MB),
// bypassing the 4.5 MB serverless request limit, then register as a media asset.
export default function CaseImageUpload({ onUpload, context = "case study", initialAlt = "", disabled = false, onBusyChange }: {
  onUpload: (url: string, alt?: string) => void;
  context?: "case study" | "page";
  initialAlt?: string;
  disabled?: boolean;
  onBusyChange?: (busy: boolean) => void;
}) {
  const [alt, setAlt] = useState(initialAlt);
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const fileInput = useRef<HTMLInputElement>(null);
  const staged = useRef<{ file: File; pathname: string } | null>(null);

  async function send(selected: File | null) {
    if (!selected || busy || disabled) return;
    const description = alt.trim().length >= 2 ? alt.trim() : context === "page" ? "Portrait of Efosa Ojomo" : "Case study screenshot";
    setBusy(true); onBusyChange?.(true); setMessage("Uploading image…");
    try {
      const contentType = await siteUploadContentType(selected);
      if (!contentType) throw new Error("Use a PNG, JPEG, WebP, AVIF, or GIF image.");
      const session = await getSession();
      const userId = (session?.user as { id?: string } | undefined)?.id;
      if (!userId) throw new Error("Your session has expired. Sign in again before uploading.");
      if (staged.current?.file !== selected) {
        const safeName = selected.name.replace(/[^a-zA-Z0-9._-]/g, "-").slice(-140) || "image";
        const blob = await upload(`media/blog/${userId}/${crypto.randomUUID()}/${safeName}`, selected, {
          access: "private", handleUploadUrl: "/api/admin/media/image-upload", contentType,
          clientPayload: JSON.stringify({ filename: selected.name.slice(0, 200), alt: description }),
          onUploadProgress: ({ percentage }) => setMessage(`Uploading image… ${Math.round(percentage)}%`),
        });
        staged.current = { file: selected, pathname: blob.pathname };
      }
      const result = await readUploadResponse(await fetch("/api/admin/media/image-upload/complete", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pathname: staged.current.pathname, filename: selected.name.slice(0, 200), alt: description }),
      }));
      if (!result.asset?.id) throw new Error("The image could not be attached. Please try again.");
      onUpload(`/api/media/${result.asset.id}`, description);
      setFile(null); staged.current = null;
      if (context === "case study") setAlt("");
      if (fileInput.current) fileInput.current.value = "";
      setMessage(context === "page" ? "Uploaded and added to the editor. Use Save & Publish to update the public page." : "Image added below. Click Save on this case study to publish it.");
    } catch (error) {
      const text = error instanceof Error ? error.message : "";
      setMessage(/Request Entity|413|too large/i.test(text) ? "The image is too large. Use an image up to 10 MB." : text || "Upload failed. Please try again.");
    } finally { setBusy(false); onBusyChange?.(false); }
  }

  return <div className="space-y-4 rounded-xl border border-glass p-4">
    <p className="text-sm text-slate-muted">{context === "page" ? "Choose an image to upload it. Images used on a published page become public." : "Choose a screenshot and it uploads right away. You can edit its description and caption after it appears below. Screenshots on a published case study are public."}</p>
    <label className="block text-sm">Image description (alt text){context === "case study" && <span className="ml-2 text-xs text-slate-muted">Optional here</span>}<input value={alt} maxLength={300} disabled={busy || disabled} onChange={(event) => setAlt(event.target.value)} placeholder={context === "page" ? "Describe the person or content shown" : "e.g. Forma book workspace with page citations"} className="mt-2 block w-full rounded border border-glass bg-midnight p-3" /></label>
    <label className="block text-sm">Choose image<input ref={fileInput} type="file" accept={[...blogImageTypes, ".png", ".jpg", ".jpeg"].join(",")} disabled={busy || disabled} className="mt-2 block w-full text-sm file:mr-4 file:rounded-lg file:border file:border-glass file:bg-white/10 file:px-4 file:py-2 file:text-white" onChange={(event) => {
      const selected = event.target.files?.[0] ?? null;
      staged.current = null;
      if (selected && (selected.size > blogImageMaxBytes || !selected.size)) {
        setFile(null); event.target.value = ""; setMessage("Use a PNG, JPEG, WebP, AVIF, or GIF, up to 10 MB."); return;
      }
      setFile(selected);
      return send(selected);
    }} /></label>
    <p className="text-xs text-slate-muted">PNG, JPEG, WebP, AVIF, or GIF · Maximum 10 MB</p>
    {file && !busy && <button type="button" disabled={disabled} className="btn-secondary" onClick={() => send(file)}>Retry upload</button>}
    {message && <p role="status" aria-live="polite" className="text-sm text-cyan-ai">{message}</p>}
  </div>;
}
