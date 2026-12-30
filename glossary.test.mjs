import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { excerpts } from './glossary.mjs'
import { studyDeck } from './public/flashcards.mjs'
import { createQuiz } from './public/quiz.mjs'
import { termId, termMatcher } from './public/terms.mjs'
import topics from './terms.json' with { type: 'json' }
import questions from './seed/quiz.json' with { type: 'json' }

const { prompts, terms } = JSON.parse(readFileSync('dist/library.json'))
const html = readFileSync('dist/glossary.html', 'utf8')
const home = readFileSync('dist/index.html', 'utf8')
const words = Object.keys(terms)
const matcher = termMatcher(words)
const deck = JSON.parse(html.match(/<script type="application\/json" id="questions">(.*?)<\/script>/s)[1])
const byTerm = new Map(questions.map(q => [q.answer, q]))

test('every term has one topic, a unique permalink and an example before JavaScript runs', () => {
  const grouped = Object.values(topics).flatMap(group => Object.keys(group))
  assert.deepEqual(grouped.sort(), words.toSorted())
  assert.deepEqual(terms, Object.assign({}, ...Object.values(topics)))
  const ids = [...html.matchAll(/\bid="([^"]+)"/g)].map(m => m[1])
  assert.equal(ids.length, new Set(ids).size)
  for (const word of words) {
    const id = termId(word)
    assert.ok(ids.includes(id), word)
    assert.ok(html.includes(`<dt><a href="#${id}">`), word)
    assert.equal(matcher.lookup(word), word)
  }
  assert.equal(html.match(/<details>/g).length, words.length)
  assert.ok(!html.includes('/library.json'))
  assert.ok(!html.includes('<!-- Dictionary -->'))
})

test('excerpts use the author’s actual words and link back to the right prompt', () => {
  const extracts = excerpts(terms, prompts)
  for (const [word, { prompt, start, text, end }] of extracts) {
    const excerpt = (start + text + end).replace(/^…|…$/g, '')
    assert.ok([prompt.text, prompt.reference].some(s => s?.includes(excerpt)), word)
    assert.equal(matcher.lookup(text), word)
    assert.ok(html.includes(`href="/#${prompt.slug}"`), word)
  }
  assert.equal(extracts.get('property test').prompt.author, 'lauren (@poteto)')
  assert.equal(extracts.get('flake').prompt.slug, 'purge-useless-unit-tests')
  assert.equal(extracts.get('session').prompt.slug, 'lock-down-my-accounts')
  assert.ok(extracts.get('audit log').start.includes('report containing'))
  assert.equal(extracts.get('idempotency key').prompt.slug, '59-lint-rules-for-coding-agents')
})

test('terms with punctuation, irregular plurals and overlapping phrases work in search and inline', () => {
  const text = 'n+1 queries, PRs, dependencies, API keys, TLA+, .env files, CI/CD and property tests'
  assert.deepEqual([...matcher.matches(text)].map(m => m.word),
    ['n+1', 'query', 'PR', 'dependency', 'API key', 'TLA+', '.env file', 'CI/CD', 'property test'])
  assert.deepEqual([...matcher.matches('CLIent, my_login, AGENTSxmd, builder')], [])
  assert.deepEqual([...matcher.matches('Log in, then wipe it on log out. Check the log.')].map(m => m.text), ['log'])
  assert.equal(matcher.lookup('regexes'), 'regular expression')
  assert.equal(matcher.lookup('sub-agents'), 'subagent')
  assert.equal(matcher.lookup('retries'), 'retry')
})

test('both introductions teach coding terms and every question leads to a real prompt', () => {
  assert.doesNotMatch(home.match(/<div class="example".*?<\/div>/s)[0], /game|nine lives/i)
  assert.equal(deck.length, questions.length)
  assert.equal(deck[0].answer, 'race condition')
  assert.equal(new Set(deck.map(q => q.clue)).size, deck.length)
  assert.equal(byTerm.size, questions.length)
  for (const topic of Object.keys(topics))
    assert.ok(deck.filter(q => q.topic === topic).length >= 5, topic)
  for (const q of deck) {
    assert.ok(q.clue && q.why && terms[q.other] && topics[q.topic][q.answer], q.answer)
    assert.notEqual(q.answer, q.other)
    assert.equal(prompts.find(p => p.slug === q.prompt)?.title, q.title)
  }
})

test('rounds cross shuffle boundaries without repeating a question or mixing topics', () => {
  for (const random of [() => 0, () => 0.51, () => 0.99999]) {
    const quiz = createQuiz(deck, random)
    for (const topic of ['', ...Object.keys(topics)]) {
      const seen = new Set()
      const size = deck.filter(q => !topic || q.topic === topic).length
      for (let round = 0; round <= Math.ceil(size / 5); round++) {
        let step = quiz.start(topic)
        const clues = new Set()
        for (let n = 1; n <= 5; n++) {
          assert.equal(step.number, n)
          assert.equal(step.count, 5)
          const card = questions.find(q => q.clue === step.clue)
          if (!round && !topic && n === 1) assert.equal(card, questions[0])
          if (topic) assert.ok(topics[topic][card.answer])
          assert.deepEqual(new Set(step.choices), new Set([card.answer, card.other]))
          clues.add(card.clue)
          seen.add(card.clue)
          assert.equal(quiz.answer(card.answer).correct, true)
          step = quiz.next()
        }
        assert.equal(clues.size, 5)
        assert.deepEqual(step, { score: 5, count: 5, review: [] })
      }
      assert.equal(seen.size, size)
    }
  }
})

test('retry covers just missed questions and never counts a second answer', () => {
  const quiz = createQuiz(deck, () => 0.25)
  let step = quiz.start('Testing')
  const missed = []
  for (let i = 0; i < 5; i++) {
    const q = questions.find(q => q.clue === step.clue)
    if (i % 2) missed.push(q.answer)
    assert.equal(quiz.next(), undefined)
    assert.equal(quiz.answer(i % 2 ? q.other : q.answer).correct, i % 2 === 0)
    assert.equal(quiz.answer(q.answer), undefined)
    step = quiz.next()
  }
  assert.deepEqual(step, { score: 3, count: 5, review: missed })
  step = quiz.retry()
  for (const word of missed) {
    assert.equal(step.clue, byTerm.get(word).clue)
    quiz.answer(word)
    step = quiz.next()
  }
  assert.deepEqual(step, { score: 2, count: 2, review: [] })
})

test('returning from a prompt restores the question, choices, explanation and missed words', () => {
  const quiz = createQuiz(deck, () => 0.9)
  const first = quiz.start('Testing')
  const missed = questions.find(q => q.clue === first.clue)
  const explanation = quiz.answer(missed.other)
  const history = quiz.save()
  const restored = createQuiz(deck, () => 0.9)
  assert.deepEqual(restored.restore(history), explanation)
  assert.equal(restored.answer(missed.answer), undefined)
  const following = quiz.next()
  assert.deepEqual(restored.next(), following)
  const next = createQuiz(deck, () => 0.1)
  assert.deepEqual(next.restore(restored.save()), following)
  assert.equal(next.retry().clue, missed.clue)
  assert.equal(next.restore({ ...history, words: ['removed term'] }), undefined)
  assert.equal(next.restore({ ...history, topic: 'Performance' }), undefined)
  assert.equal(next.restore({ ...history, index: -1 }), undefined)
})

test('flashcards start at the first match and repeat just the terms marked for review', () => {
  for (const entries of [words, Object.keys(topics.Testing), ['usage reset'], []]) {
    const cards = studyDeck(entries, () => 0.5)
    const seen = new Set()
    const flagged = []
    assert.equal(cards.count, entries.length)
    assert.equal(cards.card, entries[0])
    for (let i = 0; i < entries.length; i++) {
      assert.equal(cards.number, i + 1)
      seen.add(cards.card)
      if (i % 3 === 0) flagged.push(cards.card)
      cards.grade(i % 3 !== 0)
    }
    assert.deepEqual(seen, new Set(entries))
    assert.equal(cards.card, undefined)
    cards.grade(false)
    assert.deepEqual(cards.review, flagged)
    const review = studyDeck(cards.review)
    for (let i = 0; i < flagged.length; i++) {
      assert.ok(flagged.includes(review.card))
      review.grade(true)
    }
    assert.equal(review.card, undefined)
    assert.deepEqual(review.review, [])
  }
})

test('the header and credits offer courses, attribution and distinct ways to contribute', () => {
  for (const page of [home, html]) {
    const header = page.match(/<header.*?<\/header>/s)[0]
    const credits = page.match(/<footer class="credits".*?<\/footer>/s)[0]
    const courses = 'https://tinkercademy.com/courses-all/?domain=ai-engineering'
    for (const region of [header, credits])
      assert.ok(region.includes('href="https://x.com/yjsoon">@yjsoon</a>'))
    assert.ok(header.includes(`href="${courses}">By Tinkercademy`))
    assert.ok(credits.includes(`href="${courses}">Explore our AI courses`))
    assert.ok(credits.includes('href="https://tinkercademy.com/">Tinkercademy</a>'))
    assert.match(header, /href="#contribute">Contribute/)
    const suggestions = [...page.matchAll(/href="(https:\/\/github.com\/yjsoon\/tokenshelf\/issues\/new\?[^"]+)"/g)]
    assert.equal(suggestions.length, 2)
    assert.ok(suggestions[0][1].includes('Prompt'))
    assert.ok(suggestions[1][1].includes('Glossary'))
  }
})
