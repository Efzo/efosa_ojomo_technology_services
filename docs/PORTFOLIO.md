# Portfolio & Live Demos

The public page at `/portfolio` lists projects visitors can open as live demos. Edit it in Admin → Website Content → Portfolio & Live Demos (`/admin/portfolio`).

## What each project has

- Project name and optional category label
- Short description (10 to 600 characters)
- Live demo URL (required, HTTPS)
- Source code URL (optional, HTTPS)
- Tech & tags (comma-separated, up to 12)
- Linked case study (optional): the "Read case study" link shows only while that case study is published
- Screenshot (optional): upload one, or paste an HTTPS image URL; alt text is required when an image is set
- Visible publicly: hidden projects stay in the admin but not on the site
- Order: use the arrows in the editor; the public page follows the same order

Click **Save portfolio** to apply all changes at once. Removing a project takes effect on save.

## Storage and setup

Projects are saved as one JSON list in the existing `SiteSetting` table under the key `portfolio.projects`, the same way testimonials are stored. No new table, migration, or environment variable is needed. Screenshot uploads use the existing Vercel Blob setup (`BLOB_READ_WRITE_TOKEN`).

Until the first save, the page shows the two starter projects defined in `src/lib/portfolio.ts` (Citewise and Forma). Once saved, the stored list is used, even if it is empty.

The page headline, introduction, link labels, and empty-state message are edited under Website Pages → Portfolio Page Intro.

Only OWNER and EDITOR admins can save. Saves are recorded in Change History as `portfolio.updated`.
