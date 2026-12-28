import { makePicker } from './picker.mjs'
import { escape } from './terms.mjs'

export function questionHTML({ clue, choices }) {
  return `<h2 tabindex="-1" id="clue">${escape(clue)}</h2>
    <div class="options" role="group" aria-labelledby="clue">
      ${choices.map(word => `<button>${escape(word)}</button>`).join('')}
    </div>`
}

// Keep the decks between rounds. The first example on a fresh visit is
// deliberately chosen. After that, the answers and questions move around.
export function createQuiz(questions, random = Math.random) {
  const decks = new Map()
  let round, index, answered, missed, flipped
  let topic = ''
  let first = true

  function view() {
    const count = round.length
    if (index === count) return { score: count - missed.length, count, review: missed.map(q => q.answer) }
    const card = round[index]
    const number = index + 1
    if (answered) return { ...card, correct: !missed.includes(card), last: number === count, number, count }
    const choices = [card.answer, card.other]
    return { clue: card.clue, choices: flipped ? choices.reverse() : choices, number, count }
  }

  function start(name = '') {
    topic = name
    const pool = questions.filter(q => !name || q.topic === name)
    if (!pool.length) throw Error(`No questions on ${name}`)
    if (!decks.has(name)) decks.set(name, makePicker(pool, { guided: first && !name, random }))
    const draw = decks.get(name)
    // A five-question round can straddle two shuffles of a six-question topic.
    const picks = new Set()
    while (picks.size < Math.min(5, pool.length)) picks.add(draw())
    return begin([...picks])
  }
  function begin(cards) {
    round = cards
    index = 0
    missed = []
    return ask()
  }
  function ask() {
    // Keep the first pair in the same order as the pre-rendered buttons.
    flipped = !first && random() < 0.5
    first = false
    answered = false
    return view()
  }
  function answer(word) {
    const card = round[index]
    if (answered || !card || ![card.answer, card.other].includes(word)) return
    answered = true
    if (word !== card.answer) missed.push(card)
    return view()
  }
  function next() {
    if (!answered) return
    index++
    return ask()
  }

  // A history entry stores only keys. Use the current library's copy and URLs
  // on return, and discard an obsolete round if a term has moved or gone away.
  function save() {
    return { topic, index, answered, flipped, words: round.map(q => q.answer), missed: missed.map(q => q.answer) }
  }
  function restore(state) {
    if (!state?.words?.length || !Array.isArray(state.words) || !Array.isArray(state.missed)) return
    const cards = state.words.map(word => questions.find(q => q.answer === word))
    if (cards.some(q => !q || (state.topic && q.topic !== state.topic))) return
    if (!Number.isInteger(state.index) || state.index < 0 || state.index > cards.length) return
    first = false
    topic = state.topic
    round = cards
    index = state.index
    answered = state.answered
    flipped = state.flipped
    missed = cards.filter(q => state.missed.includes(q.answer))
    return view()
  }
  return { start, answer, next, retry: () => missed.length ? begin(missed) : start(topic), save, restore }
}
