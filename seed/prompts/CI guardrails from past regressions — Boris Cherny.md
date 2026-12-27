---
source: https://x.com/bcherny/status/2136639215517786301
author: Boris Cherny (@bcherny)
date: 2026-12-26
posted: 2026-12-26T01:44:20Z
tags: [ai-prompt, ci, lint, guardrails, regressions]
---

# CI guardrails from past regressions — Boris Cherny

Context: Boris Cherny (@bcherny) replying to @viviancromwell (https://x.com/viviancromwell/status/2136634784550093103): "This is awesome! Another version of 1 that I like: 1b. ... Claude struggles to hit 90% but on the Claude Code codebase it hit like 30-40% pretty easily after working overnight."

```
Look at every past bug and regression, and implement the ci checks that would have prevented them. Prefer simple checks like using types and lint rules where possible. Make sure your fixes are robust and won’t quickly regress as the codebase evolves. Hill climb until you find the guardrails that would have prevented 90% of past breakages.
```
