# Token Shelf

A library of agent prompts. `seed/prompts/` holds the raw source notes (verbatim prompts, author/source frontmatter).

The palette uses the [logo library’s accent and ink](https://logos.tk.sg/styles.css). JRR Token, the black cat, sits on the books in the library and reads one in the glossary. `public/logo-squint.svg` is the icon caught mid-blink, unimpressed.

Use Node 22.12+ and `npm ci`. Run `npm test` to build and check the library, then `npx wrangler dev --local` to preview it. Rebuild after edits.

`build.mjs` selects notes, assigns titles and categories, and extracts the original text. Add definitions in `terms.json`. `npm test` fails when a card repeats another, by wording or by its title's subject phrase. `npm run repeats -- "<title>"` shows a card's 0–1 repeat score and closest card. To keep a flagged pair, add it to `seed/repeats.json` with a reason. A card that scores 0.4 or more links to its closest card as "Similar to", or "Near copy of" over 0.75; kept pairs still count there. Add model releases, each with a source, in `models.json`; cards use them to show which models were current when a prompt was posted. Only `dist/` is public. Notes without a URL link to a screenshot or a plain-text excerpt.

`npm run deploy` rebuilds, tests and publishes Workers Static Assets to https://tokenshelf.tk.sg using Wrangler's `CLOUDFLARE_API_TOKEN`. `worker.mjs` serves those assets and permanently redirects the old https://tokensink.tk.sg links to the same path, so keep both domains on the Worker. Check the account and domain before deployment. To revert an update, use `npx wrangler rollback <previous-version-id>` and verify `/` and `/glossary`. There is no earlier version on first launch.
