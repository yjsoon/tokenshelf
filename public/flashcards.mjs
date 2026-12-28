import { makePicker } from './picker.mjs'

// The first card is the top search result. Deal the rest without replacement.
// Only cards marked “Ask again” go into the next pass.
export function studyDeck(entries, random = Math.random) {
  const draw = makePicker(entries, { guided: true, random })
  const review = []
  let current = draw()
  let number = 1
  return {
    get card() { return current },
    get number() { return number },
    get count() { return entries.length },
    review,
    grade(known) {
      if (!current) return
      if (!known) review.push(current)
      number++
      current = number <= entries.length ? draw() : undefined
    },
  }
}

export function setupFlashcards(button, dialog) {
  const find = selector => dialog.querySelector(selector)
  const word = find('h2')
  const status = find('small')
  const meaning = find('p')
  const primary = find('.primary')
  const again = find('.again')
  let choices, deck

  function show() {
    const { card, number, count, review } = deck
    meaning.hidden = true
    again.hidden = true
    if (card) {
      status.textContent = `${number} of ${count} in this set`
      word.textContent = card.word
      meaning.textContent = card.definition
      primary.textContent = 'Show meaning'
      primary.onclick = () => {
        meaning.hidden = again.hidden = false
        primary.textContent = 'Got it'
        primary.onclick = () => mark(true)
        meaning.focus()
      }
      again.onclick = () => mark(false)
    } else {
      status.textContent = 'Set complete'
      word.textContent = review.length
        ? (count === 1 ? 'One more try?' : `${count - review.length} of ${count} remembered`)
        : (count === 1 ? 'You got it!' : 'You got them all!')
      primary.textContent = review.length ? `Review ${review.length} ${review.length === 1 ? 'term' : 'terms'}` : 'Done'
      primary.onclick = () => {
        if (review.length) {
          deck = studyDeck(review)
          show()
        } else {
          deck = null
          dialog.close()
        }
      }
    }
    word.focus()
  }
  function mark(known) {
    deck.grade(known)
    show()
  }
  button.onclick = () => {
    if (!deck) {
      deck = studyDeck(choices)
      show()
    }
    dialog.showModal()
    word.focus()
  }
  find('.close').onclick = () => dialog.close()
  return (entries) => {
    choices = entries
    deck = null
    button.disabled = !entries.length
    button.querySelector('small').textContent = entries.length + (entries.length === 1 ? ' term' : ' terms')
  }
}
