---
source: https://x.com/markomarinovic/status/2136861596882231364
author: Marko Marinovic (@markomarinovic)
date: 2026-12-27
posted: 2026-12-26T16:28:00Z
tags: [ai-prompt, idempotency, concurrency, audit]
---

# Retries and races — Marko Marinovic

Context: prompt 2 of 6 in Marko Marinovic's quote of Theo's Codex prompt thread (https://x.com/theo/status/2136636796620476845): "6 prompts I'd add:". His closing instruction for all six: "Run all 6 read-only before changing any code. Then give every finding to a second agent whose only job is to prove it can't happen."

```
Assume every request, webhook and job runs twice, and that two copies run at the same moment.

Find every write that would duplicate, overwrite or lose data. Outline the failing test for each before proposing a fix. Prefer database constraints over checks in app code. Rank by damage, not by likelihood.
```
