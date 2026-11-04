import { chromium } from 'playwright'
import { mkdir, writeFile } from 'node:fs/promises'
import assert from 'node:assert/strict'
import path from 'node:path'

// Focused local regression checks. No forms are filled or submitted.
const base = (process.env.QA_URL || 'http://127.0.0.1:4174').replace(/\/$/, '')
const origin = new URL(base)
assert.ok(['127.0.0.1', 'localhost', '[::1]'].includes(origin.hostname), 'QA_URL must point to a local preview')
const out = process.env.QA_OUTPUT || 'qa-output/branches'
const chrome = process.env.QA_CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
await mkdir(out, { recursive: true })

const checks = [], failures = [], errors = [], consoleErrors = [], badResponses = [], blockedRequests = [], screenshots = [], metrics = {}
const check = (name, passed, details) => {
  checks.push({ name, passed: Boolean(passed), ...(details === undefined ? {} : { details }) })
  if (!passed) failures.push(name)
}
const browser = await chromium.launch({
  executablePath: chrome,
  headless: true,
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--no-sandbox'],
})
const context = await browser.newContext({ viewport: { width: 1440, height: 960 }, deviceScaleFactor: 1 })
await context.route('**/*', async route => {
  const request = route.request(), url = new URL(request.url())
  if (['data:', 'blob:'].includes(url.protocol)) return route.continue()
  if (url.origin !== origin.origin || /^\/(?:api|erp)(?:\/|$)/i.test(url.pathname) || !['GET', 'HEAD'].includes(request.method())) {
    blockedRequests.push({ method: request.method(), url: request.url() })
    return route.abort('blockedbyclient')
  }
  return route.continue()
})
const page = await context.newPage()
page.on('pageerror', error => errors.push(error.message))
page.on('console', message => { if (message.type() === 'error') consoleErrors.push(message.text()) })
page.on('response', response => { if (response.status() >= 400) badResponses.push({ status: response.status(), url: response.url() }) })

const overflow = () => page.evaluate(() => ({ width: innerWidth, scrollWidth: document.documentElement.scrollWidth, passed: document.documentElement.scrollWidth <= innerWidth + 1 }))
const checkOverflow = async label => {
  const dimensions = await overflow()
  check(`No horizontal overflow: ${label}`, dimensions.passed, dimensions)
}
const waitHome = async () => {
  await page.locator('#hero-title').waitFor({ state: 'visible' })
  await page.locator('.shops-preview').waitFor({ state: 'attached' })
}
const goHome = async () => {
  await page.goto(base + '/', { waitUntil: 'networkidle' })
  await waitHome()
}
const decodeVisibleImages = async () => page.locator('img').evaluateAll(async images => {
  const visible = images.filter(img => {
    const rect = img.getBoundingClientRect(), style = getComputedStyle(img)
    return rect.top < innerHeight && rect.bottom > 0 && rect.width > 0 && rect.height > 0 && style.visibility !== 'hidden' && style.display !== 'none'
  })
  await Promise.all(visible.map(img => img.decode().catch(() => {})))
  return visible.map(img => ({ src: img.currentSrc || img.src, loaded: img.complete && img.naturalWidth > 0 }))
})
const checkVisibleImages = async label => {
  const images = await decodeVisibleImages()
  check(`Visible images load: ${label}`, images.every(img => img.loaded), images)
}

const revealShops = async () => {
  const section = page.locator('.shops-preview')
  await section.scrollIntoViewIfNeeded()
  // Visit each reveal while preserving the production CSS and responsive layout.
  for (const reveal of await section.locator('.reveal').all()) {
    await reveal.scrollIntoViewIfNeeded()
    await page.waitForFunction(el => el.classList.contains('is-revealed'), await reveal.elementHandle())
  }
  await section.scrollIntoViewIfNeeded()
  await page.waitForFunction(() => [...document.querySelectorAll('.shops-preview .reveal')].every(el => getComputedStyle(el).opacity === '1'))
  await section.locator('img.branch-photo').evaluateAll(async images => {
    await Promise.all(images.map(img => img.decode().catch(() => {})))
  })
  return section
}

const branchMetrics = async () => page.locator('.shop-preview-card').evaluateAll(cards => cards.map(card => {
  const img = card.querySelector('img.branch-photo')
  if (!img) return { href: card.getAttribute('href'), missingPhoto: true }
  const rect = img.getBoundingClientRect(), cardRect = card.getBoundingClientRect(), style = getComputedStyle(img)
  let opacity = 1, visible = true
  for (let element = img; element; element = element.parentElement) {
    const computed = getComputedStyle(element)
    opacity *= Number(computed.opacity)
    visible &&= computed.visibility !== 'hidden' && computed.display !== 'none'
  }
  return {
    href: card.getAttribute('href'), title: card.querySelector('h3')?.textContent,
    src: img.currentSrc || img.src, alt: img.alt, loaded: img.complete && img.naturalWidth > 0,
    naturalWidth: img.naturalWidth, naturalHeight: img.naturalHeight,
    objectFit: style.objectFit, opacity, visible, transform: style.transform,
    image: { x: rect.x, y: rect.y, width: rect.width, height: rect.height },
    card: { x: cardRect.x, y: cardRect.y, width: cardRect.width, height: cardRect.height },
  }
}))

const expectedBranches = [
  { id: 'elpro-city-square-mall', name: 'Elpro City Square Mall' },
  { id: 'westend-mall', name: 'Westend Mall' },
]

const checkBranches = async width => {
  const section = await revealShops()
  const photos = await branchMetrics()
  metrics[`branches${width}`] = photos
  check(`Exactly two photographic branch cards at ${width}`, photos.length === 2 && photos.every(photo => !photo.missingPhoto), photos)
  check(`Both branch photographs decode at ${width}`, photos.length === 2 && photos.every(photo => photo.loaded && photo.naturalWidth > 300 && photo.naturalHeight > 150))
  check(`Branch photographs use distinct sources at ${width}`, photos.length === 2 && new Set(photos.map(photo => photo.src)).size === 2)
  check(`Branch photographs have descriptive alt text at ${width}`, photos.every(photo => photo.alt && photo.alt.length > 10))
  check(`Branch photographs remain visible at ${width}`, photos.length === 2 && photos.every(photo => photo.visible && photo.opacity >= 0.8 && photo.image.width >= 250 && photo.image.height >= 200), photos.map(photo => ({ title: photo.title, opacity: photo.opacity, visible: photo.visible, image: photo.image })))
  check(`Branch photographs use object-fit cover at ${width}`, photos.length === 2 && photos.every(photo => photo.objectFit === 'cover'))
  check(`No architectural placeholder remains inside branch cards at ${width}`, await page.locator('.shop-preview-card .architectural-scene, .shop-preview-card .arch-window, .shop-preview-card .arch-floor').count() === 0)
  check(`Branch cards link to their individual shop targets at ${width}`, photos.length === 2 && expectedBranches.every((branch, i) => photos[i].href === `/shops#${branch.id}` && photos[i].title === branch.name))
  const layout = await page.locator('.shop-preview-grid').evaluate(grid => {
    const rects = [...grid.querySelectorAll('.shop-preview-card')].map(card => card.getBoundingClientRect())
    return { columns: getComputedStyle(grid).gridTemplateColumns, cards: rects.map(rect => ({ x: rect.x, y: rect.y, width: rect.width, height: rect.height })) }
  })
  const [first, second] = layout.cards
  check(`Branch grid uses ${width < 700 ? 'one column' : 'two columns'} at ${width}`, layout.cards.length === 2 && (width < 700
    ? Math.abs(first.x - second.x) < 1 && Math.abs(first.width - second.width) < 1 && second.y >= first.y + first.height
    : Math.abs(first.y - second.y) < 1 && second.x >= first.x + first.width), layout)
  if (width < 700) check(`Mobile branch links provide large tap targets at ${width}`, photos.every(photo => photo.card.width >= 44 && photo.card.height >= 44))
  await checkOverflow(`branch section at ${width}`)
  await checkVisibleImages(`branch section at ${width}`)
  // A section capture includes both vertically stacked mobile cards without altering CSS.
  const screenshotPath = path.join(out, `home-branches-${width}.png`)
  const originalViewport = page.viewportSize()
  const sectionHeight = await section.evaluate(element => Math.ceil(element.getBoundingClientRect().height))
  await page.setViewportSize({ width, height: Math.max(originalViewport.height, sectionHeight) })
  await section.evaluate(element => window.scrollTo({ top: element.getBoundingClientRect().top + scrollY, behavior: 'instant' }))
  await page.evaluate(() => { if (document.activeElement instanceof HTMLElement) document.activeElement.blur() })
  await section.screenshot({ path: screenshotPath, animations: 'disabled' })
  screenshots.push(path.resolve(screenshotPath))
  check(`Both photographed cards are contained in the ${width} screenshot`, await section.evaluate(sectionElement => {
    const sectionRect = sectionElement.getBoundingClientRect()
    return [...sectionElement.querySelectorAll('img.branch-photo')].length === 2 && [...sectionElement.querySelectorAll('img.branch-photo')].every(img => {
      const rect = img.getBoundingClientRect()
      return rect.top >= sectionRect.top && rect.bottom <= sectionRect.bottom && rect.left >= sectionRect.left && rect.right <= sectionRect.right && img.complete && img.naturalWidth > 0
    })
  }))
  await page.setViewportSize(originalViewport)
  if (width >= 700) {
    const photo = page.locator('.shop-preview-card img.branch-photo').first()
    await page.locator('.shop-preview-card').first().hover()
    await page.waitForTimeout(850)
    const scale = await photo.evaluate(img => {
      const matrix = new DOMMatrixReadOnly(getComputedStyle(img).transform)
      return Math.hypot(matrix.a, matrix.b)
    })
    check('Desktop branch photograph hover scales to approximately 1.03', scale >= 1.025 && scale <= 1.04, { scale })
    await page.mouse.move(0, 0)
    await page.waitForTimeout(850)
  }
  for (let i = 0; i < expectedBranches.length; i++) {
    const branch = expectedBranches[i]
    await page.locator('.shop-preview-card').nth(i).click()
    await page.waitForURL(url => url.pathname === '/shops' && url.hash === '#' + branch.id)
    const target = page.locator('#' + branch.id)
    await target.waitFor({ state: 'visible' })
    check(`Branch card reaches ${branch.name} at ${width}`, await target.getByRole('heading', { name: branch.name, exact: true }).count() === 1)
    const scrolledToTarget = await page.waitForFunction(id => {
      const targetElement = document.getElementById(id)
      if (!targetElement) return false
      const rect = targetElement.getBoundingClientRect()
      const heading = targetElement.querySelector('h2')?.getBoundingClientRect()
      const nav = document.querySelector('.navigation')?.getBoundingClientRect()
      return scrollY > 0 && rect.top >= (nav?.bottom || 0) - 2 && rect.top < innerHeight * 0.6 && heading && heading.bottom < innerHeight
    }, branch.id, { timeout: 5000 }).then(() => true).catch(() => false)
    const targetPosition = await target.evaluate(element => ({ scrollY, top: element.getBoundingClientRect().top, viewportHeight: innerHeight }))
    check(`Branch link scrolls to ${branch.name} at ${width}`, scrolledToTarget, targetPosition)
    await checkOverflow(`shop target ${branch.id} at ${width}`)
    await goHome()
    await revealShops()
  }
}

const destinations = [
  { name: 'Products', route: '/products' },
  { name: 'Categories', route: '/categories' },
  { name: 'Our Shops', route: '/shops' },
  { name: 'About', route: '/about' },
  { name: 'Let’s talk', route: '/contact', enquire: true },
]
const checkNavigation = async width => {
  for (const destination of destinations) {
    await goHome()
    let link
    if (destination.enquire) link = page.locator('.navigation .nav-enquire')
    else if (width < 700) {
      const toggle = page.getByRole('button', { name: 'Open navigation', exact: true })
      await toggle.click()
      await page.locator('.mobile-menu').waitFor({ state: 'visible' })
      link = page.locator(`.mobile-menu a[href="${destination.route}"]`)
    } else link = page.locator('.desktop-nav').getByRole('link', { name: destination.name, exact: true })
    check(`${destination.name} navigation link is available at ${width}`, await link.isVisible() && await link.getAttribute('href') === destination.route)
    if (width < 700) {
      const size = await link.boundingBox()
      check(`${destination.name} navigation target is usable at ${width}`, size && size.width >= 44 && size.height >= 40, size)
    }
    await link.click()
    await page.waitForURL(url => url.pathname === destination.route)
    await page.locator('main h1').waitFor({ state: 'visible' })
    check(`${destination.name} navigation reaches its page at ${width}`, await page.locator('main h1').count() === 1)
    if (width < 700) check(`Mobile navigation closes after ${destination.name}`, !await page.locator('.mobile-menu').isVisible())
    await checkOverflow(`${destination.name} at ${width}`)
    await checkVisibleImages(`${destination.name} at ${width}`)
  }
}

try {
  await page.goto(base + '/', { waitUntil: 'domcontentloaded' })
  const intro = page.getByRole('dialog', { name: 'ANICRAZE introduction', exact: true })
  await intro.waitFor({ state: 'visible', timeout: 5000 })
  check('Fresh session displays the introduction', await intro.isVisible())
  check('Introduction has a visible skip control', await intro.getByRole('button', { name: 'Skip intro' }).isVisible())
  await page.locator('.splash').waitFor({ state: 'detached', timeout: 5500 })
  await waitHome()
  check('Introduction records completion for the session', await page.evaluate(() => sessionStorage.getItem('anicraze-intro')) === 'seen')
  await page.reload({ waitUntil: 'networkidle' })
  await waitHome()
  check('Reload does not replay the completed introduction', await intro.count() === 0)
  check('Homepage has its main heading', await page.getByRole('heading', { level: 1, name: 'Your world. Your fandom.' }).count() === 1)
  check('Homepage retains all ten selected hero products', await page.locator('.showroom .sr-only ol li').count() === 10)
  await page.waitForFunction(() => {
    const fallback = document.querySelector('.scene-fallback.is-visible img')
    const canvas = document.querySelector('.webgl-stage canvas')
    return Boolean(canvas || (fallback?.complete && fallback.naturalWidth > 0))
  }, undefined, { timeout: 10000 })
  await page.waitForTimeout(1800)
  const hero = await page.evaluate(() => ({
    canvas: Boolean(document.querySelector('.webgl-stage canvas')),
    fallback: Boolean(document.querySelector('.scene-fallback.is-visible img')?.naturalWidth),
    canvasBounds: (() => { const r = document.querySelector('.webgl-stage canvas')?.getBoundingClientRect(); return r ? { width: r.width, height: r.height } : null })(),
  }))
  metrics.hero = hero
  check('Homepage provides a WebGL hero or loaded DOM fallback', Boolean((hero.canvas && hero.canvasBounds.width > 0 && hero.canvasBounds.height > 0) || hero.fallback), hero)
  for (const width of [1440, 390]) {
    await page.setViewportSize({ width, height: width < 700 ? 844 : 960 })
    await goHome()
    await checkOverflow(`homepage at ${width}`)
    await checkVisibleImages(`homepage at ${width}`)
    await checkBranches(width)
    await checkNavigation(width)
  }
  await page.goto(base + '/?webgl=off', { waitUntil: 'networkidle' })
  await waitHome()
  const fallback = page.locator('.scene-fallback.is-visible img')
  await fallback.evaluate(async img => { await img.decode() })
  check('Explicit WebGL-off mode keeps a loaded DOM hero', await fallback.evaluate(img => img.complete && img.naturalWidth > 0) && await page.locator('.webgl-stage canvas').count() === 0)
  check('No uncaught browser errors', errors.length === 0, errors)
  check('No browser console errors', consoleErrors.length === 0, consoleErrors)
  check('No failed HTTP responses', badResponses.length === 0, badResponses)
  check('No external, API, or mutating requests', blockedRequests.length === 0, blockedRequests)
} catch (error) {
  failures.push(error.message)
  errors.push(error.stack || error.message)
  const failurePath = path.join(out, 'failure.png')
  await page.screenshot({ path: failurePath, fullPage: false }).catch(() => {})
  screenshots.push(path.resolve(failurePath))
} finally {
  const result = {
    base, passed: checks.filter(result => result.passed).length, failed: failures.length,
    checks, failures, errors, consoleErrors, badResponses, blockedRequests, metrics, screenshots,
  }
  await writeFile(path.join(out, 'results.json'), JSON.stringify(result, null, 2) + '\n')
  console.log(JSON.stringify({ passed: result.passed, failed: result.failed, failures, screenshots, results: path.resolve(out, 'results.json') }, null, 2))
  if (result.failed) process.exitCode = 1
  await browser.close()
}
