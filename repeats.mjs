// Scores how much each card repeats another, from 0 to 1, offline and deterministically.
// A pair's score is the higher of two signals:
// - wording: TF-IDF cosine over content words and adjacent word pairs, which catches reposts and light edits;
// - subject: the share of one card's subject phrase that the other card's text uses. The subject phrase is
//   the word pairs of a card's title that its own text also uses, such as "implicit state machine", and it
//   needs at least two pairs. This catches the same task in new words.
export const threshold = 0.75

const stop = new Set(
  `a an the and or of to in on for with by at from as is are be it its this that these those we our you your
  i my me they their them then than so do does not no if each every any all one into what which who how
  when where there here will would can should could us out up about over only more most just also but have
  has had was were dont im youre find list show make use way get`.split(/\s+/),
)
const words = (text) =>
  (text.toLowerCase().replace(/[’']/g, '').replace(/×/g, 'x').match(/[a-z0-9+]+/g) ?? [])
    .filter((w) => !stop.has(w))
    .map((w) => (w.length < 4 ? w : w.replace(/ies$/, 'y').replace(/sses$/, 'ss').replace(/([^su])s$/, '$1')))
const pairs = (w) => w.slice(1).map((x, i) => `${w[i]} ${x}`)

// cards: [{ title, text }]; accepted: title pairs someone has already decided to keep.
// Returns each card's highest score among the other pairs, its closest card and the signal behind it.
export function scoreRepeats(cards, accepted = []) {
  const decided = new Set(accepted.flatMap(([a, b]) => [`${a}\n${b}`, `${b}\n${a}`]))
  const features = cards.map(({ title, text }) => {
    const w = words(text)
    const own = new Set(pairs(w))
    const subject = [...new Set(pairs(words(title)))].filter((p) => own.has(p))
    return { terms: [...w, ...own], own, subject: subject.length >= 2 ? subject : [] }
  })
  const df = new Map()
  for (const { terms } of features) for (const t of new Set(terms)) df.set(t, (df.get(t) ?? 0) + 1)
  const vectors = features.map(({ terms }) => {
    const counts = new Map()
    for (const t of terms) counts.set(t, (counts.get(t) ?? 0) + 1)
    const v = new Map([...counts].map(([t, n]) => [t, (1 + Math.log(n)) * Math.log(1 + cards.length / df.get(t))]))
    const norm = Math.hypot(...v.values()) || 1
    for (const [t, x] of v) v.set(t, x / norm)
    return v
  })
  const cosine = (a, b) => [...a].reduce((sum, [t, x]) => sum + x * (b.get(t) ?? 0), 0)
  // A subject phrase that three or more cards use is common vocabulary, so it counts for less.
  const users = features.map(({ subject }) => features.filter((f) => subject.every((p) => f.own.has(p))).length)
  const share = (i, j) => {
    const { subject } = features[i]
    if (!subject.length) return 0
    return subject.filter((p) => features[j].own.has(p)).length / subject.length / Math.max(1, users[i] - 1)
  }
  return cards.map((card, i) => {
    let best = { title: card.title, score: 0, closest: null, signal: null }
    cards.forEach((other, j) => {
      if (j === i || decided.has(`${card.title}\n${other.title}`)) return
      const wording = cosine(vectors[i], vectors[j])
      const subject = Math.max(share(i, j), share(j, i))
      const score = Math.round(Math.max(wording, subject) * 1000) / 1000
      if (score > best.score)
        best = { ...best, score, closest: other.title, signal: subject > wording ? 'subject' : 'wording' }
    })
    return best
  })
}

// `node repeats.mjs` lists every card's score after `npm run build`; pass titles to show only those.
if (import.meta.filename === process.argv[1]) {
  const { readFileSync } = await import('node:fs')
  const { prompts } = JSON.parse(readFileSync('dist/library.json', 'utf8'))
  const accepted = JSON.parse(readFileSync('seed/repeats.json', 'utf8')).map((r) => r.cards)
  const titles = process.argv.slice(2)
  for (const r of scoreRepeats(prompts, accepted).sort((a, b) => b.score - a.score))
    if (!titles.length || titles.includes(r.title))
      console.log(`${r.score.toFixed(3)}  ${r.title}  ~  ${r.closest} (${r.signal})`)
}
