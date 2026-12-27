import { budgets, candidates, makePicker } from './picker.mjs'

function fill(select, choices, initial) {
  for (const { name } of choices) select.add(new Option(name))
  // The visible words size the field in browsers without field-sizing: content.
  select.onchange = () => { select.previousElementSibling.textContent = select.value }
  select.selectedIndex = initial
  select.onchange()
  select.disabled = false
}

export function setupAdvisor({ goals, bySlug, icons, renderPick, copy, resetCopy, hideTerm }) {
  const form = document.querySelector('.welcome form')
  const { budget, goal, surprise, ask } = form.elements
  fill(budget, budgets, budgets.length - 1)
  const example = document.querySelector('.example a').hash.slice(1)
  fill(goal, goals, goals.findIndex((g) => g.picks.includes(example)))
  surprise.title = `A random prompt from JRR’s ${candidates(bySlug, goals).length} picks`
  ask.disabled = surprise.disabled = false

  const dialog = document.querySelector('#advisor')
  const tip = document.querySelector('#tip')
  dialog.innerHTML = `
    <button class="close" aria-label="Close">${icons.x}</button>
    <article class="pick">
      <div class="pick-content"></div>
      <div class="actions">
        <button class="primary take" aria-live="polite"></button>
        <button class="another">${icons.shuffle}Pick another</button>
        <a class="on-shelf">View in library</a>
      </div>
    </article>`
  const content = dialog.querySelector('.pick-content')
  const take = dialog.querySelector('.take')
  const another = dialog.querySelector('.another')
  dialog.querySelector('.close').onclick = () => dialog.close()
  dialog.onclick = (event) => {
    if (event.target !== dialog) return
    const r = dialog.getBoundingClientRect()
    if (event.clientX < r.left || event.clientX > r.right || event.clientY < r.top || event.clientY > r.bottom)
      dialog.close()
  }
  dialog.onclose = () => {
    if (dialog.open) return
    hideTerm()
    resetCopy()
    document.body.append(tip)
    content.replaceChildren()
  }

  // Keep each combination's place, even after closing the dialog or changing the selection.
  const draws = new Map()
  function recommend(limit, task) {
    const key = task ? limit.name + '/' + task.name : 'random'
    if (!draws.has(key)) {
      const choices = candidates(bySlug, task ? [task] : goals, limit)
      draws.set(key, makePicker(choices, { guided: !!task }))
    }
    const p = draws.get(key)()
    if (!p) return
    hideTerm()
    resetCopy()
    content.innerHTML = renderPick(p)
    take.innerHTML = icons.copy + (p.reference ? 'Copy with rules' : 'Copy prompt')
    take.onclick = () => copy(take, p)
    another.onclick = () => recommend(limit, task)
    dialog.querySelector('.on-shelf').href = '#' + p.slug
    if (!dialog.open) {
      // A native modal makes everything outside it inert, including the shared tooltip.
      dialog.append(tip)
      dialog.showModal()
    }
    content.scrollTop = 0
    content.querySelector('h2').focus({ preventScroll: true })
  }
  form.onsubmit = (event) => {
    event.preventDefault()
    recommend(budgets[budget.selectedIndex], goals[goal.selectedIndex])
  }
  surprise.onclick = () => recommend()
}
