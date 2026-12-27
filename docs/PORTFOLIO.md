# Portfolio & Live Demos

The public page at `/portfolio` is the one place for your work: live demos and case studies together. Edit it in Admin → Website Content → Portfolio & Live Demos (`/admin/portfolio`).

`/case-studies` permanently redirects to `/portfolio`, so links already shared keep working. Each case study's full write-up stays at `/case-studies/<slug>` and is still edited under Project Case Studies.

## What the page shows

1. Your visible projects, in the order set in the editor. Each shows its live demo button and, when its linked case study is published, a "Read case study" link.
2. Then every published case study that no visible project links to (for example ClinchDesk, which has no public demo), with a "Read case study" button and no demo button.

A saved menu or footer link to `/case-studies` is shown as Portfolio (`/portfolio`), so the menu keeps one entry for your work.

## What each project has

- Project name and optional category label
- Short description (10 to 600 characters)
- Live demo URL (HTTPS; optional when a case study is linked)
- Source code URL (optional, HTTPS)
- Tech & tags (comma-separated, up to 12)
- Linked case study (optional): the "Read case study" link shows only while that case study is published. Each project needs a live demo, a linked case study, or both
- Screenshot (optional): upload one, or paste an HTTPS image URL; alt text is required when an image is set
- Visible publicly: hidden projects stay in the admin but not on the site
- Order: use the arrows in the editor; the public page follows the same order

Click **Save portfolio** to apply all changes at once. Removing a project takes effect on save.

## Storage and setup

Uploaded screenshots are private files. The public image address (`/api/media/<id>`) serves one only while a saved, visible project uses it; the admin editor previews it through the signed-in admin route. If a screenshot fails to load on the public page, its block is hidden.

Projects are saved as one JSON list in the existing `SiteSetting` table under the key `portfolio.projects`, the same way testimonials are stored. No new table, migration, or environment variable is needed. Screenshot uploads use the existing Vercel Blob setup (`BLOB_READ_WRITE_TOKEN`).

Until the first save, the page shows the two starter projects defined in `src/lib/portfolio.ts` (Citewise and Forma). Once saved, the stored list is used, even if it is empty.

The page headline, introduction, link labels, and empty-state message are edited under Website Pages → Portfolio Page Intro. The old Case Studies Page Intro now opens that editor. The page hero image is the one set for "Portfolio page hero" (formerly the Case Studies page hero).

Only OWNER and EDITOR admins can save. Saves are recorded in Change History as `portfolio.updated`.
