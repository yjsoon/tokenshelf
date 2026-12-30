---
source: https://x.com/voxyz_ai/status/2138356949754286327
author: Vox (@voxyz_ai)
date: 2026-12-31
posted: 2026-12-30T19:30:00Z
tags: [prompt, design, ui, ux, performance]
---

# Feel instant, 5 tricks — Vox (voxyz_ai)

From Vox's post "Use these 20 tricks to make your app feel INSTANT", 20 illustrated pages titled "Tricks That Make Apps Feel Fast". Each page ends with a listing to paste into your AI. These five are pages 3, 5, 7, 9 and 18, copied verbatim from the listings. Each heading is Vox's page title, with a straight apostrophe. Isaac's cards already cover two of the other tricks, optimistic UI and skeletons. Each card points readers to the post for the other 15.

## Undo, Don't Ask

Page 3 of 20. Ask your AI for: undo toast.

```
Replace "Are you sure?" on delete and archive. Do it at once and show Undo for 5 seconds. Hide deleted items, and erase only those 30 days later. Still ask if it can't be undone.
```

## Yesterday's Screen First

Page 5 of 20. Ask your AI for: stale-while-revalidate.

```
Save the last data of the main screens on the device, per user. Leave out passwords and payments. On open, show it at once, refresh it without moving the page, and wipe it on log out.
```

## The 0.1-Second Button

Page 7 of 20. Ask your AI for: pressed state.

```
Give every button a pressed state within 100 ms. Buttons that save or send should ignore a second tap until the first is done, show progress after 1 second, and work again if it fails.
```

## Show the Work

Page 9 of 20. Ask your AI for: step-by-step progress.

```
For anything slower than 3 seconds, replace the spinner with the real steps, ticked off as they happen. Show partial results as soon as there are any. Never invent a step.
```

## Nothing Jumps

Page 18 of 20. Ask your AI for: prevent layout shift (CLS).

```
Reserve the space for every picture, video, ad and banner before it loads, on phone and desktop. Keep the layout shift score (CLS) under 0.1 and show me the before and after.
```
