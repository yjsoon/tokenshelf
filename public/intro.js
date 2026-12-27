// The intro occupies the same space as the picker. Browsing is always available.
export function setupIntro(hideTerm) {
  const hero = document.querySelector('.welcome')
  const controls = hero.querySelector('.intro-controls')
  const play = controls.querySelector('.play-intro')
  const playing = controls.querySelector('.playing')
  const pause = controls.querySelector('.pause')
  const next = controls.querySelector('.next')
  const opening = hero.querySelector('.opening')
  const quote = hero.querySelector('.example')
  const form = hero.querySelector('form')
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const seenKey = 'tokenshelf-intro-v1'
  const duration = [0, 3350, 2600, 3800]
  let scene = 0
  let manual = false
  let timer, due, remaining
  let seen = false
  try { seen = localStorage.getItem(seenKey) === 'seen' } catch {}
  play.disabled = false
  const explanation = quote.querySelector('p')

  function setManual(value) {
    if (timer) {
      clearTimeout(timer)
      remaining = Math.max(0, due - performance.now())
      timer = null
    }
    manual = value
    hero.toggleAttribute('data-paused', manual && !reduced.matches)
    pause.title = pause.ariaLabel = value ? 'Resume intro' : 'Pause intro'
    if (!manual) {
      due = performance.now() + remaining
      timer = setTimeout(advance, remaining)
    }
  }

  function show(index) {
    const focus = document.activeElement
    hideTerm()
    clearTimeout(timer)
    timer = null
    scene = index
    remaining = duration[index]
    // Stepping forward while paused should show a completed drawing.
    hero.toggleAttribute('data-still', !!scene && manual)
    hero.dataset.scene = scene
    form.ariaHidden = String(!!scene)
    opening.ariaHidden = String(scene !== 1)
    quote.ariaHidden = String(scene < 2)
    explanation.ariaHidden = String(scene !== 3)
    play.hidden = !!scene
    playing.hidden = !scene
    if (scene) {
      next.textContent = scene === duration.length - 1 ? 'Choose a prompt' : 'Next'
      controls.querySelector('.skip').hidden = scene === duration.length - 1
      pause.hidden = reduced.matches
      setManual(manual || reduced.matches)
      if (focus === play) next.focus({ preventScroll: true })
    } else {
      hero.removeAttribute('data-paused')
      if (seen) play.lastChild.data = 'Replay intro'
      if (playing.contains(focus)) play.focus({ preventScroll: true })
    }
  }
  function advance() {
    show((scene + 1) % duration.length)
  }
  function finish() {
    if (scene) show(0)
  }
  function start() {
    seen = true
    try { localStorage.setItem(seenKey, 'seen') } catch {}
    manual = reduced.matches
    show(1)
  }

  const stage = hero.querySelector('.stage')
  form.addEventListener('change', () => {
    if (!reduced.matches) stage.classList.add('turning')
  })
  stage.querySelector('.leaf').onanimationend = () => stage.classList.remove('turning')
  play.onclick = start
  pause.onclick = () => setManual(!manual)
  next.onclick = advance
  controls.querySelector('.skip').onclick = finish
  quote.querySelector('a').addEventListener('click', finish)
  for (const event of ['focusin', 'pointermove', 'pointerdown']) {
    quote.addEventListener(event, (e) => {
      if (!manual && e.target.closest('.term, a')) setManual(true)
    })
  }
  document.addEventListener('visibilitychange', () => {
    if (scene && document.hidden) setManual(true)
  })
  reduced.addEventListener('change', finish)
  document.addEventListener('click', (event) => {
    if (!hero.contains(event.target)) finish()
  }, true)
  document.querySelector('input').addEventListener('focus', finish)
  window.addEventListener('hashchange', finish)
  if (!seen && !location.hash && !reduced.matches && !document.hidden) start()
  else show(0)
}
