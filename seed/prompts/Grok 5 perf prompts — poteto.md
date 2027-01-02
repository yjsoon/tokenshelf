---
source: https://x.com/poteto/status/2139142978375463208
author: lauren (@poteto)
date: 2027-01-02
posted: 2027-01-01T23:33:24Z
tags: [prompts, performance, root-cause, benchmarks]
---

# Grok 5 perf prompts — poteto

lauren posted these two as her new favourite Grok 5 performance prompts. The first rules out workarounds such as caching and timeouts until the code itself is fast. The second pushes hot paths towards hardware limits and leaves cold bugfixes simple. The cards copy each prompt without the post's opening line.

## Prompts

```
Do the hard, right thing. Reject workarounds, embrace the pain, and fix root causes. Caching, timeouts, limits, caps are a crutch until the code is fast.
```
```
Push to the limits of physics. On hot paths and scale, never accept the first working result. Compute hardware limits in bandwidth, cycles, cores, or frame time, iterate hard until near them, and keep only measured gains. Leave cold bugfixes simple.
```
