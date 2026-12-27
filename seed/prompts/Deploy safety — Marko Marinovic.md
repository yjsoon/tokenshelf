---
source: https://x.com/markomarinovic/status/2136861596882231364
author: Marko Marinovic (@markomarinovic)
date: 2026-12-27
posted: 2026-12-26T16:28:00Z
tags: [ai-prompt, migrations, deploys, ci, audit]
---

# Deploy safety — Marko Marinovic

Context: prompt 4 of 6 in Marko Marinovic's quote of Theo's Codex prompt thread (https://x.com/theo/status/2136636796620476845): "6 prompts I'd add:". His closing instruction for all six: "Run all 6 read-only before changing any code. Then give every finding to a second agent whose only job is to prove it can't happen."

```
For our last 20 migrations and API changes, assume old and new code run side by side for an hour, then we roll back.

What breaks? Check locks on big tables, dropped or renamed columns, queued jobs with the old payload, and old clients. List the patterns we should turn into a CI check.
```
