import { escape, termId, termMatcher } from './public/terms.mjs'
import { createQuiz, questionHTML } from './public/quiz.mjs'

// Where a word has several meanings, pick a useful passage in the right sense.
const preferred = {
  backup: 'prove-my-backup-works',
  'AGENTS.md': 'get-my-repo-ready-for-agents',
  'shift left': 'fix-this-and-shift-left',
  contrast: 'five-first-time-users',
  query: 'cost-and-wait-audit',
  trace: 'speed-up-page-loads-with-production-traces',
  job: 'cost-and-wait-audit',
  flake: 'purge-useless-unit-tests',
  session: 'lock-down-my-accounts',
  diff: 'simplify-a-diff',
  webhook: 'retries-and-races',
  'state machine': 'find-implicit-state-machines',
  'two-way door': 'two-way-doors-swing-freely',
  'root cause': 'accountable-engineering-owner',
  tautological: 'no-tautological-tests',
  commit: 'incremental-commits',
  handoff: 'agent-handoff',
  'property test': 'turn-bugs-into-property-tests',
  UI: 'ui-audit-for-computer-use-agents',
  log: 'silent-failures',
  prompt: 'agent-handoff',
}

// One short extract, never an invented quote. A rule in the attached list
// belongs to the same prompt as the one that asks you to apply the rules.
export function excerpts(terms, prompts) {
  const matcher = termMatcher(Object.keys(terms))
  const best = new Map()
  for (const prompt of prompts) {
    const lines = [prompt.text, prompt.reference].filter(Boolean).join('\n').split('\n')
    for (const [i, line] of lines.entries()) {
      // Preserve context when a sentence wraps mid-line or a term is just a bullet.
      const passage = line.trim().replace(/^(?:>|•|-|#+)\s+/, '')
      const next = lines[i + 1] ?? ''
      const list = prompt.slug === 'game-feel-vocabulary'
      for (const { word, index, text } of matcher.matches(passage)) {
        const before = passage.slice(0, index).split(/(?<=[a-z][.?!])\s+(?=[A-Z])/).at(-1)
        let after = passage.slice(index + text.length)
        if (/[a-z]$/i.test(passage) && /^[a-z]/.test(next)) after += '\n' + next
        const sentenceEnd = after.search(/(?<=[.?!])\s+(?=[A-Z])/)
        if (sentenceEnd > 0 && before.length + text.length + sentenceEnd >= 30)
          after = after.slice(0, sentenceEnd)
        let start = before.length > 105 ? '…' + before.slice(-100).replace(/^\S*\s*/, '') : before
        let end = after.length > 114 ? after.slice(0, 112).replace(/\s+\S*$/, '') + '…' : after
        if (list) {
          start = (i ? lines[i - 1] + '\n' : '') + '• ' + before
          end = passage.slice(index + text.length) + (next ? '\n' + next : '')
        } else if (line.startsWith('- ') && passage.length < 20) {
          // Include the instruction above a short checklist item like “an audit log”.
          let first = i
          while (lines[first - 1]?.startsWith('- ')) first--
          if (lines[first - 1] === '' && lines[first - 2]?.endsWith(':')) {
            const context = lines.slice(first - 2, i).join('\n')
            if (context.length <= 250) start = context + '\n- ' + before
          }
        }
        // Prefer complete, readable examples outside enumerations and boilerplate.
        const score = (preferred[word] === prompt.slug ? 100 : 0)
          + (passage.length >= 24 && passage.length <= 180 ? 4 : 0)
          + (passage.length > 16 ? 2 : 0)
          + (prompt.category !== 'Game dev' ? 1 : 0)
          - (prompt.reference ? 2 : 0)
          - (line.startsWith('#') ? 3 : 0)
          + (end.endsWith('.') ? 1 : 0)
          - (passage.includes('**') ? 1 : 0)
        if (!best.has(word) || score > best.get(word).score)
          best.set(word, { prompt, start, text, end, score })
      }
    }
  }
  return best
}

const examples = {
  'AI token': '“Find the typo” is a short request. If the agent reads a whole book to find it, the text it reads can account for most of the tokens.',
  'token damage': 'Asking for one failing test usually costs less than asking an agent to turn every bug in the project’s history into a test.',
  'usage reset': 'If your plan refreshes tomorrow and you have time to check the results, tonight might be a good time to try a longer review.',
  vocab: '“Check for race conditions” tells an agent which kind of bug to look for when two customers order at once.',
  deadlock: 'One task locks the order and waits for the invoice. Another locks the invoice and waits for the order. Neither can finish.',
  fuzzing: 'A browser tries clicking, going back and reloading in different orders. One sequence leaves a checkout page permanently blank.',
}

function exampleFor(word, excerpt) {
  if (!excerpt) return examples[word]
    ? `<details><summary aria-label="For example, ${escape(word)}">For example</summary><p>${escape(examples[word])}</p></details>` : ''
  const { prompt, start, text, end } = excerpt
  return `<details><summary aria-label="In a prompt using ${escape(word)}">In a prompt</summary>
    <blockquote>${escape(start)}<mark>${escape(text)}</mark>${escape(end)}</blockquote>
    <p><a href="/#${prompt.slug}">${escape(prompt.title)}</a>${prompt.author === 'Unknown author' ? '' : ' by ' + escape(prompt.author)}</p>
  </details>`
}

export function glossaryHTML(template, { topics, terms, prompts, questions }) {
  const extracts = excerpts(terms, prompts)
  const groups = new Map()
  for (const [topic, entries] of Object.entries(topics)) {
    for (const word of Object.keys(entries)) {
      if (groups.has(word)) throw Error(`Duplicate term in ${topic}: ${word}`)
      groups.set(word, topic)
    }
  }
  const ids = new Set()
  const dictionary = [...groups.keys()].sort((a, b) => a.localeCompare(b, 'en')).map(word => {
    const id = termId(word)
    if (!id || ids.has(id)) throw Error(`Check glossary link for ${word}`)
    ids.add(id)
    return `<div id="${id}" data-topic="${escape(groups.get(word))}" tabindex="-1">
      <dt><a href="#${id}">${escape(word)}</a></dt>
      <dd><span>${escape(terms[word])}</span>${exampleFor(word, extracts.get(word))}</dd>
    </div>`
  }).join('\n')
  const options = Object.keys(topics).map(topic => `<option>${escape(topic)}</option>`).join('')
  const deck = questions.map(q => {
    const prompt = prompts.find(p => p.slug === q.prompt)
    if (!groups.has(q.answer) || !groups.has(q.other) || q.answer === q.other || !prompt)
      throw Error(`Check quiz question: ${q.clue}`)
    return { ...q, topic: groups.get(q.answer), title: prompt.title }
  })
  const opening = createQuiz(deck).start()
  return template
    .replace('<!-- Opening question -->', () => questionHTML(opening))
    .replace('{{roundSize}}', opening.count)
    .replace('{{count}}', groups.size)
    .replaceAll('<!-- Topics -->', () => options)
    .replace('<!-- Dictionary -->', () => dictionary)
    .replace('<!-- Questions -->', () => JSON.stringify(deck).replaceAll('<', '\\u003c'))
}
