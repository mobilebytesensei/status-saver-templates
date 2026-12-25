# Status Saver — Template Catalogue

Free, versioned, **no-PII** JSON catalogue for the Status Saver app's Daily-status maker.
Served statically via GitHub Pages; the app fetches `v1/manifest.json`, parses it, and syncs
the cards into its local store. Grow the collection by appending to `v1/manifest.json` (or
publishing `v2/` for a schema change) and pushing — the app picks it up on next refresh.

Schema: `{ schema, version, count, cards: [{ id, category, languageTag, gradient, quote, premium?, validOn? }] }`
