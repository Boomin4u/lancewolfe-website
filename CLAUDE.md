# Lance Wolfe website

Static personal site (React + vinext, prerendered to `dist/client`). See `README.md` for content locations and `DEPLOYMENT.md` for the release flow.

## Commands

- `npm ci`: install (Node 22.13 or newer)
- `npm run dev`: local server at http://localhost:3000
- `npm run lint`, `npm run typecheck`, `npm test`: the same checks CI runs; `npm test` builds, prerenders and tests the export

## Rules

- Merging to `main` publishes the live site. Work on a branch and open a pull request.
- Never edit the `deploy` branch by hand; the deploy workflow overwrites it.
- The repository is public. Do not commit private documents, contact lists or credentials.
- A new route must also be added to `scripts/prerender-static-pages.mjs`, `public/sitemap.xml` and the export checks in `.github/workflows/deploy-static.yml`.
- When removing a page or asset, check that the live host stops serving it; it can retain deleted files.
