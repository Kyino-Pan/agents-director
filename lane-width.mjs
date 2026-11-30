export const MIN_LANE_WIDTH = 128
export const MAX_LANE_WIDTH = 480

// Keep the chosen width separate from the space available in a sidebar. A
// temporary narrow viewport must not overwrite the user's wider preference.
export function installLaneWidth({ grid, handle, viewport, preferences, render }) {
  const activity = grid.closest('.activity')
  let preferred = preferences.laneWidth
  let drag = null
  let width = 0
  let minimum = MIN_LANE_WIDTH
  let maximum = MAX_LANE_WIDTH

  function apply() {
    const available = viewport.clientWidth
    if (!available) return
    maximum = Math.max(
      1,
      Math.floor(Math.min(MAX_LANE_WIDTH, Math.max(available - 240, available * 0.45)))
    )
    minimum = Math.min(MIN_LANE_WIDTH, maximum)
    width = Math.round(
      Math.max(minimum, Math.min(maximum, preferred ?? Math.min(200, available * 0.28)))
    )
    grid.style.setProperty('--lane-width', `${width}px`)
    handle.setAttribute('aria-valuemin', String(minimum))
    handle.setAttribute('aria-valuemax', String(maximum))
    handle.setAttribute('aria-valuenow', String(width))
  }

  function move(event) {
    if (event.pointerId !== drag?.id) return
    event.preventDefault()
    preferred = Math.max(minimum, Math.min(maximum, drag.width + event.clientX - drag.x))
    render()
  }

  function finish(commit, repaint = true) {
    if (!drag) return
    const { id, original } = drag
    drag = null
    activity.classList.remove('resizing-lanes')
    if (commit) preferences.set({ laneWidth: Math.round(preferred) })
    else preferred = original
    if (handle.hasPointerCapture(id)) handle.releasePointerCapture(id)
    if (repaint) render()
  }

  handle.addEventListener('pointerdown', (event) => {
    if (drag || !event.isPrimary || event.button !== 0) return
    event.preventDefault()
    event.stopPropagation()
    apply()
    handle.focus({ preventScroll: true })
    drag = { id: event.pointerId, x: event.clientX, width, original: preferred }
    // Clicking the divider without moving keeps a responsive default intact.
    preferred = width
    activity.classList.add('resizing-lanes')
    handle.setPointerCapture(event.pointerId)
  })
  handle.addEventListener('pointermove', move)
  handle.addEventListener('pointerup', (event) => {
    if (event.pointerId !== drag?.id) return
    event.preventDefault()
    event.stopPropagation()
    move(event)
    finish(preferred !== drag.original && preferred !== drag.width)
  })
  const cancel = () => finish(false)
  handle.addEventListener('pointercancel', cancel)
  handle.addEventListener('lostpointercapture', cancel)
  window.addEventListener('blur', cancel)
  handle.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && drag) {
      event.preventDefault()
      event.stopPropagation()
      cancel()
      return
    }
    if (drag || !['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return
    event.preventDefault()
    event.stopPropagation()
    apply()
    const step = event.shiftKey ? 32 : 8
    const next =
      event.key === 'Home'
        ? minimum
        : event.key === 'End'
          ? maximum
          : Math.max(minimum, Math.min(maximum, width + (event.key === 'ArrowLeft' ? -step : step)))
    if (next === width) return
    preferred = next
    preferences.set({ laneWidth: preferred }, true)
    render()
  })
  handle.addEventListener('keyup', (event) => {
    if (['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) void preferences.flush()
  })
  for (const name of ['click', 'dblclick', 'contextmenu', 'wheel']) {
    handle.addEventListener(
      name,
      (event) => {
        event.preventDefault()
        event.stopPropagation()
      },
      { passive: false }
    )
  }
  apply()
  return {
    apply,
    get dragging() {
      return drag !== null
    },
    dispose() {
      finish(false, false)
      window.removeEventListener('blur', cancel)
    }
  }
}
