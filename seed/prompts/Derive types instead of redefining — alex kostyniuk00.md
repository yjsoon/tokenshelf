---
source: https://x.com/kostyniuk00/status/2137129226398470184
author: alex (@kostyniuk00)
date: 2026-12-27
posted: 2026-12-27T10:11:28Z
tags: [ai-prompt, typescript, types, refactor, single-source-of-truth]
---

# Derive types instead of redefining — alex (@kostyniuk00)

Context: posted as "prompt of the day". It quotes his earlier prompt of the day about auditing old-browser workarounds, which isn't saved here.

```
find all places in the codebase where we unnecessarily redefine types instead of deriving them from existing ones by extending, narrowing, picking or omitting properties. aim for a single source of truth without introducing unnecessary coupling between types.
```
