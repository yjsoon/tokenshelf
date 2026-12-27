---
source: https://x.com/markomarinovic/status/2136861596882231364
author: Marko Marinovic (@markomarinovic)
date: 2026-12-27
posted: 2026-12-26T16:28:00Z
tags: [ai-prompt, distributed-systems, failure-modes, audit]
---

# Half-finished work — Marko Marinovic

Context: prompt 3 of 6 in Marko Marinovic's quote of Theo's Codex prompt thread (https://x.com/theo/status/2136636796620476845): "6 prompts I'd add:". His closing instruction for all six: "Run all 6 read-only before changing any code. Then give every finding to a second agent whose only job is to prove it can't happen."

```
Find every operation that changes more than one system: database, queue, payment provider, email, cache.

For each gap between steps, assume the process dies there. What state are we left in, who notices, and how does it recover? Flag every case where the answer is "nobody" or "manually".
```
