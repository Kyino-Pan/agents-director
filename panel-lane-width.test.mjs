import assert from 'node:assert/strict'
import { test } from 'node:test'
import { mkdir } from 'node:fs/promises'
import { pageFor } from './panel-test-browser.mjs'
import { snapshot } from './panel.fixture.mjs'

const chosen = (page, width) =>
  page.waitForFunction(
    (width) =>
      Number(document.getElementById('lane-resizer').getAttribute('aria-valuenow')) === width &&
      document.getElementById('chart').viewBox.baseVal.width ===
        document.getElementById('plot').clientWidth,
    width
  )

async function dragFrom(page) {
  const box = await page.locator('#lane-resizer').boundingBox()
  const x = box.x + box.width / 2
  const y = box.y + 70
  await page.mouse.move(x, y)
  await page.mouse.down()
  return { x, y }
}

async function aligned(page) {
  await page.waitForFunction(() =>
    document.getAnimations().every((animation) => animation.playState !== 'running')
  )
  const result = await page.evaluate(() => {
    const $ = (id) => document.getElementById(id)
    const plot = $('plot').getBoundingClientRect()
    const chart = $('chart').getBoundingClientRect()
    const labels = document.querySelector('.labels').getBoundingClientRect()
    const { now, windowStart, agents, messages } = window.testSnapshot
    const start = Math.max(windowStart, now - 24 * 3600000)
    const x = (at) => 28 + ((at - start) / (now - start)) * (plot.width - 56)
    const errors = []
    const equal = (actual, expected, name) => {
      if (Math.abs(actual - expected) > 0.6) errors.push({ name, actual, expected })
    }
    equal(labels.right, plot.left, 'divider')
    equal($('axis').firstElementChild.offsetLeft, 28, 'start tick')
    equal($('axis').lastElementChild.offsetLeft, plot.width - 28, 'end tick')
    for (const target of document.querySelectorAll('.segment-target')) {
      const agent = agents.find((agent) => agent.id === target.dataset.agent)
      const segment = agent.segments[Number(target.dataset.segment)]
      const bar = target.querySelector('.segment')
      const left = x(Math.max(start, segment.start))
      equal(Number(bar.getAttribute('x')), left, 'bar start')
      equal(Number(bar.getAttribute('width')), x(Math.min(now, segment.end)) - left, 'bar duration')
      const lane = [...document.querySelectorAll('.lane')]
        .find((lane) => lane.dataset.agent === agent.id)
        .getBoundingClientRect()
      equal(chart.top + Number(bar.getAttribute('y')) + 3, lane.top + lane.height / 2, 'bar row')
    }
    for (const edge of document.querySelectorAll('.spawn, .message-target')) {
      const event = edge.classList.contains('spawn')
        ? agents.find((agent) => agent.id === edge.dataset.to).spawnedAt
        : messages.find((message) => message.id === edge.dataset.message).at
      equal(Number(edge.dataset.x), x(event), 'edge time')
      const path = edge.matches('path') ? edge : edge.querySelector('.message-path')
      const points = path
        .getAttribute('d')
        .match(/-?\d+(?:\.\d+)?/g)
        .map(Number)
      for (const [id, y] of [
        [edge.dataset.from, points[1]],
        [edge.dataset.to, points.at(-1)]
      ]) {
        if (!id || edge.dataset.from === edge.dataset.to) continue
        const lane = [...document.querySelectorAll('.lane')]
          .find((lane) => lane.dataset.agent === id)
          .getBoundingClientRect()
        equal(chart.top + y, lane.top + lane.height / 2, 'edge endpoint')
      }
    }
    return {
      errors,
      plotWidth: plot.width,
      overflow: document.documentElement.scrollWidth > innerWidth
    }
  })
  assert.deepEqual(result.errors, [])
  assert.equal(result.overflow, false)
  assert.ok(result.plotWidth >= Math.min(240, (await page.viewportSize()).width * 0.55) - 1)
}

test('divider drag saves once on release without requesting history or acting on lanes', async () => {
  const preferences = new Map()
  const { page, errors } = await pageFor({ preferences })
  try {
    const period = await page.locator('#period').textContent()
    const requests = await page.evaluate(() => snapshotRequests.length)
    const { x, y } = await dragFrom(page)
    await page.mouse.move(x + 140, y, { steps: 20 })
    await chosen(page, 340)
    assert.equal(preferences.has('view:lane-width'), false)
    assert.equal(
      await page.locator('.activity').evaluate((el) => el.classList.contains('resizing-lanes')),
      true
    )
    await page.mouse.up()
    await page.waitForFunction(() => !document.querySelector('.resizing-lanes'))
    assert.equal(preferences.get('view:lane-width'), 340)
    assert.equal(await page.evaluate(() => snapshotRequests.length), requests)
    assert.equal(await page.locator('#period').textContent(), period)
    assert.equal(await page.locator('#detail').isVisible(), false)
    assert.equal(await page.evaluate(() => window.navigationRequest), undefined)
    assert.equal(
      [...preferences.keys()].some((key) => key.startsWith('view:pinned-')),
      false
    )
    await aligned(page)
    assert.deepEqual(errors, [])
  } finally {
    await page.close()
  }
})

test('keyboard width survives reopening, clamps in sidebars and restores when widened', async () => {
  const preferences = new Map()
  const { page, errors } = await pageFor({ preferences })
  try {
    const divider = page.getByRole('separator', { name: 'Agent column width' })
    assert.equal(await divider.getAttribute('aria-orientation'), 'vertical')
    await divider.focus()
    await page.keyboard.press('ArrowRight')
    await chosen(page, 208)
    await page.keyboard.press('Shift+ArrowRight')
    await chosen(page, 240)
    await page.keyboard.press('ArrowLeft')
    await chosen(page, 232)
    await page.keyboard.press('End')
    await chosen(page, 480)
    await page.keyboard.press('Home')
    await chosen(page, 128)
    await page.keyboard.press('End')
    await chosen(page, 480)
    assert.equal(preferences.get('view:lane-width'), 480)
    for (const width of [360, 320, 800, 1440]) {
      await page.setViewportSize({ width, height: 820 })
      await chosen(page, width < 800 ? Math.floor(width * 0.45) : 480)
      assert.equal(preferences.get('view:lane-width'), 480)
      await aligned(page)
    }
    const reopened = await pageFor({ preferences, width: 1440 })
    await chosen(reopened.page, 480)
    assert.deepEqual(reopened.errors, [])
    await reopened.page.close()
    assert.deepEqual(errors, [])
  } finally {
    await page.close()
  }
})

test('Escape, pointer cancellation, lost capture and window blur restore the chosen width', async () => {
  const preferences = new Map([['view:lane-width', 280]])
  const { page, errors } = await pageFor({ preferences })
  try {
    for (const cancel of ['Escape', 'pointercancel', 'lostpointercapture', 'blur']) {
      const { x, y } = await dragFrom(page)
      await page.mouse.move(x + 70, y)
      await chosen(page, 350)
      if (cancel === 'Escape') await page.keyboard.press('Escape')
      else if (cancel === 'blur') await page.evaluate(() => window.dispatchEvent(new Event('blur')))
      else await page.locator('#lane-resizer').dispatchEvent(cancel)
      await page.mouse.up()
      await chosen(page, 280)
      assert.equal(preferences.get('view:lane-width'), 280)
      assert.equal(await page.locator('.resizing-lanes').count(), 0)
    }
    await page.locator('#lane-resizer').click()
    await chosen(page, 280)
    await page.locator('#lane-resizer').focus()
    await page.keyboard.press('ArrowRight')
    await chosen(page, 288)
    assert.deepEqual(errors, [])
  } finally {
    await page.close()
  }
})

test('divider pointer and keyboard focus use one line in both themes and layouts', async () => {
  for (const dark of [false, true]) {
    for (const width of [360, 1100]) {
      const { page, errors } = await pageFor({ dark, width })
      try {
        const divider = page.locator('#lane-resizer')
        const singleLine = async () => {
          const style = await divider.evaluate((el) => ({
            outline: getComputedStyle(el).outlineStyle,
            shadow: getComputedStyle(el).boxShadow,
            hitWidth: el.getBoundingClientRect().width,
            lineWidth: getComputedStyle(el, '::after').width,
            lineColor: getComputedStyle(el, '::after').backgroundColor
          }))
          assert.equal(style.outline, 'none')
          assert.equal(style.shadow, 'none')
          assert.equal(style.hitWidth, 10)
          assert.equal(style.lineWidth, '2px')
          assert.notEqual(style.lineColor, 'rgba(0, 0, 0, 0)')
        }
        const { x, y } = await dragFrom(page)
        await singleLine()
        await page.mouse.up()
        await page.mouse.move(20, 20)
        await singleLine()
        await page.mouse.move(x, y)
        await page.mouse.down()
        await page.mouse.move(x - 20, y, { steps: 8 })
        await singleLine()
        await page.mouse.up()
        await singleLine()
        await page.locator('#search').click()
        for (let i = 0; i < 100; i++) {
          await page.keyboard.press('Tab')
          if (await divider.evaluate((el) => el === document.activeElement)) break
        }
        assert.equal(await divider.evaluate((el) => el.matches(':focus-visible')), true)
        await singleLine()
        await page.keyboard.press('ArrowLeft')
        await singleLine()
        await page.keyboard.press('Shift+Tab')
        assert.equal(await divider.evaluate((el) => el === document.activeElement), false)
        assert.equal(
          await page.evaluate(() => getComputedStyle(document.activeElement).outlineStyle),
          'solid'
        )
        await page.keyboard.press('Tab')
        assert.equal(await divider.evaluate((el) => el === document.activeElement), true)
        await singleLine()
        assert.deepEqual(errors, [])
      } finally {
        await page.close()
      }
    }
  }
})

test('ordinary and compact layouts keep both edge endpoints and complete bars aligned in each theme', async () => {
  for (const dark of [false, true]) {
    const { page, errors } = await pageFor({ dark, data: snapshot })
    try {
      for (const compact of [false, true]) {
        if (compact) {
          await page.locator('#shorten-links').click()
          await page.waitForFunction(
            () => document.getElementById('shorten-links').getAttribute('aria-pressed') === 'true'
          )
        }
        const divider = page.locator('#lane-resizer')
        await divider.focus()
        for (const key of ['End', 'Home', 'Shift+ArrowRight']) {
          await page.keyboard.press(key)
          await chosen(page, key === 'End' ? 480 : key === 'Home' ? 128 : 160)
          await aligned(page)
        }
        if (process.env.ACTIVITY_SCREENSHOTS) {
          await mkdir(process.env.ACTIVITY_SCREENSHOTS, { recursive: true })
          await page.screenshot({
            path: `${process.env.ACTIVITY_SCREENSHOTS}/lane-width-${dark ? 'dark' : 'light'}-${compact ? 'compact' : 'normal'}.png`
          })
        }
      }
      assert.deepEqual(errors, [])
    } finally {
      await page.close()
    }
  }
})

test('continuous divider movement reprojects at most 60 times per second on fast displays', async (t) => {
  for (const rate of [60, 144, 240]) {
    const preferences = new Map()
    const { page, errors } = await pageFor({ preferences })
    try {
      const { x, y } = await dragFrom(page)
      const result = await page.evaluate(
        ({ rate, x, y }) => {
          const nativeFrame = window.requestAnimationFrame
          const nativeCancel = window.cancelAnimationFrame
          const callbacks = new Map()
          let id = 100000
          window.requestAnimationFrame = (callback) => {
            callbacks.set(++id, callback)
            return id
          }
          window.cancelAnimationFrame = (id) => callbacks.delete(id)
          const chart = document.getElementById('chart')
          const divider = document.getElementById('lane-resizer')
          const draws = []
          const origin = performance.now()
          const requests = window.snapshotRequests.length
          const step = (tick, delta) => {
            if (delta !== undefined)
              divider.dispatchEvent(
                new PointerEvent('pointermove', {
                  pointerId: 1,
                  clientX: x + delta,
                  clientY: y,
                  bubbles: true,
                  cancelable: true
                })
              )
            const before = chart.firstElementChild
            const at = origin + (tick * 1000) / rate
            const batch = [...callbacks.values()]
            callbacks.clear()
            for (const callback of batch) callback(at)
            if (before !== chart.firstElementChild) draws.push(at)
          }
          for (let tick = 1; tick <= rate * 2; tick++)
            step(tick, tick <= rate ? (tick * 200) / rate : 200 - ((tick - rate) * 100) / rate)
          step(rate * 2 + 8)
          window.requestAnimationFrame = nativeFrame
          window.cancelAnimationFrame = nativeCancel
          return {
            draws,
            width: Number(divider.getAttribute('aria-valuenow')),
            requests: window.snapshotRequests.length - requests
          }
        },
        { rate, x, y }
      )
      assert.equal(result.width, 300)
      assert.equal(result.requests, 0)
      assert.equal(preferences.has('view:lane-width'), false)
      const peak = Math.max(
        ...result.draws.map(
          (at) => result.draws.filter((other) => other > at - 1000 + 0.001 && other <= at).length
        )
      )
      assert.ok(peak <= 60, JSON.stringify({ rate, peak }))
      assert.ok(result.draws.length >= 75)
      await page.mouse.move(x + 100, y)
      await page.mouse.up()
      assert.equal(preferences.get('view:lane-width'), 300)
      assert.deepEqual(errors, [])
      t.diagnostic(
        JSON.stringify({
          displayHz: rate,
          plotUpdates: result.draws.length,
          peakUpdatesPerSecond: peak
        })
      )
    } finally {
      await page.close()
    }
  }
})
