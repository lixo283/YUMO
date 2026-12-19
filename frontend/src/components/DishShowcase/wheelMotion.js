import { createPainter, wrap } from './paintWheel.js'

const ease = (t) => t * t * (3 - 2 * t)

export function getScrollStep(distance, range, count) {
  if (count < 2 || range <= 0) return 0
  const progress = Math.min(1, Math.max(0, distance / range))
  return progress * Math.min(2, count - 1)
}

export function getBackdropMix(turn, count) {
  const base = Math.floor(turn)
  return {
    first: wrap(base, count),
    second: wrap(base + 1, count),
    mix: count === 1 ? 0 : ease(turn - base),
  }
}

export function mountWheel({ canvas, track, backdrops, dishes, onSelect }) {
  const count = dishes.length
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)')
  const controller = new AbortController()
  const { signal } = controller
  const layers = Array.from(backdrops.children)
  const photos = dishes.map(({ image }) => {
    const photo = new Image()
    photo.addEventListener('load', requestFrame, { signal })
    photo.src = image
    return photo
  })

  let painter
  let turn = 0
  let goal = 0
  let offset = 0
  let settled = 1
  let selected = -1
  let scrollStep = 0
  let dragging = null
  let idleTimer
  let frame
  let previousTime = 0
  let moving = false
  let transition = null

  function requestFrame() {
    if (!frame) frame = requestAnimationFrame(animate)
  }

  function animate(time) {
    frame = 0
    const elapsed = previousTime ? Math.min(50, time - previousTime) : 1000 / 60
    previousTime = time

    if (reduced.matches) {
      turn = goal
      transition = null
    } else if (transition) {
      const { from, start, duration } = transition
      const t = Math.max(0, (time - start) / duration)
      turn = t >= 1 ? goal : from + (goal - from) * ease(t)
      if (t >= 1) transition = null
    } else {
      turn += (goal - turn) * (1 - Math.exp(-elapsed / 60))
      if (Math.abs(goal - turn) < 0.001) turn = goal
    }

    const zoomTarget = moving || Math.abs(turn - goal) > 0.12 ? 0 : 1
    settled += (zoomTarget - settled) * (1 - Math.exp(-elapsed / 75))
    if (reduced.matches || Math.abs(zoomTarget - settled) < 0.005) settled = zoomTarget
    painter.draw(photos, turn, settled)

    const nearest = wrap(Math.round(turn), count)
    if (selected !== nearest) {
      selected = nearest
      onSelect(nearest)
    }

    const { first, second, mix } = getBackdropMix(turn, count)
    layers.forEach((layer, i) => {
      const opacity = i === first ? 1 - mix : i === second ? mix : 0
      if (opacity || layer.style.opacity !== '0') layer.style.opacity = String(opacity)
    })

    if (turn !== goal || settled !== zoomTarget) requestFrame()
    else previousTime = 0
  }

  function settle() {
    clearTimeout(idleTimer)
    goal = Math.round(goal)
    moving = false
    const distance = Math.abs(turn - goal)
    transition = distance < 0.01 ? null : {
      from: turn,
      start: performance.now(),
      duration: Math.min(560, 160 + distance * 260),
    }
    requestFrame()
  }

  function select(position) {
    goal = position
    offset = Math.round(goal) - scrollStep
    settle()
  }

  function readScroll() {
    if (reduced.matches || dragging || count < 2) return
    const bounds = track.getBoundingClientRect()
    if (bounds.bottom <= 0) return
    const range = bounds.height - canvas.clientHeight
    const nextStep = getScrollStep(-bounds.top, range, count)
    if (scrollStep === nextStep) return
    scrollStep = nextStep
    transition = null
    goal = scrollStep + offset
    moving = true
    clearTimeout(idleTimer)
    idleTimer = setTimeout(settle, 145)
    requestFrame()
  }

  function pointerDown(event) {
    if (!event.isPrimary || event.button !== 0 || count < 2) return
    const item = painter.hitTest(event, turn)
    if (item === null) return
    canvas.setPointerCapture(event.pointerId)
    dragging = { x: event.clientX, y: event.clientY, turn, item, id: event.pointerId }
  }

  function pointerMove(event) {
    if (!dragging || dragging.id !== event.pointerId) {
      canvas.style.cursor = painter.hitTest(event, turn) === null ? 'default' : 'grab'
      return
    }
    const dx = dragging.x - event.clientX
    const dy = dragging.y - event.clientY
    if (!dragging.axis) {
      if (Math.max(Math.abs(dx), Math.abs(dy)) < 8) return
      if (event.pointerType === 'touch' && Math.abs(dy) > Math.abs(dx)) return
      dragging.axis = Math.abs(dx) > Math.abs(dy) ? 'x' : 'y'
      clearTimeout(idleTimer)
      transition = null
      moving = true
      canvas.style.cursor = 'grabbing'
    }
    const distance = dragging.axis === 'x' ? dx : dy
    goal = dragging.turn + distance / painter.dragDistance
    if (reduced.matches) goal = Math.round(goal)
    requestFrame()
  }

  function pointerEnd(event) {
    if (dragging?.id !== event.pointerId) return
    if (dragging.axis) select(goal)
    else if (event.type === 'pointerup') select(dragging.item)
    dragging = null
    canvas.style.cursor = 'grab'
    readScroll()
  }

  function resize() {
    painter = createPainter(canvas, count)
    readScroll()
    requestFrame()
  }

  function keyDown(event) {
    if (!['ArrowLeft', 'ArrowRight'].includes(event.key) || event.altKey || event.ctrlKey || event.metaKey) return
    if (event.target.matches('input, textarea, select')) return
    if (event.target !== document.body && !track.contains(event.target)) return
    if (canvas.getBoundingClientRect().bottom < canvas.clientHeight / 2) return
    event.preventDefault()
    select(Math.round(goal) + (event.key === 'ArrowRight' ? 1 : -1))
  }

  const observer = new ResizeObserver(resize)
  observer.observe(canvas)
  canvas.addEventListener('pointerdown', pointerDown, { signal })
  canvas.addEventListener('pointermove', pointerMove, { signal })
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) {
    canvas.addEventListener(type, pointerEnd, { signal })
  }
  window.addEventListener('scroll', readScroll, { passive: true, signal })
  window.addEventListener('keydown', keyDown, { signal })
  reduced.addEventListener('change', resize, { signal })
  resize()

  return () => {
    controller.abort()
    observer.disconnect()
    clearTimeout(idleTimer)
    cancelAnimationFrame(frame)
  }
}
