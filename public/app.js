import { setupAdvisor } from './advisor.js'
import { setupIntro } from './intro.js'

const $ = (selector) => document.querySelector(selector)
const glossary = location.pathname.startsWith('/glossary')
const search = $('input')
const results = $('#results')
const tip = $('#tip')
const status = $(glossary ? '.hero p' : 'aside small')
let activeTerm, hideTimer
$(glossary ? '#glossary' : '.brand').ariaCurrent = 'page'
$('#fallback').hidden = true
if (glossary) {
  search.ariaLabel = 'Search glossary'
  $('#loading').textContent = 'Loading terms…'
  $('aside').remove()
  $('.layout').classList.add('dictionary')
} else {
  setupIntro(hideTerm)
}
const { prompts, terms, categories, families, goals, guidance, icons } = await fetch('/library.json')
  .then(async (response) => {
    if (!response.ok) throw Error(response.statusText)
    const data = await response.json()
    if (!Array.isArray(data.prompts) || !data.terms || !data.categories || !data.families || !data.icons)
      throw Error('Invalid library data')
    return data
  })
  .catch((error) => {
    $('#loading').innerHTML = `Couldn’t load the ${glossary ? 'glossary' : 'library'}. <a href="">Reload</a>`
    $('#fallback').hidden = false
    $('.browse').hidden = true
    if (!glossary) $('.welcome').hidden = true
    throw error
  })
const escape = (text) => text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('"', '&quot;')
const familyOf = Object.fromEntries(
  Object.entries(families).flatMap(([family, names]) =>
    names.map((name) => [name, family.toLowerCase().replaceAll(' ', '-')]),
  ),
)
const tag = (name) => (familyOf[name] ? `data-family="${familyOf[name]}"` : '')
const words = Object.keys(terms).sort((a, b) => b.length - a.length)
const pattern = new RegExp(
  `(?<![\\w])(${words.map((w) => w.replace(/[+.]/g, '\\$&')).join('|')})s?(?![\\w])`,
  'gi',
)
function annotate(text) {
  return escape(text).replace(pattern, (match, base) => {
    const word = words.find((w) => w.toLowerCase() === base.toLowerCase())
    return `<span tabindex="0" class="term" data-def="${escape(terms[word])}">${match}</span>`
  })
}

search.disabled = false

const day = 864e5
const long = (iso) => new Date(iso).toLocaleDateString('en-GB', { dateStyle: 'medium', timeZone: 'UTC' })
function age(p) {
  const days = Math.max(1, Math.floor((Date.now() - Date.parse(p.publishedAt)) / day))
  const [count, unit, word] =
    days < 14
      ? [days, 'd', 'day']
      : days < 61
        ? [Math.round(days / 7), 'wk', 'week']
        : days < 730
          ? [Math.round(days / 30.44), 'mo', 'month']
          : [Math.round(days / 365.25), 'yr', 'year']
  const freshness = days < 91 ? 'fresh' : days < 274 ? 'ageing' : 'old'
  const era = `${p.era.join(' / ')} were current`
  return {
    text: `${p.approximate ? '~' : ''}${count} ${unit}`,
    freshness,
    label: `Age: ${p.approximate ? 'about ' : ''}${count} ${word}${count === 1 ? '' : 's'}, ${freshness}`,
    def: p.approximate
      ? `Saved ${long(p.publishedAt)}; the post date is unknown. ${era} then.`
      : `Posted ${long(p.publishedAt)}, when ${era}.`,
  }
}

const levels = ['Light', 'Modest', 'Solid', 'Heavy', 'Wrecking']
function damage({ level, pucki, model, astra, reason }) {
  const word = levels[level - 1]
  const label = `Estimated token use: ${word}, ${level} of 5`
  const def = `${label}. ${reason}.${pucki === model ? '' : ` Pucki ${pucki} · Opus ${model} · Astra ${astra}`}`
  return `<span tabindex="0" class="damage d${level}" role="img" aria-label="${label}" data-def="${escape(def)}"><span class="meter">${'<i></i>'.repeat(5)}</span>${word}</span>`
}

const bySlug = Object.fromEntries(prompts.map((p) => [p.slug, p]))
// Below 0.4 a card's closest card is usually unrelated, so the card names no other.
function repeat({ score, closest, signal, kept }) {
  if (score < 0.4) return ''
  const near = score > 0.75
  const why = signal === 'subject' ? 'Both cards cover the same subject in different words.' : `Much of the wording ${near ? 'is the same' : 'matches'}.`
  const def = `${why}${kept ? ` Kept on purpose. ${kept}.` : ''}`
  return `<div class="meta"><span><span tabindex="0" class="repeat" data-def="${escape(def)}">${near ? 'Near copy of' : 'Similar to'}</span> <a href="#${closest}">${escape(bySlug[closest].title)}</a></span></div>`
}

function credits(p) {
  const link = (url, text) =>
    `<a href="${escape(url)}" target="_blank" rel="noopener">${escape(text)}${icons['arrow-up-right']}</a>`
  if (p.sources.length === 1 && !p.edited && !p.coder && p.sources[0].startsWith('https://'))
    return link(p.sources[0], p.author)
  const sources = p.sources.map((s, i) => s.startsWith('https://')
    ? link(s, (p.edited ? 'Original' : 'Source') + (i ? ' ' + (i + 1) : ''))
    : link(p.localSource, p.localSource.endsWith('.png') ? 'Screenshot' : s)
  ).join('')
  return `<span>${escape(p.author)}${p.coder ? ' · Coder’s wording' : ''}${p.edited ? ` · ${escape(p.edited)}` : ''}</span>${sources}`
}

function promptBody(p) {
  return `<div class="text">${annotate(p.text)}</div>
    ${p.reference ? `<details class="rules"><summary>View the 59 rules</summary><div class="text">${annotate(p.reference)}</div></details>` : ''}`
}

function libraryBody(p) {
  const lines = p.text.split('\n')
  if (p.text.length < 720 && lines.length < 13) return promptBody(p)

  // Favour complete paragraphs and sentences over cutting the last line in half.
  const firstLines = lines.slice(0, 4).join('\n').trim()
  const paragraph = firstLines.split('\n\n', 1)[0]
  let preview = paragraph.length >= 80 ? paragraph : firstLines
  if (preview.length > 240) {
    const lead = preview.slice(0, 240)
    const end = [...lead.matchAll(/[.!?](?=\s|$)/g)].at(-1)?.index
    preview = end >= 64 ? lead.slice(0, end + 1) : lead.replace(/\s+\S*$/, '') + '…'
  }
  const count = p.text.split(/\s+/).length.toLocaleString('en')
  return `<div class="preview">${annotate(preview)}</div>
    <details class="full">
      <summary><span>Read full prompt (${count} words)</span><span>Show less</span></summary>
      ${promptBody(p)}
    </details>`
}

function advice(p) {
  return `<div class="advice">
    <img src="/reading-cat.svg" width="64" height="51" alt="JRR Token" />
    <p>${annotate(guidance[p.slug])}</p>
  </div>`
}

function renderPick(p) {
  const short = !p.reference && !p.text.includes('\n') && p.text.length <= 140
  const title = short ? `<q class="text">${annotate(p.text)}</q>` : escape(p.title)
  return `<h2 id="question" tabindex="-1">${title}</h2>
    <footer>${credits(p)}${damage(p.damage)}</footer>
    ${advice(p)}
    ${short ? '' : `<div class="excerpt">${promptBody(p)}</div>`}`
}

function card(p, id, { text, freshness, label, def }) {
  return `<article id="${p.slug}" tabindex="-1" ${tag(p.category)}>
    <button class="copy" id="copy-${id}" aria-labelledby="copy-${id} title-${id}" aria-live="polite">${icons.copy}${p.reference ? 'Copy with rules' : 'Copy'}</button>
    <div class="category"><span class="chip">${icons[categories[p.category]]}${p.category}</span>${p.label ? `<span class="label">${escape(p.label)}</span>` : ''}</div>
    <h2 id="title-${id}">${escape(p.title)}</h2>
    ${libraryBody(p)}
    <footer>
      <div class="byline">${credits(p)}</div>
      <span tabindex="0" class="age ${freshness}" role="img" aria-label="${label}" data-def="${escape(def)}">${text}</span>
      ${damage(p.damage)}
      ${guidance?.[p.slug] ? `<button class="why" id="why-${id}" aria-labelledby="why-${id} title-${id}" aria-expanded="false" aria-controls="note-${id}">${icons['paw-print']}Why run this?</button>` : ''}
    </footer>
    ${guidance?.[p.slug] ? `<div id="note-${id}" hidden></div>` : ''}
    ${repeat(p.repeat)}
  </article>`
}

let copyAttempt
function resetCopy() {
  if (!copyAttempt) return
  clearTimeout(copyAttempt.timer)
  copyAttempt.button.innerHTML = copyAttempt.original
  copyAttempt = null
}
async function copy(button, p) {
  const text = p.reference ? `${p.text}\n\n${p.reference}` : p.text
  resetCopy()
  const attempt = { button, original: button.innerHTML, focus: document.activeElement }
  copyAttempt = attempt
  try {
    await navigator.clipboard.writeText(text)
    if (attempt !== copyAttempt) return
    button.innerHTML = icons['paw-print'] + 'Copied'
    attempt.timer = setTimeout(resetCopy, 1800)
  } catch {
    if (attempt !== copyAttempt) return
    if (document.activeElement !== attempt.focus) {
      button.textContent = 'Copy failed'
      attempt.timer = setTimeout(resetCopy, 1800)
      return
    }
    button.textContent = 'Copy manually'
    const article = button.closest('article')
    if (p.reference) {
      const field = document.createElement('textarea')
      field.ariaLabel = 'Prompt and rules to copy'
      field.readOnly = true
      field.value = text
      const excerpt = article.querySelector('.excerpt')
      // Keep the dialog actions under the pointer when leaving the manual selection.
      if (excerpt) excerpt.append(field)
      else article.querySelector('h2').after(field)
      field.onblur = () => {
        field.remove()
        if (attempt === copyAttempt) resetCopy()
      }
      field.focus()
      field.select()
      field.scrollTop = 0
      if (excerpt) excerpt.scrollIntoView({ block: 'start' })
    } else {
      const full = article.querySelector('.full')
      if (full) full.open = true
      getSelection().selectAllChildren(article.querySelector('.text'))
    }
  }
}

const all = 'All prompts'
let category = all
const view = { sort: 'newest', hideOld: false, light: false }
results.textContent = ''
const entries = (glossary ? [] : prompts).map((p, id) => {
  const stamp = age(p)
  results.insertAdjacentHTML('beforeend', card(p, id, stamp))
  const article = results.lastElementChild
  const button = article.querySelector('.copy')
  button.onclick = () => copy(button, p)
  const why = article.querySelector('.why')
  if (why) {
    const note = article.querySelector(`#note-${id}`)
    why.onclick = () => {
      if (!note.hasChildNodes()) note.innerHTML = advice(p)
      note.hidden = !note.hidden
      why.ariaExpanded = String(!note.hidden)
      if (!note.hidden) note.scrollIntoView({ block: 'nearest' })
    }
  }
  const full = article.querySelector('.full')
  const index = [
    p.title,
    p.text,
    p.category,
    p.author,
    ...p.sources,
    p.note,
    p.tags,
    p.publishedAt,
    p.label,
    p.edited,
    p.reference,
    p.coder ? 'Coder’s wording' : '',
  ]
    .join(' ')
    .toLowerCase()
  return {
    article,
    index,
    category: p.category,
    full,
    body: full ? p.text.toLowerCase() : null,
    reference: p.reference?.toLowerCase(),
    publishedAt: p.publishedAt,
    approximate: p.approximate,
    old: stamp.freshness === 'old',
    damage: p.damage.level,
  }
})
const leadingTerms = document.createElement('dl')
const relatedTerms = document.createElement('dl')
const definitions = words.toSorted((a, b) => a.localeCompare(b)).map((word) => {
  const row = document.createElement('div')
  row.innerHTML = `<dt>${escape(word)}</dt><dd>${escape(terms[word])}</dd>`
  return { row, term: word.toLowerCase(), index: `${word} ${terms[word]}`.toLowerCase() }
})
const empty = document.createElement('p')
const message = new Text()
const clear = document.createElement('button')
empty.className = 'empty'
// JRR Token's head from the logo, cropped below the nose.
empty.innerHTML = `<span class="peek" aria-hidden="true"><svg viewBox="0 1 32 21">${$('.brand .face').outerHTML}</svg></span>`
empty.append(message, clear)
results.append(leadingTerms, empty, relatedTerms)
const authors = document.querySelectorAll('.authors button')
const filters = $('#filters')
if (filters) {
  $('aside').hidden = false
  const filter = (name) =>
    `<button data-name="${name}" ${tag(name)}>${icons[categories[name]]}${name}<small></small></button>`
  filters.innerHTML =
    filter(all) +
    Object.entries(families)
      .map(([family, names]) => `<h3 ${tag(names[0])}>${family}</h3>${names.map(filter).join('')}`)
      .join('')
  filters.onclick = (e) => {
    const button = e.target.closest('button')
    if (!button) return
    category = button.dataset.name
    if (matchMedia('(max-width: 700px)').matches) {
      $('aside details').open = false
      const summary = $('aside summary')
      summary.focus({ preventScroll: true })
      summary.scrollIntoView({ block: 'nearest' })
    }
    showResults()
  }
  $('#view').innerHTML =
    `<button aria-pressed="false" data-sort="newest">${icons['arrow-down-wide-narrow']}Newest first</button>
    <button aria-pressed="false" data-sort="damage" title="Highest estimated token use first">${icons.flame}Most tokens first</button>
    <button data-name="hideOld" title="Hide prompts aged 274 days or more">${icons['eye-off']}Last 9 months</button>
    <button data-name="light">${icons.feather}Low token use</button>`
  // Approximate cards sort by their saved date, after exact cards from the same day.
  const newest = (a, b) => b.publishedAt.localeCompare(a.publishedAt) || a.approximate - b.approximate
  const sorts = { newest, damage: (a, b) => b.damage - a.damage || newest(a, b) }
  const sort = () => {
    for (const other of $('#view').querySelectorAll('[data-sort]'))
      other.ariaPressed = String(other.dataset.sort === view.sort)
    leadingTerms.after(...entries.toSorted(sorts[view.sort]).map((entry) => entry.article))
  }
  sort()
  $('#view').onclick = (e) => {
    const button = e.target.closest('button')
    if (!button) return
    const { name, sort: choice } = button.dataset
    if (choice) {
      // Newest first is the default, so turning another sort off returns to it.
      view.sort = view.sort === choice ? 'newest' : choice
      sort()
    } else {
      view[name] = !view[name]
    }
    showResults()
  }
}

function showResults() {
  render()
  if (results.getBoundingClientRect().top < 0) results.scrollIntoView({ block: 'start' })
}

const countLabel = (n, noun) => `${n} ${noun}${n === 1 ? '' : 's'}`
let previousQuery
function render() {
  hideTerm()
  resetCopy()
  const query = search.value.trim().toLowerCase()
  for (const author of authors)
    author.ariaPressed = String(query === author.textContent.toLowerCase())
  const counts = Object.fromEntries(Object.keys(categories).map((name) => [name, 0]))
  let hasMatches = false
  for (const entry of entries) {
    const found = entry.index.includes(query)
    hasMatches ||= found
    const match = found && !(view.hideOld && entry.old) && !(view.light && entry.damage > 2)
    if (match) {
      counts[all]++
      counts[entry.category]++
    }
    entry.article.toggleAttribute('hidden', !match || (category !== all && entry.category !== category))
    if (query !== previousQuery) {
      const inRules = !!query && entry.reference?.includes(query)
      if (entry.full) entry.full.open = !!query && (entry.body.includes(query) || inRules)
      if (entry.reference) entry.article.querySelector('.rules').open = !!inRules
    }
  }
  previousQuery = query
  for (const button of filters?.querySelectorAll('button') ?? []) {
    const name = button.dataset.name
    button.ariaPressed = String(name === category)
    const count = button.querySelector('small')
    if (count.textContent !== String(counts[name])) count.textContent = counts[name]
  }
  // A broad search puts definitions below the prompts, except for an exact term or its plural.
  const matches = glossary || query
    ? definitions.filter(({ term, index }) => index.includes(query) || term + 's' === query)
    : []
  const total = category === all ? matches.length : 0
  leadingTerms.replaceChildren()
  relatedTerms.replaceChildren()
  if (total) {
    const list = glossary || total <= 3 ? leadingTerms : relatedTerms
    for (const { term, row } of matches) {
      if (term === query || term + 's' === query) leadingTerms.prepend(row)
      else list.append(row)
    }
  }
  const termCount = countLabel(total, 'term')
  const promptCount = counts[category]
  if (glossary) {
    status.textContent = query ? `${termCount} found` : `${termCount} from the prompt library.`
  } else {
    $('#selection').textContent = category === all ? 'Categories' : category
    for (const button of $('#view').querySelectorAll('[data-name]'))
      button.ariaPressed = String(view[button.dataset.name])
    status.textContent = countLabel(promptCount, 'prompt') + (total ? `, ${termCount}` : '')
  }
  const filtered = hasMatches || (category !== all && matches.length > 0)
  empty.hidden = promptCount > 0 || (total > 0 && !filtered)
  if (!empty.hidden) {
    message.data = filtered
      ? 'Filters are hiding matches.'
      : glossary ? 'No matching terms.' : 'No matches.'
    clear.textContent = filtered ? 'Clear filters' : 'Clear search'
    clear.onclick = () => {
      if (filtered) {
        category = all
        view.hideOld = false
        view.light = false
      } else search.value = ''
      search.focus()
      render()
    }
  }
}
search.oninput = render
document.onkeydown = (e) => {
  if (e.key === '/' && e.target !== search && !e.metaKey && !e.ctrlKey && !$('#advisor').open) {
    e.preventDefault()
    search.focus()
  }
  if (e.key === 'Escape' && !tip.hidden) {
    // Dismiss the definition before the dialog beneath it.
    e.preventDefault()
    hideTerm()
  }
}
function hideTerm() {
  clearTimeout(hideTimer)
  activeTerm?.removeAttribute('aria-describedby')
  activeTerm = null
  tip.hidden = true
}
function showTerm(e) {
  if (!e.target.matches('.term, .age, .damage, .repeat')) return
  if (e.type === 'mouseover' && activeTerm === document.activeElement) return
  hideTerm()
  activeTerm = e.target
  activeTerm.setAttribute('aria-describedby', 'tip')
  tip.textContent = e.target.dataset.def
  positionTerm()
}
function positionTerm() {
  const r = activeTerm.getBoundingClientRect()
  const bounds = activeTerm.closest('.pick-content')?.getBoundingClientRect()
  tip.hidden = r.bottom <= (bounds?.top ?? 0) || r.top >= (bounds?.bottom ?? innerHeight)
  if (tip.hidden) return
  tip.style.left =
    Math.max(10, Math.min(innerWidth - tip.offsetWidth - 10, r.left + (r.width - tip.offsetWidth) / 2)) + 'px'
  // A rating sits immediately below the quoted prompt. Keep its terms tappable.
  const below = activeTerm.closest('footer') && innerHeight - r.bottom > tip.offsetHeight + 12
  const top = !below && r.top > tip.offsetHeight + 12 ? r.top - tip.offsetHeight - 8 : r.bottom + 8
  tip.style.top = Math.max(4, Math.min(top, innerHeight - tip.offsetHeight - 4)) + 'px'
}
for (const event of ['mouseover', 'focusin', 'click']) document.addEventListener(event, showTerm)
tip.onmouseenter = () => clearTimeout(hideTimer)
tip.onclick = hideTerm
for (const event of ['mouseout', 'focusout'])
  document.addEventListener(event, (e) => {
    if (e.target !== activeTerm && e.target !== tip) return
    if (event === 'mouseout' && activeTerm === document.activeElement) return
    if (event === 'mouseout') hideTimer = setTimeout(hideTerm, 160)
    else hideTerm()
  })
document.addEventListener('pointerdown', (e) => {
  if (e.target !== activeTerm && e.target !== tip) hideTerm()
})
function repositionTerm() {
  if (!activeTerm) return
  if (activeTerm === document.activeElement) positionTerm()
  else hideTerm()
}
document.addEventListener('scroll', repositionTerm, true)
window.addEventListener('resize', repositionTerm)
render()

// A card link clears only the search or filters that hide its card, then scrolls to and highlights it.
function reveal(id) {
  const entry = entries.find((e) => e.article.id === id)
  if (!entry) return
  if (!entry.index.includes(search.value.trim().toLowerCase())) search.value = ''
  if (category !== all && category !== entry.category) category = all
  if (entry.old) view.hideOld = false
  if (entry.damage > 2) view.light = false
  render()
  const { article } = entry
  if (entry.full) entry.full.open = true
  article.classList.remove('flash')
  void article.offsetWidth
  article.classList.add('flash')
  article.focus({ preventScroll: true })
  const smooth = !matchMedia('(prefers-reduced-motion: reduce)').matches
  article.scrollIntoView({ block: 'start', behavior: smooth ? 'smooth' : 'auto' })
}
function followCardLink(e) {
  const link = e.target.closest('a[href^="#"]')
  if (!link || e.metaKey || e.ctrlKey || e.shiftKey) return
  e.preventDefault()
  $('#advisor').close()
  history.pushState(null, '', link.hash)
  reveal(link.hash.slice(1))
}
results.addEventListener('click', followCardLink)
window.addEventListener('hashchange', () => reveal(location.hash.slice(1)))
// The web font changes card heights, so a shared link waits for it before scrolling.
if (location.hash) document.fonts.ready.then(() => reveal(location.hash.slice(1)))

if (!glossary) {
  for (const author of authors) {
    author.disabled = false
    author.onclick = (event) => {
      category = all
      view.hideOld = view.light = false
      search.value = author.ariaPressed === 'true' ? '' : author.textContent
      render()
      // A tap should leave room for the results instead of opening the soft keyboard.
      if (event.detail === 0) search.focus({ preventScroll: true })
      else search.blur()
      search.closest('label').scrollIntoView({ block: 'start' })
    }
  }
  const quote = $('.example q')
  quote.innerHTML = annotate(quote.textContent)
  $('.narration').addEventListener('click', followCardLink)
  if (goals?.length && guidance) {
    setupAdvisor({ goals, bySlug, icons, renderPick, copy, resetCopy, hideTerm })
    $('#advisor').addEventListener('click', followCardLink)
  }
}
