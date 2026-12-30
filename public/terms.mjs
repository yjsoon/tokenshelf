// The same anchors work in the dictionary, library search and quiz review.
export function termId(word) {
  if (word === 'hot-path') return 'hot-path-adjective'
  return word.toLowerCase().replaceAll('+', '-plus-').replaceAll('’', '')
    .replace(/\W+/g, '-').replace(/^-|-$/g, '')
}

export const escape = (text) => text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('"', '&quot;')

// Keep the author's wording intact while matching longer phrases before their parts.
// E.g. “property tests”, “dependencies” and “n+1” each get one definition.
export function termMatcher(words) {
  const forms = new Map()
  for (const word of words) {
    const lower = word.toLowerCase()
    forms.set(lower, word)
    if (/[^aeiou]y$/.test(lower)) forms.set(lower.slice(0, -1) + 'ies', word)
    else if (!lower.endsWith('s')) forms.set(lower + 's', word)
  }
  const variants = {
    regex: 'regular expression', regexes: 'regular expression', 'roll back': 'rollback',
    'ralph-loop': 'Ralph loop', 'sub-agent': 'subagent', 'sub-agents': 'subagent',
    refactoring: 'refactor', "astra'd": 'Astra’d', 'hill climbing': 'hill climb', "fitts's law": 'Fitts’s law',
  }
  for (const [form, word] of Object.entries(variants)) if (words.includes(word)) forms.set(form, word)
  // Longer phrases that contain a term in another sense; matching them leaves the text plain.
  for (const phrase of ['log in', 'log out']) if (!forms.has(phrase)) forms.set(phrase, undefined)
  const keys = [...forms.keys()].sort((a, b) => b.length - a.length)
  const pattern = new RegExp('(?<!\\w)(' + keys.map(k => k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|') + ')(?!\\w)', 'gi')
  return {
    lookup: (text) => forms.get(text.toLowerCase()),
    *matches(text) {
      for (const match of text.matchAll(pattern)) {
        if (!forms.get(match[0].toLowerCase())) continue
        yield { word: forms.get(match[0].toLowerCase()), index: match.index, text: match[0] }
      }
    },
  }
}
