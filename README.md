# Token Shelf

A library of agent prompts. `seed/prompts/` holds the raw source notes (verbatim prompts, author/source frontmatter).

JRR Token is the black cat. His colours come from the [logo library](https://logos.tk.sg/styles.css). On a first visit he introduces a real prompt, then helps pick one based on what you want to do and how many tokens you have left. You can skip or replay the intro. Shared prompt links go straight to the prompt. With reduced motion on, the intro waits for you to start it and advances by click.

The picker runs in the browser. It never reads an account balance, calls a model or runs a prompt. The ratings estimate relative effort. Actual usage depends on the model, the project and the work the agent does. The only preference stored between visits is whether the intro has played.

Use Node 22.12+ and `npm ci`. Run `npm test` to build and check the library, then `npx wrangler dev --local` to preview it. Rebuild after edits.

## Adding recommendations

- Put JRR’s explanation in `seed/notes.json`, keyed by the prompt’s slug. Give a concrete example or a reason to choose it. Copy always uses the original prompt, including any attached rules.
- To recommend a prompt, add its slug to the relevant task in `seed/picks.json`. The first entry matching the budget is JRR’s first choice. Keep at least two options per task and budget.
- `public/picker.mjs` maps the three budgets to ratings 1–2, 3 and 4–5. “Pick another” stays within the current choices. “Surprise me” shuffles all recommended prompts, counting each once even if it fits two tasks.

## Maintaining the library

`build.mjs` selects notes, assigns titles and categories, and extracts the original text. Add definitions in `terms.json`. `npm test` fails when a card repeats another, by wording or by its title's subject phrase. `npm run repeats -- "<title>"` shows a card's 0–1 repeat score and closest card. To keep a flagged pair, add it to `seed/repeats.json` with a reason. A card that scores 0.4 or more links to its closest card as "Similar to", or "Near copy of" over 0.75; kept pairs still count there. Add model releases, each with a source, in `models.json`; cards use them to show which models were current when a prompt was posted. Only `dist/` is public. Notes without a URL link to a screenshot or a plain-text excerpt.

`npm run deploy` rebuilds, tests and publishes Workers Static Assets to https://tokenshelf.tk.sg using Wrangler's `CLOUDFLARE_API_TOKEN`. `worker.mjs` serves those assets and permanently redirects the old https://tokensink.tk.sg links to the same path, so keep both domains on the Worker. Check the account and domain before deployment. To revert an update, use `npx wrangler rollback <previous-version-id>` and verify `/` and `/glossary`. There is no earlier version on first launch.
