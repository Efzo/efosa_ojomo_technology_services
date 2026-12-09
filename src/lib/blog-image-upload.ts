export const blogImageTypes = ["image/png", "image/jpeg", "image/webp", "image/avif", "image/gif"];
export const blogImageMaxBytes = 10 * 1024 * 1024;

export async function siteUploadContentType(file: File) {
  if (blogImageTypes.includes(file.type)) return file.type;
  if (file.type && !["application/octet-stream", "image/jpg", "image/pjpeg", "image/x-png"].includes(file.type)) return null;

  // Screenshot files may reach the picker without a standard MIME type.
  const header = new Uint8Array(await file.slice(0, 8).arrayBuffer());
  if (/\.png$/i.test(file.name) && [137, 80, 78, 71, 13, 10, 26, 10].every((byte, index) => header[index] === byte)) return "image/png";
  if (/\.jpe?g$/i.test(file.name) && header[0] === 255 && header[1] === 216 && header[2] === 255) return "image/jpeg";
  return null;
}

export function blogImagePathAllowed(pathname: string, userId: string) {
  const prefix = `media/blog/${userId}/`;
  return pathname.startsWith(prefix) && /^[a-f0-9-]{36}\/[a-zA-Z0-9._-]{1,200}$/.test(pathname.slice(prefix.length));
}
export async function readUploadResponse(response: Response) {
  const text = await response.text();
  let result;
  try { result = JSON.parse(text); } catch {
    if (response.status === 413) throw new Error("The upload request was too large. Try one smaller image at a time.");
    if (response.status === 401) throw new Error("Your session has expired. Sign in again before uploading.");
    throw new Error("The upload service did not respond correctly. Please try again; your article text is unchanged.");
  }
  if (!result || typeof result !== "object" || Array.isArray(result)) throw new Error("The upload service returned an unexpected response. Please try again.");
  if (!response.ok) throw new Error(typeof result?.message === "string" ? result.message : "The image could not be uploaded. Please try again.");
  return result;
}
