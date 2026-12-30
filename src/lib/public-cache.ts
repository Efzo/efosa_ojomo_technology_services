import { unstable_cache, revalidatePath, updateTag } from "next/cache";

export const PUBLIC_CONTENT_TAG = "published-content-v1";

/** Cache only request-independent public reads. Keep errors outside the cache so
 * a temporary database outage never replaces a good entry with fallback content.
 * No timed expiry: publishing invalidates the data, even after long inactivity.
 */
// Each deployment reads fresh, so content synced during the build shows at once.
const deploymentRevision = process.env.VERCEL_GIT_COMMIT_SHA ?? process.env.COMMIT_REF ?? "local";

export function publicRead<T>(key: string, read: () => Promise<T>): Promise<T> {
  return unstable_cache(read, [PUBLIC_CONTENT_TAG, deploymentRevision, key], {
    tags: [PUBLIC_CONTENT_TAG],
    revalidate: false,
  })();
}

/** Server Actions expire shared data as well as the affected route. */
export function revalidatePublicPath(path: string, type?: "layout" | "page") {
  updateTag(PUBLIC_CONTENT_TAG);
  revalidatePath(path, type);
}
