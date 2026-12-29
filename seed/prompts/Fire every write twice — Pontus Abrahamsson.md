---
source: https://x.com/pontusab/status/2137539336098959629
author: Pontus Abrahamsson (@pontusab)
date: 2026-12-28
tags: [prompt, idempotency, concurrency, testing]
---

# Fire every write twice

Pontus Abrahamsson posted this as his prompt of the day. The agent builds a test that sends every write endpoint, webhook and job twice at the same millisecond, the way a double-click, a retry or a replayed webhook would, then fixes whatever duplicates or breaks and reports what the test caught.

## Prompt

```
Write a test that fires every write endpoint, webhook, and job in this codebase twice at the exact same millisecond (double-click, retry, webhook replay). Fix everything that duplicates or breaks, then show me what it caught
```
