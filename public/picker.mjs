// Match the library's relative ratings. No account data or model call needed.
export const budgets = [
  { name: 'are running low', levels: [1, 2] },
  { name: 'are half gone', levels: [3] },
  { name: 'reset tomorrow', levels: [4, 5] },
]

export function candidates(bySlug, goals, budget) {
  // A prompt can serve two goals. Give it just one place in the shuffle.
  const slugs = new Set(goals.flatMap((goal) => goal.picks))
  return [...slugs].map((slug) => bySlug[slug])
    .filter((p) => p && (!budget || budget.levels.includes(p.damage.level)))
}

// A guided choice starts with the editor's first match. Surprise me shuffles from the start.
export function makePicker(choices, { guided = false, random = Math.random } = {}) {
  if (choices.length < 2) return () => choices[0]
  let remaining = []
  let previous
  return () => {
    if (!remaining.length) remaining = [...choices]
    // Don't repeat the last prompt at the start of the next round.
    const available = remaining.filter((p) => p !== previous)
    const index = guided && !previous ? 0 : Math.floor(random() * available.length)
    previous = available[index]
    remaining.splice(remaining.indexOf(previous), 1)
    return previous
  }
}
