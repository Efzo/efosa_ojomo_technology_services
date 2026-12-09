"use client";

import { useRef, useState, type PointerEvent } from "react";
import SiteImage from "@/components/SiteImage";
import { appearanceInput } from "@/components/admin/SiteImagePicker";
import { adminImageSrc, defaultImageFrame, imageFrameFor, type ImageFrame, type ImageViewport, type PageImage, type PageImagePlacement } from "@/lib/site-appearance";

type Drag = { pointerId: number; x: number; y: number; offsetX: number; offsetY: number; overflowX: number; overflowY: number };

function limitPosition(value: number) {
  return Math.max(0, Math.min(100, Math.round(value)));
}

export default function ImageFramingEditor({ image, pageImage, disabled, onChange }: {
  image: PageImage; pageImage: PageImagePlacement; disabled: boolean; onChange: (framing: PageImage["framing"]) => void;
}) {
  const [viewport, setViewport] = useState<ImageViewport>("desktop");
  const drag = useRef<Drag | null>(null);
  const frame = imageFrameFor(image, viewport, pageImage);
  const isBackground = image.placement === "background";
  const isCropped = frame.mode !== "original";
  const previewAspect = viewport === "mobile" ? "aspect-[4/5]" : "aspect-video";

  function setFrame(changes: Partial<ImageFrame>) {
    onChange({ ...image.framing, [viewport]: { ...frame, ...changes } });
  }

  function startDrag(event: PointerEvent<HTMLDivElement>) {
    if (disabled || !isCropped || event.button !== 0 || drag.current) return;
    const box = event.currentTarget.querySelector<HTMLElement>(".site-image-frame");
    const photo = box?.querySelector("img");
    if (!box || !photo?.naturalWidth || !photo.naturalHeight || !(event.target instanceof Node) || !box.contains(event.target)) return;
    const { width, height } = box.getBoundingClientRect();
    const scale = Math.max(width / photo.naturalWidth, height / photo.naturalHeight) * frame.zoom / 100;
    drag.current = { pointerId: event.pointerId, x: frame.x, y: frame.y, offsetX: event.clientX, offsetY: event.clientY, overflowX: photo.naturalWidth * scale - width, overflowY: photo.naturalHeight * scale - height };
    event.currentTarget.setPointerCapture(event.pointerId);
  }

  function moveDrag(event: PointerEvent<HTMLDivElement>) {
    const start = drag.current;
    if (!start || start.pointerId !== event.pointerId || disabled) return;
    setFrame({
      x: start.overflowX > 1 ? limitPosition(start.x - (event.clientX - start.offsetX) / start.overflowX * 100) : start.x,
      y: start.overflowY > 1 ? limitPosition(start.y - (event.clientY - start.offsetY) / start.overflowY * 100) : start.y,
    });
  }

  const ranges: { key: "size" | "zoom" | "x" | "y"; label: string; min: number; max: number }[] = [];
  if (!isBackground) ranges.push({ key: "size", label: "Display size", min: 40, max: 100 });
  if (isCropped) ranges.push(
    { key: "zoom", label: "Zoom", min: 100, max: 220 },
    { key: "x", label: "Horizontal position", min: 0, max: 100 },
    { key: "y", label: "Vertical position", min: 0, max: 100 },
  );

  return <fieldset disabled={disabled} className="space-y-4 rounded-lg border border-glass p-4">
    <legend className="px-1 font-semibold">Image framing</legend>
    <div className="flex flex-wrap gap-2" role="group" aria-label="Preview size">
      {(["desktop", "mobile"] as const).map((device) => <button key={device} type="button" aria-pressed={viewport === device} onClick={() => setViewport(device)}
        className={viewport === device ? "btn-primary capitalize" : "btn-secondary capitalize"}>{device}</button>)}
    </div>
    <label className="block text-sm">Framing
      <select className={appearanceInput} value={frame.mode} onChange={(event) => setFrame({ mode: event.target.value as ImageFrame["mode"] })}>
        <option value="original">Keep original proportions</option>
        {isBackground ? <option value="cover">Fill background</option> : <>
          <option value="portrait">Portrait crop (4:5)</option>
          <option value="landscape">Landscape crop (4:3)</option>
        </>}
      </select>
    </label>
    {viewport === "mobile" && !image.framing?.mobile && <p className="text-sm text-slate-muted">{pageImage === "home" && !isBackground ? "The full photo is shown on mobile until you choose a crop." : "Mobile uses the desktop framing until you adjust it here."}</p>}
    {isCropped && <p className="text-sm text-slate-muted">Drag the image to position it, or use the position sliders.</p>}
    <div
      data-image-framing-preview={viewport}
      className={`relative mx-auto w-full rounded-lg border border-glass bg-midnight ${viewport === "mobile" ? "max-w-[22rem]" : "max-w-lg"} ${isBackground ? previewAspect : ""} ${isCropped && !disabled ? "touch-none cursor-grab active:cursor-grabbing" : ""}`}
      onPointerDown={startDrag}
      onPointerMove={moveDrag}
      onLostPointerCapture={() => { drag.current = null; }}
    >
      <SiteImage image={{ ...image, url: adminImageSrc(image.url), framing: { desktop: frame, mobile: frame } }} />
    </div>
    {ranges.length > 0 && <div className="grid gap-4 sm:grid-cols-2">
      {ranges.map(({ key, label, min, max }) => <label key={key} className="block text-sm">
        <span className="flex justify-between gap-2">{label}<span>{frame[key]}%</span></span>
        <input type="range" className="mt-2 block w-full" min={min} max={max} value={frame[key]} onChange={(event) => setFrame({ [key]: event.target.valueAsNumber })} />
      </label>)}
    </div>}
    <button type="button" className="btn-secondary capitalize" onClick={() => setFrame(defaultImageFrame(image.placement))}>Reset {viewport} framing</button>
  </fieldset>;
}
