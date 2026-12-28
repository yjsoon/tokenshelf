# Token Shelf

A library of agent prompts. `seed/prompts/` holds the raw source notes (verbatim prompts, author/source frontmatter).

JRR Token is the black cat. His colours come from the [logo library](https://logos.tk.sg/styles.css). On a first visit he introduces a real prompt, then helps pick one based on what you want to do and how many tokens you have left. You can skip or replay the intro. Shared prompt links go straight to the prompt. With reduced motion on, the intro waits for you to start it and advances by click.

The picker runs in the browser. It never reads an account balance, calls a model or runs a prompt. The ratings estimate relative effort. Actual usage depends on the model, the project and the work the agent does.

In the [glossary](https://tokenshelf.tk.sg/glossary), try five questions on a topic or mix them up. Each answer explains the choice and links to a prompt. Search for a term, definition, prompt title or author, then select **Study** to turn the results into flashcards. **Ask again** sets a card aside for another pass. The browser’s Back button restores your place in the quiz after reading a prompt. The only preference stored between visits is whether the intro has played.

Collected by [@yjsoon](https://x.com/yjsoon) at [Tinkercademy](https://tinkercademy.com/). [Explore our AI courses](https://tinkercademy.com/courses-all/?domain=ai-engineering).

## How to contribute

[Suggest a prompt or a glossary term on GitHub](https://github.com/yjsoon/tokenshelf/issues/new). For prompts, link to the original post, credit the author and tell us what the prompt helped you do. For terms, include the sentence where you saw the word and a proposed definition if you have one.

Pull requests are welcome. For a new prompt, keep the original wording and source in `seed/prompts/`, then add the selection and title in `build.mjs`. For a new word, choose a topic in `terms.json` and explain it in plain English. The build finds an example in the prompts. Check the quote in the glossary and, if needed, choose a better source in `glossary.mjs` or add a separate example there when the term has no match.

Quiz questions live in `seed/quiz.json`. Write a short scenario (`clue`), two terms from the glossary (`answer` and `other`), an explanation (`why`) and a related prompt slug (`prompt`). The answer sets the topic. Keep at least five questions per topic and open with a familiar example from everyday software.

Use Node 22.12+ and `npm ci`. Run `npm test` to build and check the library, then `npx wrangler dev --local` to preview it. Rebuild after edits with `npm run build`.

## Adding recommendations

- Put JRR’s explanation in `seed/notes.json`, keyed by the prompt’s slug. Give a concrete example or a reason to choose it. Copy always uses the original prompt, including any attached rules.
- To recommend a prompt, add its slug to the relevant task in `seed/picks.json`. The first entry matching the budget is JRR’s first choice. Keep at least two options per task and budget.
- `public/picker.mjs` maps the three budgets to ratings 1–2, 3 and 4–5. “Pick another” stays within the current choices. “Surprise me” shuffles all recommended prompts, counting each once even if it fits two tasks.

## Maintaining the library

`build.mjs` selects notes, assigns titles and categories, and extracts the original text. Add definitions in `terms.json`. `npm test` fails when a card repeats another, by wording or by its title's subject phrase. `npm run repeats -- "<title>"` shows a card's 0–1 repeat score and closest card. To keep a flagged pair, add it to `seed/repeats.json` with a reason. A card that scores 0.4 or more links to its closest card as "Similar to", or "Near copy of" over 0.75; kept pairs still count there. Add model releases, each with a source, in `models.json`; cards use them to show which models were current when a prompt was posted. Only `dist/` is public. Notes without a URL link to a screenshot or a plain-text excerpt.

`npm run deploy` rebuilds, tests and publishes Workers Static Assets to https://tokenshelf.tk.sg using Wrangler's `CLOUDFLARE_API_TOKEN`. `worker.mjs` serves those assets and permanently redirects the old https://tokensink.tk.sg links to the same path, so keep both domains on the Worker. Check the account and domain before deployment. To revert an update, use `npx wrangler rollback <previous-version-id>` and verify `/` and `/glossary`. There is no earlier version on first launch.
