import { chromium } from 'playwright'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import assert from 'node:assert/strict'

// Local, read-only browser verification. This script never submits an enquiry.
const base = (process.env.QA_URL || 'http://127.0.0.1:4175').replace(/\/$/, '')
const out = process.env.QA_OUTPUT || 'qa-output/catalogue'
const chrome = process.env.QA_CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
const manifest = JSON.parse(await readFile('src/data/catalogue.json', 'utf8'))
const products = manifest.products
const hero = JSON.parse(await readFile('src/data/products.json', 'utf8'))
assert.ok(Array.isArray(products) && products.length > 10, 'Full catalogue manifest must exist before running QA')
await mkdir(out, { recursive: true })
const checks = [], failures = [], errors = [], badResponses = [], metrics = {}, imageResponses = []
const check = (name, condition, details) => {
  checks.push({ name, passed: Boolean(condition), ...(details === undefined ? {} : { details }) })
  if (!condition) failures.push(name)
}
const browser = await chromium.launch({ executablePath: chrome, headless: true, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--no-sandbox'] })
const context = await browser.newContext({ viewport: { width: 1440, height: 960 }, deviceScaleFactor: 1 })
await context.addInitScript(() => sessionStorage.setItem('anicraze-intro', 'seen'))
const page = await context.newPage()
page.on('pageerror', e => errors.push(e.message))
page.on('response', response => { if (response.status() >= 400) badResponses.push({ status: response.status(), url: response.url() }) })
const overflow = () => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)
const cards = () => page.locator('.catalogue-product')
const showAll = async () => {
  const button = page.getByRole('button', { name: 'Load more products', exact: true })
  let runs = 0
  while (await button.isVisible() && runs++ < 20) {
    const before = await cards().count()
    await button.click()
    await page.waitForFunction(n => document.querySelectorAll('.catalogue-product').length > n, before)
  }
}
const countIs = async expected => {
  await page.waitForFunction(n => {
    const text = document.querySelector('.result-count')?.textContent || ''
    return Number(text.match(/\d+/)?.[0]) === n
  }, expected)
  return Number((await page.locator('.result-count').innerText()).match(/\d+/)?.[0]) === expected
}
const reset = async () => {
  const button = page.getByRole('button', { name: 'Reset Filters', exact: true }).first()
  if (await button.isVisible()) await button.click()
  else await page.goto(base + '/products', { waitUntil: 'networkidle' })
  await countIs(products.length)
}
const searchExpected = value => products.filter(p => `${p.name} ${p.franchise} ${p.category}`.toLowerCase().includes(value.toLowerCase()))
const waitImages = async () => page.locator('img').evaluateAll(async imgs => {
  await Promise.all(imgs.filter(img => img.getBoundingClientRect().top < innerHeight + 500 && img.getBoundingClientRect().bottom > -100).map(img => img.decode().catch(() => {})))
})
const screenshot = async name => { await waitImages(); await page.waitForTimeout(650); await page.screenshot({ path: `${out}/${name}.png` }) }
const detailContainment = async label => {
  const bounds = await page.locator('.cat-detail-image').evaluate(img => {
    const image = img.getBoundingClientRect(), panel = img.closest('.cat-detail-visual').getBoundingClientRect()
    const box = value => ({ top: value.top, right: value.right, bottom: value.bottom, left: value.left, width: value.width, height: value.height })
    return { image: box(image), panel: box(panel), within: image.top >= panel.top - 1 && image.left >= panel.left - 1 && image.bottom <= panel.bottom + 1 && image.right <= panel.right + 1 }
  })
  check(`Detail image remains within its visual panel: ${label}`, bounds.within, bounds)
}
const previewContainment = async label => {
  const bounds = await page.locator('.cat-preview-visual img').evaluate(async img => {
    await img.decode()
    const image = img.getBoundingClientRect(), panel = img.closest('.cat-preview-visual').getBoundingClientRect()
    const box = value => ({ top: value.top, right: value.right, bottom: value.bottom, left: value.left, width: value.width, height: value.height })
    return { image: box(image), panel: box(panel), within: image.top >= panel.top - 1 && image.left >= panel.left - 1 && image.bottom <= panel.bottom + 1 && image.right <= panel.right + 1 }
  })
  check(`Quick-preview image remains within its visual panel: ${label}`, bounds.within, bounds)
}

try {
  const sourceIds = new Set(manifest.sources.map(s => s.sourceIndex))
  check('Manifest accounts for all 64 supplied source photographs', manifest.sourceCount === 64 && sourceIds.size === 64 && manifest.sources.length === 64)
  check('Product IDs and slugs are unique', new Set(products.map(p => p.id)).size === products.length && new Set(products.map(p => p.slug)).size === products.length)
  const sourceProducts = new Set(products.map(p => p.id))
  check('Every source is included or explicitly assigned as an exact duplicate', manifest.sources.every(s => sourceProducts.has(s.websiteProductId) && (s.status === 'included' || (s.status === 'duplicate' && sourceIds.has(s.duplicateOf)))))
  const sourceById = new Map(manifest.sources.map(s => [s.sourceIndex, s]))
  check('Excluded duplicates have exactly matching source hashes', manifest.sources.filter(s => s.status === 'duplicate').every(s => sourceById.get(s.duplicateOf)?.sha256 === s.sha256 && sourceById.get(s.duplicateOf)?.websiteProductId === s.websiteProductId))
  check('Distinct catalogue products have distinct source photographs', new Set(manifest.sources.filter(s => s.status === 'included').map(s => s.sha256)).size === products.length)
  check('Product/image count matches deduplicated source coverage', manifest.sources.filter(s => s.status === 'included').length === products.length && manifest.sources.filter(s => s.status === 'duplicate').length + products.length === 64)
  check('All catalogue entries have usable responsive image metadata', products.every(p => p.images?.length > 0 && p.images.every(i => i.thumbnail && i.card && i.detail && i.width > 0 && i.height > 0 && i.variants?.length > 0 && i.alt)))
  check('Homepage data remains exactly ten selected products', hero.length === 10)
  check('Every curated homepage product maps to the full catalogue', hero.every(h => products.some(p => p.heroId === h.id || p.id === h.id || p.slug === h.id)))

  // Capture the direct Products route before scrolling or fetching any catalogue asset manually.
  const initialResources = [], initialBodies = []
  const capture = response => {
    const type = response.request().resourceType()
    const entry = { url: response.url(), type, status: response.status(), bytes: null }
    initialResources.push(entry)
    initialBodies.push(response.body().then(body => { entry.bytes = body.length }).catch(() => {}))
  }
  page.on('response', capture)
  await page.goto(base + '/products', { waitUntil: 'networkidle' })
  await page.waitForTimeout(500)
  page.off('response', capture)
  await Promise.all(initialBodies)
  const initialImages = initialResources.filter(r => r.type === 'image')
  const productImages = initialImages.filter(r => /\/(catalogue|products)\//.test(r.url))
  metrics.productsInitial = { viewport: '1440x960', measurement: 'Response body bytes in a fresh browser context before scrolling. WebP bytes are compressed image-file bytes; JS/CSS are decoded HTTP bodies. Excludes HTTP/TLS framing and is not a Hostinger transfer/compression guarantee.', requestCount: initialResources.length, imageCount: initialImages.length, catalogueImageCount: productImages.length, bodyBytes: initialResources.reduce((s, r) => s + (r.bytes || 0), 0), imageBodyBytes: initialImages.reduce((s, r) => s + (r.bytes || 0), 0), resources: initialResources }
  check('Direct Products route does not fetch the full catalogue imagery', productImages.length < products.length && productImages.length <= 24, { initialImages: productImages.length, totalProducts: products.length })
  check('Direct Products route does not initialize WebGL or request the 3D chunk', await page.locator('canvas').count() === 0 && !initialResources.some(r => /HeroScene|three-/.test(r.url)))
  check('Initial result count represents the full catalogue', await countIs(products.length))
  await screenshot('products-1440')
  const initialRendered = await cards().count()
  check('Catalogue progressively renders an initial batch', initialRendered > 0 && initialRendered < products.length, initialRendered)
  await showAll()
  check('All catalogue products appear after progressive loading', await cards().count() === products.length)
  check('Catalogue card images retain native lazy loading and responsive variants', await cards().locator('img').evaluateAll(imgs => imgs.length > 10 && imgs.every(img => img.loading === 'lazy' && img.decoding === 'async' && img.srcset && img.sizes)))
  const hrefs = await page.locator('.catalogue-product .catalogue-image').evaluateAll(links => links.map(a => a.getAttribute('href')))
  check('Every catalogue card has its own correct detail destination', hrefs.length === products.length && products.every(p => hrefs.includes('/products/' + p.slug)) && new Set(hrefs).size === products.length)

  const categories = [...new Set(products.map(p => p.category))]
  const franchises = [...new Set(products.map(p => p.franchise))]
  const categoryGroup = page.getByRole('group', { name: 'Category', exact: true })
  const categoryLabels = await categoryGroup.getByRole('button').evaluateAll(buttons => buttons.map(button => button.childNodes[0]?.textContent?.trim()))
  const categoryButton = name => categoryGroup.getByRole('button').filter({ hasText: new RegExp('^' + name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\s*\\d*$') })
  check('Category filters contain only supported populated categories', categories.every(c => categoryLabels.some(v => v.trim() === c)) && categoryLabels.every(v => v.trim() === 'All products' || categories.includes(v.trim())), categoryLabels)
  const franchiseSelect = page.getByRole('combobox', { name: 'Franchise', exact: true })
  const options = await franchiseSelect.locator('option').evaluateAll(nodes => nodes.map(o => ({ value: o.value, label: o.textContent })))
  check('Franchise filters contain all and only supported populated values', franchises.every(f => options.some(o => o.value === f)) && options.filter(o => o.value).every(o => franchises.includes(o.value)), options)
  for (const category of categories) {
    await categoryButton(category).click()
    const expected = products.filter(p => p.category === category)
    check(`Category filter ${category} has the authoritative result count`, await countIs(expected.length))
    await showAll()
    check(`Category filter ${category} displays only its matches`, await cards().count() === expected.length)
    await reset()
  }
  for (const franchise of franchises) {
    await franchiseSelect.selectOption(franchise)
    check(`Franchise filter ${franchise} has the authoritative result count`, await countIs(products.filter(p => p.franchise === franchise).length))
    await reset()
  }
  const combination = products[0]
  await categoryButton(combination.category).click()
  await franchiseSelect.selectOption(combination.franchise)
  check('Category and franchise combine correctly', await countIs(products.filter(p => p.category === combination.category && p.franchise === combination.franchise).length))
  await reset()
  for (const [kind, term] of [['product name', products[0].name], ['category', categories[0]], ['franchise', franchises.find(f => f !== 'Unidentified') || franchises[0]]]) {
    await page.getByLabel('Search collection', { exact: true }).fill(term)
    check(`Search matches ${kind}`, await countIs(searchExpected(term).length))
    await showAll()
    check(`Search ${kind} displays only metadata matches`, await cards().count() === searchExpected(term).length)
    await reset()
  }
  await page.getByLabel('Search collection', { exact: true }).fill('zz-no-supplied-product-987654')
  check('No-results search has a zero result count', await countIs(0))
  check('No-results search shows the honest empty state', await page.getByText('No products found', { exact: true }).isVisible())
  await reset()
  check('Reset restores unfiltered results and clears search', await page.getByLabel('Search collection', { exact: true }).inputValue() === '' && await countIs(products.length))
  await page.goto(base + '/products?universe=Naruto', { waitUntil: 'networkidle' })
  check('Approved homepage universe links filter the complete catalogue', await countIs(products.filter(p => p.franchise === 'Naruto').length))
  await reset()

  const trigger = page.getByRole('button', { name: 'Quick preview ' + products[0].name, exact: true })
  await trigger.focus()
  await page.keyboard.press('Enter')
  const dialog = page.locator('.product-preview')
  await dialog.waitFor({ state: 'visible' })
  check('Quick preview opens from the keyboard as a native modal dialog', await dialog.evaluate(el => el.tagName === 'DIALOG' && el.open && el.matches(':modal')))
  await previewContainment('1440px')
  await screenshot('preview-1440')
  for (let i = 0; i < 10; i++) await page.keyboard.press('Tab')
  check('Quick-preview keyboard focus stays in the modal', await page.evaluate(() => Boolean(document.activeElement?.closest('.product-preview'))))
  await page.keyboard.press('Escape')
  await dialog.waitFor({ state: 'hidden' })
  check('Quick-preview Escape restores the invoking button focus', await trigger.evaluate(el => el === document.activeElement))

  for (const width of [1440, 1280, 1024, 768, 430, 390, 375]) {
    await page.setViewportSize({ width, height: width < 700 ? 844 : 960 })
    await page.goto(base + '/products', { waitUntil: 'networkidle' })
    check(`Catalogue has no horizontal overflow at ${width}px`, await overflow())
    await categoryGroup.scrollIntoViewIfNeeded()
    check(`Catalogue filters have no document overflow at ${width}px`, await overflow())
    if (width < 700) {
      const tools = await page.locator('.cat-tools').boundingBox()
      const rail = await page.locator('.cat-category-rail').boundingBox()
      const height = (tools?.height || 0) + (rail?.height || 0)
      check(`Mobile filters stay compact at ${width}px`, tools !== null && rail !== null && height < 300, { tools, rail, height })
      const previewTarget = await page.locator('.cat-preview-button').first().boundingBox()
      check(`Mobile quick-preview tap target is at least 44px at ${width}px`, previewTarget !== null && previewTarget.width >= 44 && previewTarget.height >= 44, previewTarget)
    }
    await cards().first().scrollIntoViewIfNeeded()
    await waitImages()
    check(`Visible catalogue images load at ${width}px`, await cards().locator('img').evaluateAll(imgs => imgs.filter(i => i.getBoundingClientRect().top < innerHeight && i.getBoundingClientRect().bottom > 0).every(i => i.complete && i.naturalWidth > 0)))
    if ([1440, 390].includes(width)) {
      await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }))
      await screenshot(`products-${width}`)
      await cards().first().scrollIntoViewIfNeeded()
      await screenshot(`products-grid-${width}`)
    }
  }
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto(base + '/products', { waitUntil: 'networkidle' })
  await page.keyboard.press('Tab')
  check('Catalogue first keyboard stop is the skip-to-content link', await page.locator('.skip-link').evaluate(el => el === document.activeElement))
  const menuTrigger = page.getByRole('button', { name: 'Open navigation', exact: true })
  await menuTrigger.focus()
  await page.keyboard.press('Enter')
  await page.locator('.mobile-menu').waitFor({ state: 'visible' })
  for (let i = 0; i < 12; i++) await page.keyboard.press('Tab')
  check('Mobile navigation keeps keyboard focus in its native dialog', await page.evaluate(() => Boolean(document.activeElement?.closest('.mobile-menu'))))
  await page.keyboard.press('Escape')
  check('Mobile navigation Escape restores its trigger focus', await menuTrigger.evaluate(el => el === document.activeElement))
  await page.getByRole('button', { name: 'Quick preview ' + products[0].name, exact: true }).click()
  await dialog.waitFor({ state: 'visible' })
  await previewContainment('390px')
  await screenshot('preview-390')
  await page.keyboard.press('Escape')
  await dialog.waitFor({ state: 'hidden' })

  const variants = [...new Set(products.flatMap(p => p.images.flatMap(i => [i.src, i.thumbnail, i.card, i.detail, ...i.variants.map(v => v.src)])))]
  for (let offset = 0; offset < variants.length; offset += 8) {
    await Promise.all(variants.slice(offset, offset + 8).map(async path => {
      const response = await context.request.get(base + path)
      const body = await response.body()
      imageResponses.push({ path, status: response.status(), bytes: body.length, contentType: response.headers()['content-type'] })
    }))
  }
  check('Every thumbnail, card, and detail variant is served successfully as an image', imageResponses.length === variants.length && imageResponses.every(r => r.status === 200 && r.bytes > 0 && r.contentType?.startsWith('image/')))
  metrics.catalogueAssets = { uniqueVariantUrls: variants.length, totalBytes: imageResponses.reduce((s, r) => s + r.bytes, 0), largest: [...imageResponses].sort((a, b) => b.bytes - a.bytes).slice(0, 10) }

  await page.setViewportSize({ width: 1440, height: 960 })
  for (const product of products) {
    await page.goto(base + '/products/' + product.slug, { waitUntil: 'networkidle' })
    check(`Detail route resolves ${product.slug}`, await page.getByRole('heading', { level: 1, name: product.name, exact: true }).isVisible())
    const image = page.locator('.cat-detail-image')
    await image.evaluate(img => img.decode())
    check(`Detail image loads for ${product.slug}`, await image.evaluate(img => img.complete && img.naturalWidth > 0 && img.getAttribute('srcset')))
    check(`Detail does not overflow for ${product.slug}`, await overflow())
    await detailContainment(product.slug + ' at 1440px')
    if (product.images.length > 1) {
      await page.getByRole('button', { name: 'View photograph 2', exact: true }).click()
      check(`Photo gallery changes ${product.slug}`, (await image.getAttribute('src')) === product.images[1].detail)
    }
  }
  for (const width of [1440, 390]) {
    await page.setViewportSize({ width, height: width < 700 ? 844 : 960 })
    await page.goto(base + '/products/' + products[0].slug, { waitUntil: 'networkidle' })
    await screenshot(`detail-${width}`)
    await detailContainment(products[0].slug + ` at ${width}px`)
  }
  for (const product of hero) {
    await page.goto(base + '/products/' + product.id, { waitUntil: 'networkidle' })
    check(`Approved homepage detail link resolves ${product.id}`, await page.locator('.cat-detail-image').isVisible())
  }
  const samples = [
    ['wide', [...products].sort((a, b) => b.images[0].aspectRatio - a.images[0].aspectRatio)[0]],
    ['tall', [...products].sort((a, b) => a.images[0].aspectRatio - b.images[0].aspectRatio)[0]],
    ['package', products.find(p => /set|package|box/i.test(p.name + ' ' + p.category))],
    ['photo', products.find(p => p.images[0].isolation === 'photo-retained')]
  ]
  for (const [name, product] of samples) if (product) {
    for (const width of [1440, 390]) {
      await page.setViewportSize({ width, height: width < 700 ? 844 : 960 })
      await page.goto(base + '/products/' + product.slug, { waitUntil: 'networkidle' })
      await screenshot(`detail-${name}${width === 1440 ? '' : '-390'}`)
      await detailContainment(`${name} (${product.slug}) at ${width}px`)
    }
  }
  await page.reload({ waitUntil: 'networkidle' })
  check('Product detail survives direct browser refresh', await page.locator('.cat-detail-image').isVisible())
  await page.goto(base + '/products/not-a-supplied-product', { waitUntil: 'networkidle' })
  check('Unknown product URL shows the missing-product state', await page.locator('.cat-missing').isVisible())
  await page.goto(base + '/not-a-supplied-route', { waitUntil: 'networkidle' })
  check('Unknown page URL shows the application 404 state', await page.getByText('404 / A DIFFERENT UNIVERSE', { exact: true }).isVisible())

  const homeContext = await browser.newContext({ viewport: { width: 1440, height: 960 }, deviceScaleFactor: 1 })
  await homeContext.addInitScript(() => sessionStorage.setItem('anicraze-intro', 'seen'))
  const homePage = await homeContext.newPage()
  const homeResources = [], homeBodies = []
  homePage.on('pageerror', e => errors.push(e.message))
  const homeCapture = response => {
    const entry = { url: response.url(), type: response.request().resourceType(), status: response.status(), bytes: null }
    homeResources.push(entry)
    if (entry.status >= 400) badResponses.push({ status: entry.status, url: entry.url })
    homeBodies.push(response.body().then(body => { entry.bytes = body.length }).catch(() => {}))
  }
  homePage.on('response', homeCapture)
  await homePage.goto(base, { waitUntil: 'networkidle' })
  await homePage.waitForTimeout(800)
  await homePage.waitForLoadState('networkidle')
  homePage.off('response', homeCapture)
  await Promise.all(homeBodies)
  const homeImages = homeResources.filter(r => r.type === 'image')
  metrics.homeInitial = { viewport: '1440x960', measurement: 'Fresh browser context, intro skipped, measured after networkidle plus 800ms and the delayed 3D requests settle. Response body bytes: compressed image files and decoded JS/CSS, not HTTP wire-transfer/compression claims.', requestCount: homeResources.length, imageCount: homeImages.length, bodyBytes: homeResources.reduce((s, r) => s + (r.bytes || 0), 0), imageBodyBytes: homeImages.reduce((s, r) => s + (r.bytes || 0), 0), resources: homeResources }
  check('Home does not load the full catalogue module or catalogue pages', !homeResources.some(r => /\/assets\/(catalogue-|Products-|CatalogueDetail-)/.test(r.url)))
  check('Cold Home still exposes only the ten curated hero records', await homePage.locator('.showroom .sr-only li').count() === 10)
  await homeContext.close()

  for (const width of [1440, 390]) {
    await page.setViewportSize({ width, height: width < 700 ? 844 : 960 })
    await page.goto(base + '/?webgl=off', { waitUntil: 'networkidle' })
    check(`Home fallback retains exactly ten curated figures at ${width}px`, await page.locator('.showroom .sr-only li').count() === 10)
    check(`Home WebGL-off fallback works at ${width}px`, await page.locator('.scene-fallback.is-visible img').isVisible() && await page.locator('canvas').count() === 0)
    check(`Home has no horizontal overflow at ${width}px`, await overflow())
    await screenshot(`home-fallback-${width}`)
    await page.goto(base, { waitUntil: 'networkidle' })
    await page.locator('canvas').waitFor({ state: 'attached', timeout: 15000 })
    await page.waitForTimeout(800)
    await screenshot(`home-${width}`)
    const scrollRange = await page.locator('.showroom').evaluate(el => el.offsetHeight - innerHeight)
    for (const [index, product] of hero.entries()) {
      await page.evaluate(y => window.scrollTo({ top: y, behavior: 'instant' }), Math.ceil(scrollRange * (index / 10 * 0.88)))
      await page.waitForTimeout(800)
      // The first story heading is intentionally hidden while the approved hero introduction is visible.
      check(`Hero story ${index + 1} retains ${product.id} at ${width}px`, await page.locator('.story-content h2').textContent() === product.name)
      await screenshot(`hero-${String(index + 1).padStart(2, '0')}-${width}`)
    }
  }
  await page.setViewportSize({ width: 1440, height: 960 })
  await page.goto(base, { waitUntil: 'networkidle' })
  await page.locator('canvas').waitFor({ state: 'attached', timeout: 15000 })
  check('Homepage WebGL initializes after its lazy load', await page.locator('canvas').count() === 1)
  await page.evaluate(() => {
    const canvas = document.querySelector('canvas')
    const gl = canvas?.getContext('webgl2')
    gl?.getExtension('WEBGL_lose_context')?.loseContext()
  })
  await page.locator('.scene-fallback.is-visible').waitFor({ state: 'visible' })
  check('WebGL context loss recovers to the image fallback', await page.locator('.scene-fallback.is-visible img').isVisible())

  const reducedContext = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' })
  const reducedPage = await reducedContext.newPage()
  await reducedPage.goto(base, { waitUntil: 'networkidle' })
  check('Reduced motion skips the splash and WebGL', await reducedPage.locator('.splash').count() === 0 && await reducedPage.locator('canvas').count() === 0)
  await reducedPage.goto(base + '/products', { waitUntil: 'networkidle' })
  check('Reduced-motion catalogue remains usable', await reducedPage.locator('.catalogue-product').count() > 0 && await reducedPage.locator('.result-count').isVisible())
  await reducedPage.screenshot({ path: `${out}/products-reduced-390.png` })
  await reducedContext.close()
  check('No uncaught browser errors', errors.length === 0, errors)
  check('No unexpected HTTP errors', badResponses.length === 0, badResponses)
} catch (e) {
  failures.push(e.message)
  checks.push({ name: 'QA execution completed', passed: false, details: e.stack })
  await page.screenshot({ path: `${out}/failure.png` }).catch(() => {})
} finally {
  const result = { passed: checks.filter(c => c.passed).length, failed: checks.filter(c => !c.passed).length, failures, checks, errors, badResponses, metrics, imageResponses }
  await writeFile(`${out}/results.json`, JSON.stringify(result, null, 2))
  console.log(JSON.stringify({ passed: result.passed, failed: result.failed, failures, metrics }, null, 2))
  await browser.close()
  if (failures.length) process.exitCode = 1
}
