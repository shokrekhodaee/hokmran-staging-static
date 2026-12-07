# Hokmran staging static preview

This public repository contains only the built, synthetic-data web preview for `staging.r4g.ir`. The application source and backend remain in the private `shokrekhodaee/hokmran` repository.

## Provenance

- Source branch: `shokrekhodaee/hokmran` → `deploy/staging-r4g`
- Source commit: `83f26596571a542fb2b801c6ea266fa9f511e9a6`
- Copied build files: `index.html`, `assets/`, `fonts/`; `.nojekyll` and `CNAME` support GitHub Pages.
- GitHub Pages publishes `main` from the repository root to `staging.r4g.ir`.

## Updating

Build the approved web preview in the private repository, check the JavaScript bundle and UI, then copy only the resulting static files into this repository. Keep source code, secrets, private documents, and backend configuration out of this public repository. Verify the Pages workflow, DNS, HTTPS, and browser behavior after each update.

The preview has no operational registration, email, or private-data access. Never enter real board or company information.
