// HTTP headers must be ASCII. Filenames can contain other characters, e.g. the
// narrow no-break space macOS puts before "AM"/"PM" in screenshot names, so the
// plain filename gets an ASCII fallback and the exact name goes in filename*.
export function contentDisposition(type: "inline" | "attachment", filename: string) {
  const fallback = filename.replace(/[^a-zA-Z0-9._ -]/g, "_") || "file";
  const encoded = encodeURIComponent(filename).replace(/['()*]/g, (char) => `%${char.charCodeAt(0).toString(16).toUpperCase()}`);
  return `${type}; filename="${fallback}"; filename*=UTF-8''${encoded}`;
}
