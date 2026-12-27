import { execFileSync } from 'node:child_process'
import {
  cpSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import assert from 'node:assert/strict'
import test from 'node:test'
import { scoreRepeats, threshold } from './repeats.mjs'

const notes = readdirSync('seed/prompts').filter((name) => name.endsWith('.md'))
const seed = (name) => readFileSync(`seed/prompts/${name}`, 'utf8').replaceAll('\r\n', '\n')
const { prompts, terms } = JSON.parse(readFileSync('dist/library.json'))
const byNote = Object.groupBy(prompts, (p) => p.note)
const models = JSON.parse(readFileSync('models.json'))
// YJ supplied this source; the note is the SKILL.md itself.
const xqc = 'https://github.com/malonehedges/XQC-SWARM/blob/main/SKILL.md'

test('link previews identify each page without JavaScript and share the static card', () => {
  for (const [page, path, title] of [
    ['index', '/', 'Prompts for coding agents · Token Shelf'],
    ['glossary', '/glossary', 'Glossary · Token Shelf'],
  ]) {
    const html = readFileSync(`dist/${page}.html`, 'utf8')
    const tags = [...html.matchAll(/property="og:(\w+)"\s+content="([^"]+)"/g)]
    const og = Object.fromEntries(tags.map(([, key, value]) => [key, value]))
    assert.equal(og.title, title)
    assert.equal(og.url, `https://tokenshelf.tk.sg${path}`)
    assert.equal(og.image, 'https://tokenshelf.tk.sg/og.png')
  }
})

test('old tokensink.tk.sg links redirect to the same page on tokenshelf.tk.sg', async () => {
  const { default: worker } = await import('./worker.mjs')
  const env = { ASSETS: { fetch: (request) => new Response(`asset ${new URL(request.url).pathname}`) } }
  const old = await worker.fetch(new Request('https://tokensink.tk.sg/prompts/no-tautological-tests.txt?q=a'), env)
  assert.equal(old.status, 301)
  assert.equal(old.headers.get('location'), 'https://tokenshelf.tk.sg/prompts/no-tautological-tests.txt?q=a')
  const current = await worker.fetch(new Request('https://tokenshelf.tk.sg/glossary'), env)
  assert.equal(await current.text(), 'asset /glossary')
})

test('every seed note has at least one card', () => {
  assert.deepEqual(Object.keys(byNote).sort(), notes.toSorted())
})

test('post dates are exact unless the note has no dated source, and not after the note was saved', () => {
  const approximate = new Set(prompts.filter((p) => p.approximate).map((p) => p.note.split(/[ ,—]/)[0]))
  assert.deepEqual(
    [...approximate].sort(),
    ['Adversarial', 'Bombadil', 'Break-it', 'Two-stage'],
  )
  for (const p of prompts) {
    const dates = seed(p.note).match(/^(?:saved|date): (\S+)/gm) ?? []
    const saved = dates.map((line) => line.split(' ')[1]).sort().at(-1)
    // Notes record dates in the saver's time zone, so allow one day against Singapore post dates.
    const lead = Date.parse(p.publishedAt) - Date.parse(saved)
    assert.ok(!saved || lead <= 864e5, `${p.title} ${p.publishedAt} > ${saved}`)
    assert.match(p.publishedAt, /^20\d\d-\d\d-\d\d$/, p.title)
    assert.ok(p.era.length >= 3, p.title)
  }
})

test('every card has a damage level, Pucki’s unchanged first pass and a short reason', () => {
  const pucki = JSON.parse(readFileSync('seed/damage/pucki-ratings.json'))
  assert.deepEqual(
    prompts.map((p) => [p.title, p.damage.pucki]),
    pucki.map((r) => [r.title, r.damage]),
  )
  for (const { title, damage } of prompts) {
    const { level, pucki, model, astra } = damage
    for (const n of [level, pucki, model]) assert.ok([1, 2, 3, 4, 5].includes(n), title)
    assert.ok(damage.reason.split(' ').length <= 12, title)
    // Agreed ratings stand; otherwise Astra breaks the tie and the median wins.
    const median = pucki === model ? pucki : [pucki, model, astra].sort()[1]
    assert.equal(astra === undefined, pucki === model, title)
    assert.equal(level, median, title)
  }
})

test('no card repeats another unless seed/repeats.json keeps the pair, with a reason', () => {
  const kept = JSON.parse(readFileSync('seed/repeats.json'))
  const titles = new Set(prompts.map((p) => p.title))
  for (const { cards, reason } of kept) {
    assert.ok(cards.length === 2 && cards.every((t) => titles.has(t)), String(cards))
    assert.ok(reason?.trim(), String(cards))
  }
  const repeats = scoreRepeats(prompts, kept.map((r) => r.cards)).filter((r) => r.score > threshold)
  assert.deepEqual(
    repeats.map((r) => `${r.title} repeats ${r.closest} (${r.score} ${r.signal})`),
    [],
    'Rework the card, or keep the pair in seed/repeats.json with a reason',
  )
})

test('every card shows its repeat score and links to its closest card, kept pairs included', () => {
  const ids = new Set(prompts.map((p) => p.slug))
  assert.equal(ids.size, prompts.length)
  // Card anchors share the page with these element ids.
  const page = [...readFileSync('dist/index.html', 'utf8').matchAll(/ id="([^"]+)"/g)].map((m) => m[1])
  for (const id of ['results', 'tip', ...page]) assert.ok(!ids.has(id), id)
  const app = readFileSync('dist/app.js', 'utf8')
  assert.match(app, /<article id="\$\{p\.slug\}"/)
  assert.match(app, /<a href="#\$\{closest\}">/)
  const bySlug = Object.fromEntries(prompts.map((p) => [p.slug, p]))
  // The displayed score ignores seed/repeats.json, so a kept pair shows how much it really repeats.
  const expected = scoreRepeats(prompts.map(({ title, text }) => ({ title, text })))
  prompts.forEach((p, i) => {
    assert.match(p.slug, /^[a-z0-9][a-z0-9-]*$/, p.title)
    assert.ok(p.repeat.score > 0 && p.repeat.score <= 1, p.title)
    assert.equal(p.repeat.score, expected[i].score, p.title)
    assert.equal(bySlug[p.repeat.closest]?.title, expected[i].closest, p.title)
    assert.notEqual(p.repeat.closest, p.slug, p.title)
  })
  const rule = prompts.find((p) => p.title === 'Add the rule to AGENTS.md')
  assert.equal(bySlug[rule.repeat.closest].title, 'No tautological tests')
  assert.ok(rule.repeat.score > threshold && rule.repeat.kept)
})

test('the repeat check flags a repost and the same task in new words, but not an edit', () => {
  // Marko Marinovic's first prompt asks for Find implicit state machines in other words.
  const marko = `Find every implicit state machine in this codebase: status spread across booleans, nullable fields, timestamps and strings. Then list the rules we assume are always true, like "an order has one successful payment".

For each, show what we intended, what the data actually allows, and where it's enforced: database, types, app code or nowhere. Show me the impossible states that are reachable, with the exact path that gets there.

Propose the smallest change that makes each bad state impossible.`
  // George nurijanian's repost of Deeper, not bigger, which adds "and then run it."
  const george =
    'I want a deeper version of this task, not a bigger one. Before rewriting it: (1) say what a top professional in this field would do here that I’m not asking for; (2) name the rawest material they would start from instead of what has already been digested for me; (3) name the specific methods and tools they would use; (4) say what, other than you or me, would show the result is right. Then rewrite my prompt to ask for exactly that and then run it.'
  const scores = scoreRepeats([
    ...prompts,
    { title: 'Implicit states and unwritten rules', text: marko },
    { title: 'Deeper, and run it', text: george },
  ])
  const score = (title) => scores.find((r) => r.title === title)
  assert.equal(score('Implicit states and unwritten rules').closest, 'Find implicit state machines')
  assert.ok(score('Implicit states and unwritten rules').score > threshold)
  assert.equal(score('Deeper, and run it').closest, 'Deeper, not bigger')
  assert.ok(score('Deeper, and run it').score > threshold)
  assert.equal(score('Anti-slop design rules').closest, 'Anti-slop rules, edited')
  assert.ok(score('Anti-slop design rules').score <= threshold)
})

test('the model table is sourced and in release order', () => {
  for (const m of models) assert.match(m.source, /^https:\/\//, m.model)
  assert.deepEqual(models.map((m) => m.releasedAt), models.map((m) => m.releasedAt).sort())
})


function fixture(t) {
  const cwd = mkdtempSync(join(tmpdir(), 'vocab-'))
  t.after(() => rmSync(cwd, { recursive: true, force: true }))
  for (const dir of ['seed', 'public']) cpSync(dir, join(cwd, dir), { recursive: true })
  symlinkSync(resolve('node_modules'), join(cwd, 'node_modules'), 'junction')
  return {
    write: (note, text) => writeFileSync(join(cwd, 'seed/prompts', note), text),
    read: (file) => readFileSync(join(cwd, 'dist', file), 'utf8'),
    build() {
      execFileSync(process.execPath, [resolve('build.mjs')], { cwd, stdio: 'pipe' })
      return JSON.parse(this.read('library.json')).prompts
    },
  }
}

const sweep = 'Adversarial unit test sweep.md'
test('only note prose supplies attribution and ends extraction, even with CRLF', (t) => {
  const f = fixture(t)
  const text = 'Source: https://example.org/example\n## Note (Coder)\n\nKeep this line.'
  f.write(
    sweep,
    [
      '```sh',
      'echo hello',
      '```',
      '```',
      text,
      '```  ',
      '## Note (Coder)',
      'Source: https://example.org/private',
      '```',
      'ignored',
      '```',
    ]
      .join('\n')
      .replaceAll('\n', '\r\n'),
  )
  const p = f.build().find((p) => p.title === 'Adversarial unit test sweep')
  assert.equal(p.note, sweep)
  assert.equal(p.text, text)
  assert.deepEqual(p.sources, ['Seed note'])
  assert.equal(f.read(p.localSource), `${p.title}\nUnknown author · Seed note\n\n${text}\n`)
})

test('section prompts keep literal heading examples but stop at the next section', (t) => {
  const f = fixture(t)
  const note = notes.find((n) => n.startsWith('Lock golden'))
  const text = 'Include ## Prompt in the output.\n\n```md\n## Example\n```\n\n### Details\nFinish.'
  f.write(note, `# Intro\n## Prompt\n${text}\n\n## Credits\nDo not copy.`)
  assert.equal(f.build().find((p) => p.note === note).text, text)
})

test('each local excerpt belongs to its card, including after a URL', (t) => {
  const f = fixture(t)
  const note = notes.find((n) => n.startsWith('One-line'))
  f.write(note, seed(note).replace(/^source: .+$/m, 'sources: [https://example.org, transcript]'))
  const cards = f.build().filter((p) => p.note === note)
  assert.equal(cards.length, 3)
  for (const p of cards) {
    assert.deepEqual(p.sources, ['https://example.org', 'transcript'])
    assert.equal(f.read(p.localSource), `${p.title}\n${p.author} · transcript\n\n${p.text}\n`)
  }
})

test('malformed notes fail before replacing the last good library', (t) => {
  const f = fixture(t)
  f.build()
  const before = f.read('library.json')
  for (const bad of [
    '```\n  \n```',
    seed(sweep) + '\n```\nunfinished',
    '---\nsources: []\n---\n' + seed(sweep),
    seed(sweep).repeat(10000),
  ]) {
    f.write(sweep, bad)
    assert.throws(() => f.build(), /Adversarial unit test sweep\.md/)
    assert.equal(f.read('library.json'), before)
  }
  f.write(sweep, seed(sweep))
  f.write('Adversarial unit draft.md', '```\nWrong note.\n```')
  assert.throws(() => f.build(), /Adversarial/)
  assert.equal(f.read('library.json'), before)
})

test('every entry has verbatim seed text and provenance', () => {
  for (const p of prompts) {
    const raw = seed(p.note)
    assert.ok(p.text && raw.includes(p.text), p.title)
    assert.ok(p.author && p.sources.length, p.title)
    if (p.localSource?.endsWith('.png')) {
      assert.ok(raw.includes(`![[attachments${p.localSource}]]`), p.title)
      assert.deepEqual(
        readFileSync(`dist${p.localSource}`),
        readFileSync(`seed/prompts/attachments${p.localSource}`),
      )
    } else if (p.sources.some((s) => !s.startsWith('https://'))) {
      const excerpt = readFileSync(`dist${p.localSource}`, 'utf8')
      assert.ok(excerpt.startsWith(`${p.title}\n${p.author} · `), p.title)
      assert.ok(excerpt.endsWith(`\n\n${p.text}\n`), p.title)
    }
    for (const link of p.sources) assert.ok(raw.includes(link) || link === 'Seed note' || link === xqc, link)
  }
})

test('original and edited cards keep distinct credits and ordered sources', () => {
  assert.deepEqual(
    prompts
      .filter((p) => p.coder)
      .map((p) => p.title)
      .sort(),
    [
      '59 lint rules for coding agents',
      'Anti-slop rules, edited',
      'Bombadil browser fuzzing',
      'Combined design rules',
      'Five first-time users',
      'Write for a human reader',
    ],
  )
  const merged = prompts.find((p) => p.title === 'Combined design rules')
  assert.equal(merged.author, 'Vox (@voxyz_ai) and Andrew (@amlinarev)')
  assert.deepEqual(merged.sources, [
    'https://x.com/voxyz_ai/status/2128595139673145759',
    'https://x.com/amlinarev/status/2127527181991493835',
  ])
  assert.deepEqual(
    prompts.find((p) => p.title === 'Website design rules').sources,
    merged.sources.slice(0, 1),
  )
})

test('selected notes yield complete cards in order, without commands or commentary', () => {
  for (const [name, entries] of Object.entries(byNote)) {
    const raw = seed(name)
    const cards = entries.map((p) => p.text)
    const body = raw.split('\n## Note (Coder)')[0].trimEnd()
    if (name.startsWith('XQC')) {
      assert.deepEqual(cards, [raw.trimEnd()])
    } else if (name.startsWith('Goated')) {
      assert.deepEqual(
        cards,
        [...body.matchAll(/^> (.+)$/gm)].map((m) => m[1]),
      )
    } else if (name.startsWith('Performance hot-path')) {
      assert.deepEqual(
        cards,
        [...body.matchAll(/^\d+\. (.+)$/gm)].map((m) => m[1]),
      )
    } else if (name.startsWith('Game dev')) {
      assert.deepEqual(
        cards.slice(0, -1),
        [...body.matchAll(/^• (.+)$/gm)].slice(0, 7).map((m) => m[1]),
      )
    } else if (/^(Lock golden|Make CI 20x)/.test(name)) {
      assert.deepEqual(cards, [body.split(/^## (?:Prompt|Summary)$/m)[1].trim()])
    } else {
      const expected = []
      let start
      const lines = raw.split('\n')
      for (const [i, line] of lines.entries()) {
        if (start === undefined && line.trimEnd() === '## Note (Coder)') break
        if (!line.startsWith('```')) continue
        if (start === undefined) start = i
        else {
          assert.equal(line.trimEnd(), '```', name)
          if (lines[start].trimEnd() === '```') expected.push(lines.slice(start + 1, i).join('\n'))
          start = undefined
        }
      }
      assert.equal(start, undefined, name)
      // Its section 2 is the existing Deeper card.
      if (name.startsWith('Prompt stack')) expected.splice(1, 1)
      assert.deepEqual(cards, expected, name)
    }
  }
})

test('the whole game vocabulary and engineering examples have definitions', () => {
  const game = seed(notes.find((name) => name.startsWith('Game dev')))
  const list = game.split('some words to yell at the swarm:')[1].split('## Note')[0].trim()
  assert.equal(prompts.find((p) => p.title === 'Game-feel vocabulary').text, list)
  const words = list
    .split('\n')
    .map((line) => line.replace(/^• (the )?/, '').replace(/ \(.*\)$/, ''))
  for (const [word, definition] of Object.entries(terms)) assert.ok(definition.trim(), word)
  for (const word of [...words, 'TLA+', 'ADR', 'drift lock', 'property test', 'n+1']) {
    assert.ok(Object.hasOwn(terms, word), word)
  }
})
