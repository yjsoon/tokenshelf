---
source: https://x.com/isaacdsign/status/2136887219574939948
author: Isaac (@isaacdsign)
date: 2026-12-29
posted: 2026-12-26T18:09:49Z
tags: [ai-prompt, design, ui, vocabulary]
---

# Design words, 5 prompts — Isaac (isaacdsign)

From Isaac’s X article “50 design words that make AI build what you actually want”. Each term comes with a short explanation and a prompt. These five are copied verbatim without the “Prompt:” label; the heading is Isaac’s term.

## Focus ring

The outline that shows which element is selected when someone moves around with the keyboard. It’s easy to forget, and some people can’t use your product without it.

```
Add a visible focus ring to every button, link and input: 2px, in the brand color, with a 2px gap.
```

## Skeleton

Grey placeholder shapes that match the layout of the content while it's loading. They make the wait feel less abrupt and prevent the page from jumping around when the real content appears.

```
Replace the loading spinner with a skeleton that matches the layout of the list.
```

## Inline validation

Checking a form while people fill it in and showing the message right next to the field, instead of a list of errors at the end.

```
Add inline validation to the form. Check each field when I leave it and show the error right below it.
```

## Optimistic UI

When the interface updates immediately after an action, without waiting for the server to confirm it. For example, you tap Like and the heart fills right away. If something goes wrong, it switches back.

```
Make the like button optimistic. Update the heart and the count right away, and undo it if the request fails.
```

## Scroll reveal

Elements that appear as you scroll down to them, usually with a small fade and a move up.

```
Add a scroll reveal to each section. Fade in and move up 16px, only once. Turn it off for people who prefer reduced motion.
```
