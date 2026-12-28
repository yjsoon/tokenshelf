import { escape, termId, termMatcher } from './terms.mjs'
import { setupFlashcards } from './flashcards.mjs'
import { createQuiz, questionHTML } from './quiz.mjs'

const $ = selector => document.querySelector(selector)
const quiz = createQuiz(JSON.parse($('#questions').textContent))
const quizTopic = $('#quiz-topic')
const round = $('#round')
const stage = $('.stage')
const progress = $('#progress')
const verdict = $('#verdict')

function feedback(text) {
  verdict.hidden = !text
  $('#choose-topic').hidden = !!text
  verdict.querySelector('span').textContent = text
}

function show(markup, focus) {
  round.innerHTML = markup
  if (focus) {
    round.querySelector('h2').focus({ preventScroll: true })
    round.scrollIntoView({ block: 'nearest' })
  }
}

function ask({ clue, choices, number, count }, focus = true) {
  feedback('')
  stage.removeAttribute('data-reaction')
  progress.textContent = `${number} of ${count}`
  show(questionHTML({ clue, choices }), focus)
  for (const button of round.querySelectorAll('button'))
    button.onclick = () => explain(quiz.answer(button.textContent))
}

function explain({ answer, why, correct, prompt, title, last, number, count }, focus = true) {
  progress.textContent = `${number} of ${count}`
  stage.dataset.reaction = correct ? 'nod' : 'tilt'
  feedback(correct ? 'Correct!' : 'Not quite')
  show(`<h2 tabindex="-1" aria-labelledby="verdict solution" aria-describedby="explanation"><a id="solution" href="#${termId(answer)}">${escape(answer)}</a></h2>
    <p id="explanation">${escape(why)}</p>
    <div class="actions">
      <button class="primary">${last ? 'See results' : 'Next question'}</button>
      <a href="/#${prompt}">Read “${escape(title)}”</a>
    </div>`, focus)
  round.querySelector('button').onclick = () => {
    const next = quiz.next()
    if (next.review) finish(next)
    else ask(next)
  }
}

function finish({ score, count, review }, focus = true) {
  feedback('')
  progress.textContent = ''
  const missed = new Intl.ListFormat('en').format(review.map(w => `<a href="#${termId(w)}">${escape(w)}</a>`))
  show(`<h2 tabindex="-1">${score} out of ${count} correct</h2>
    <p>${review.length ? 'Take another look at ' + missed + '.' : 'A clean sweep. Fancy another five?'}</p>
    <div class="actions">
      ${review.length ? '<button class="primary retry">Retry missed words</button>' : ''}
      <button class="${review.length ? '' : 'primary'}" id="new-round">New round</button>
    </div>`, focus)
  if (review.length) round.querySelector('.retry').onclick = () => ask(quiz.retry())
  $('#new-round').onclick = () => ask(quiz.start(quizTopic.value))
}

function resize(select) {
  select.previousElementSibling.textContent = select.selectedOptions[0].textContent
}
quizTopic.onchange = () => {
  resize(quizTopic)
  ask(quiz.start(quizTopic.value), false)
}
const saved = history.state?.glossary
const restored = quiz.restore(saved?.round)
if (restored) quizTopic.value = saved.round.topic
if (restored?.review) finish(restored, false)
else if (restored?.answer) explain(restored, false)
else ask(restored ?? quiz.start(), false)
$('.quiz').inert = false

// The printed dictionary and original prompt extracts also work without JS.
const search = $('input')
const topic = $('#topic')
const list = $('.dictionary dl')
const empty = $('.empty')
empty.querySelector('.peek svg').append($('.brand .face').cloneNode(true))
const reset = empty.querySelector('button')
const entries = [...list.children].map(row => {
  const word = row.querySelector('dt').textContent
  const definition = row.querySelector('dd span').textContent
  const credit = row.querySelector('blockquote + p')?.textContent ?? ''
  return { row, word, definition, index: [word, definition, credit].join(' ').toLowerCase() }
})
const matcher = termMatcher(entries.map(e => e.word))
const controls = $('.dictionary-search')
const flashcards = $('#flashcards')
const setDeck = setupFlashcards($('#study'), flashcards)

function render() {
  const query = search.value.toLowerCase().trim()
  const exact = matcher.lookup(query)
  const matches = entries.filter(e => e.index.includes(query) || e.word === exact)
  const visible = matches.filter(e => !topic.value || e.row.dataset.topic === topic.value)
  if (query) {
    const rank = e => e.word === exact ? 0 : e.word.toLowerCase().includes(query) ? 1 : 2
    visible.sort((a, b) => rank(a) - rank(b))
  }
  list.replaceChildren(...visible.map(e => e.row))
  setDeck(visible)
  empty.hidden = !!visible.length
  if (!visible.length) {
    const filtered = !!matches.length
    empty.querySelector('.message').textContent = filtered
      ? `No matches in ${topic.value}.` : 'No matching terms.'
    reset.textContent = filtered ? 'Search all topics' : 'Clear search'
    reset.onclick = () => {
      if (filtered) topic.value = ''
      else search.value = ''
      resize(topic)
      render()
      search.focus()
    }
  }
}

const back = document.createElement('a')
back.href = '#top'
back.textContent = 'Back to quiz'
back.className = 'back-to-quiz'
back.onclick = () => round.querySelector('h2').focus({ preventScroll: true })

function reveal() {
  back.remove()
  const entry = entries.find(e => e.row.id === location.hash.slice(1))
  if (!entry) return
  if (!entry.row.isConnected) {
    if (topic.value && topic.value !== entry.row.dataset.topic) topic.value = ''
    const query = search.value.toLowerCase().trim()
    if (!entry.index.includes(query) && matcher.lookup(query) !== entry.word) search.value = ''
    resize(topic)
    render()
  }
  if ([...round.querySelectorAll('a')].some(a => a.hash === location.hash && a.pathname === location.pathname))
    entry.row.querySelector('dt').append(back)
  entry.row.focus({ preventScroll: true })
  entry.row.scrollIntoView({ block: 'start' })
}
window.addEventListener('hashchange', reveal)
round.addEventListener('click', event => {
  const link = event.target.closest('a[href^="#"]')
  if (link && link.hash === location.hash && !event.metaKey && !event.ctrlKey) reveal()
})
search.oninput = render
topic.onchange = () => {
  resize(topic)
  render()
}
document.addEventListener('keydown', event => {
  if (!flashcards.open && event.key === '/' && !event.ctrlKey && !event.metaKey && !event.altKey && event.target !== search) {
    event.preventDefault()
    search.focus()
  }
})
// Browsers may discard the page when a reader follows a prompt. Save the
// current round and open example on this history entry, without a cookie.
document.addEventListener('click', event => {
  const link = event.target.closest('a')
  if (!link || link.pathname === location.pathname || event.metaKey || event.ctrlKey) return
  const glossary = {
    round: quiz.save(), topic: topic.value, query: search.value,
    open: link.closest('.dictionary [data-topic]')?.id,
  }
  history.replaceState({ ...history.state, glossary }, '')
})
if (saved) {
  search.value = saved.query
  if ([...topic.options].some(o => o.value === saved.topic)) topic.value = saved.topic
  const row = entries.find(e => e.row.id === saved.open)?.row
  if (row?.querySelector('details')) row.querySelector('details').open = true
}
controls.inert = false
resize(topic)
resize(quizTopic)
render()
if (location.hash) document.fonts.ready.then(reveal)
