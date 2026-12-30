# Site content file

`content/site-content.json` holds homepage, menu and contact copy that changes through pull requests.

When a production build finishes (`VERCEL_ENV=production` or Netlify `CONTEXT=production`), `scripts/sync-site-content.mjs` writes the file into the site database. It runs once per change to the file: the file's hash is stored under the `content.sync` setting, so later deploys leave admin edits alone until the file changes again.

What it writes:

- **homepage.hero / homepage.demo:** merged into the published homepage and the homepage editor's draft. Fields the file leaves out keep their admin values.
- **homepage.showAfterHero:** sections to show right after the hero, added only if they are hidden. A section you've moved elsewhere stays where it is.
- **navigation.addFirst:** links added to the front of the saved menu if they're missing.
- **contact.email:** the public contact email (footer and contact page).

Preview and local builds skip the sync. To run it by hand against a database, use `npm run content:sync -- --force` with `DATABASE_URL` set.

The build needs `DATABASE_URL` in the production build environment. If it's missing, the sync logs a skip and the deploy goes ahead unchanged. If the sync fails, the build fails and the last deployment stays live; nothing is half written, because all writes run in one transaction.
