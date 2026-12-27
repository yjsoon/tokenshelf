---
source:
  - https://x.com/poteto/status/2134680206749352047
  - https://x.com/addyosmani/status/2137071457217786299
author: lauren (@poteto), expanded by Addy Osmani (@addyosmani)
date: 2026-12-20
posted: 2026-12-27T06:21:54Z
tags: [ai-prompt, shift-left, guardrails, ci, lint, testing]
---

# Fix this and shift left — Addy Osmani

Context: Addy quotes lauren (@poteto), 20 Dec 2026: "whenever you find yourself correcting your agent, tell it to \"shift left\"". Addy explains: fix the error, then fix the process that let it slip through. Prefer a type or lint rule over a test, and a test over a CLAUDE.md line ("A line in CLAUDE.md is a request. A failing build is a check."). For tricky concurrency, check the design in TLA+ before writing code. Keep CLAUDE.md for what a check can't do, and delete lines once a check covers them. "A check is only a check when you've seen it fail."

Related, not a repeat: [[CI guardrails from past regressions — Boris Cherny]] sweeps all past bugs at once; this one runs per caught error.

```
Fix this and shift left. What could have caught this before I did? Add that, and show me that it fails without your fix.
```
