# Site content file

`content/site-content.json` holds homepage, menu and contact copy that changes through pull requests.

When a production build finishes (`VERCEL_ENV=production` or Netlify `CONTEXT=production`), `scripts/sync-site-content.mjs` writes the file into the site database. It runs once per change to the file: the file's hash is stored under the `content.sync` setting, so later deploys leave admin edits alone until the file changes again.

What it writes:

- **homepage sections (hero, demo, useCases, faq and so on):** merged field by field into the published homepage and the homepage editor's draft. Fields the file leaves out keep their admin values; a list the file gives (such as FAQ items) replaces the stored list.
- **homepage.showAfterHero:** sections to show, each after the one before it in the list (the first after the hero), added only if they're hidden. A section you've moved elsewhere stays where it is.
- **homepage.hideSections:** sections to hide. You can show one again in the admin; it stays shown until the file changes again.
- **pages (about, book, contact, portfolio):** fields merged into the page's published content and its editor draft. Anything the file leaves out, such as the booking link, keeps its admin value.
- **navigation.addFirst:** links added to the front of the saved menu if they're missing.
- **seo.title / seo.description:** the site-wide search title and description (also the footer blurb) and the homepage's search title and description.
- **contact.email:** the public contact email (footer and contact page).

Preview and local builds skip the sync. To run it by hand against a database, use `npm run content:sync -- --force` with `DATABASE_URL` set.

The build needs `DATABASE_URL` in the production build environment. If it's missing, the sync logs a skip and the deploy goes ahead unchanged. If the sync fails, the build fails and the last deployment stays live; nothing is half written, because all writes run in one transaction.
