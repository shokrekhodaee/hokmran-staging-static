# Hokmran staging static preview

This repository contains the synthetic-data web preview and a limited Pages Function for the AvalAI test. The core application source remains in the private `shokrekhodaee/hokmran` repository. Secrets are configured only in the hosting environment.

## Provenance

- Source branch: `shokrekhodaee/hokmran` → `deploy/staging-r4g`
- Source commit: `83f26596571a542fb2b801c6ea266fa9f511e9a6`
- Copied build files: `index.html`, `assets/`, `fonts/`; `.nojekyll` and `CNAME` support GitHub Pages.
- The intended production deployment uses Cloudflare Pages Git integration from `main`, with `functions/api/ask.js` for the protected server route. GitHub Pages remains a static fallback and cannot run the API.

## Updating

Build the approved web preview in the private repository, check the JavaScript bundle and UI, then copy only the resulting static files into this repository. Keep source code, secrets, private documents, and backend configuration out of this public repository. Verify the Pages workflow, DNS, HTTPS, and browser behavior after each update.

The preview has no operational registration, email, or private-data access. `/ai.html` supports synthetic-only questions and model selection behind a server-side test access code. The AvalAI key belongs to Hokmran and stays in the server secret. Customer packages will be sold as Omid, an internal service credit. Model usage will debit Omid from an authenticated wallet. Package pricing, checkout, and wallet settlement are future work; no real charging is available in this preview. Never enter real board or company information.
