import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { budgets, candidates, makePicker } from './public/picker.mjs'

const { prompts, goals, guidance } = JSON.parse(readFileSync('dist/library.json'))
const bySlug = Object.fromEntries(prompts.map((p) => [p.slug, p]))

test('notes and recommendations refer to real prompts and preserve the original attribution', () => {
  for (const [slug, note] of Object.entries(guidance)) {
    assert.ok(bySlug[slug], slug)
    assert.ok(note.trim() && note !== bySlug[slug].damage.reason, slug)
  }
  const slugs = new Set()
  for (const goal of goals) {
    assert.equal(new Set(goal.picks).size, goal.picks.length, goal.name)
    for (const slug of goal.picks) {
      assert.ok(guidance[slug], slug)
      slugs.add(slug)
    }
  }
  const surprise = candidates(bySlug, goals)
  assert.equal(surprise.length, slugs.size)
  assert.deepEqual(new Set(surprise.map((p) => p.slug)), slugs)
  for (const prompt of surprise) assert.equal(prompt, bySlug[prompt.slug])
})

test('every task has an editorial first choice and at least one alternative for each budget', () => {
  assert.deepEqual(budgets.flatMap((budget) => budget.levels), [1, 2, 3, 4, 5])
  for (const budget of budgets) {
    for (const goal of goals) {
      const choices = candidates(bySlug, [goal], budget)
      assert.ok(choices.length >= 2, budget.name + ' / ' + goal.name)
      const draw = makePicker(choices, { guided: true, random: () => 0.99 })
      const firstMatch = goal.picks.find((slug) => budget.levels.includes(bySlug[slug].damage.level))
      assert.equal(draw().slug, firstMatch)
      assert.notEqual(draw().slug, firstMatch)
      for (const p of choices) {
        assert.ok(goal.picks.includes(p.slug), p.slug)
        assert.ok(budget.levels.includes(p.damage.level), p.slug)
      }
    }
  }
})

test('the intro quotes and links to the first result for the opening choices', () => {
  const html = readFileSync('dist/index.html', 'utf8')
  const [, example] = html.match(/<q>(.+?)<\/q>/)
  const [, slug, credit] = html.match(/<a href="#([a-z-]+)">(@\w+)<\/a>/)
  const task = goals.find((g) => g.picks.includes(slug))
  const [pick] = candidates(bySlug, [task], budgets.at(-1))
  assert.equal(pick.text, example)
  assert.equal(pick.slug, slug)
  assert.ok(pick.author.includes(credit))
  assert.ok(html.includes('>' + task.name + '</span>'))
  assert.ok(html.includes('>' + budgets.at(-1).name + '</span>'))
  assert.ok(!readFileSync('dist/glossary.html', 'utf8').includes('class="welcome"'))
})

test('shuffle visits every match before recycling and never repeats across a round boundary', () => {
  const choices = candidates(bySlug, goals)
  for (const random of [() => 0, () => 0.5, () => 0.99999]) {
    for (const guided of [true, false]) {
      const draw = makePicker(choices, { random, guided })
      const round = choices.map(draw)
      assert.deepEqual(new Set(round), new Set(choices))
      if (!guided) assert.equal(round[0], choices[Math.floor(random() * choices.length)])
      assert.notEqual(draw(), round.at(-1))
    }
  }
  assert.equal(makePicker([])(), undefined)
  const only = makePicker(['one'])
  assert.equal(only(), 'one')
  assert.equal(only(), 'one')
})
