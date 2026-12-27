import { test, expect, type Page } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'
import { routes, games, stories, gamePath, pressPath, storyPath } from '../src/content'

async function accessible(page: Page) {
  const results = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
    .analyze()
  expect(results.violations).toEqual([])
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBeTruthy()
}

test('intro, sound, spin and artwork navigation', async ({ page, isMobile }) => {
  await page.goto('/')
  await page.getByRole('button', { name: /skip intro/i }).click()
  await page.reload()
  await expect(page.locator('.intro')).toBeHidden()
  await expect(page.locator('.instrument .field.rendering')).toBeVisible()
  await page.getByRole('button', { name: 'Spin Helix' }).click()
  await page.getByLabel('Next artwork').click()
  await expect(page.getByRole('button', { name: 'Spin Flux' })).toBeVisible()
  await page.getByLabel('Previous artwork').click()
  const sound = page.getByRole('button', { name: /ambient wind/i })
  await expect(sound).toHaveAttribute('aria-pressed', 'false')
  await sound.click()
  await expect(sound).toHaveAttribute('aria-pressed', 'true')
  await sound.click()
  await page.getByLabel('Previous artwork').click()
  await expect(page.locator('.hero')).toHaveAttribute('data-world', '2')
  await page.getByLabel('Next artwork').click()
  await expect(page.locator('.hero')).toHaveAttribute('data-world', '0')
  await page.getByLabel('Pause motion').click()
  await expect(page.locator('html')).toHaveClass(/still/)
  await page.getByLabel('Play motion').click()
  if (isMobile) await page.getByLabel('Open navigation').click()
  await page.locator('nav').getByText('Studio').click()
  await expect(page).toHaveURL(/#studio$/)
  await expect(page.locator('#studio')).toBeInViewport()
})

test('trailer, screenshots and press download', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/#games')
  await page.getByText('Watch trailer').first().click()
  const video = page.locator('video').first()
  await expect.poll(() => video.evaluate((v) => v.currentTime)).toBeGreaterThan(0)
  await page.keyboard.press('Escape')
  await expect(page.locator('dialog')).toHaveCount(0)
  await expect(page.locator('.watch')).toBeFocused()
  await page.locator('.game-nav button').first().click()
  await page.keyboard.press('ArrowLeft')
  await expect(page.locator('.frame img')).toHaveAttribute('src', games[0].screenshots.at(-1)!.src)
  await page.getByLabel('Close viewer').click()
  await expect(page.locator('.game-nav button').first()).toBeFocused()
  await page.getByText('Game details').first().click()
  await expect(page).toHaveURL(gamePath(games[0]))
  await accessible(page)
  await page.getByLabel('Next image', { exact: true }).click()
  await page.locator('.featured-shot').click()
  await expect(page.locator('.frame img')).toHaveAttribute('src', games[0].screenshots[1].src)
  await page.keyboard.press('Escape')
  await page.getByText('View press kit').click()
  await expect(page).toHaveURL(pressPath(games[0]))
  await accessible(page)
  const [file] = await Promise.all([
    page.waitForEvent('download'),
    page.getByText('Download press kit').click(),
  ])
  expect(await file.failure()).toBeNull()
  expect(file.suggestedFilename()).toMatch(/\.zip$/)
})

test('reduced motion, editorial navigation and accessibility', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.route('**/api/steam-news', (route) => route.fulfill({ json: { items: [], unavailable: [] } }))
  await page.goto('/')
  await expect(page.getByLabel('Play motion')).toBeVisible()
  await expect(page.locator('canvas.rendering')).toHaveCount(0)
  expect(await page.evaluate(() => document.getAnimations().length)).toBe(0)
  await accessible(page)
  if (!stories.length) return
  if (stories.length > 3) await page.getByRole('button', { name: 'View all' }).click()
  await expect(page.locator('.story')).toHaveCount(stories.length)
  await page.locator('.story').first().click()
  await expect(page).toHaveURL(storyPath(stories[0]))
  await accessible(page)
})

test('WebGL fallback and pre-rendered metadata work', async ({ page, request }) => {
  await page.addInitScript(() =>
    Object.defineProperty(HTMLCanvasElement.prototype, 'getContext', { value: () => null }),
  )
  await page.goto('/#games')
  await expect(page.locator('.still-art')).toBeVisible()
  await expect(page.getByLabel('Spin Helix')).toBeHidden()
  await page.locator('.teaser').scrollIntoViewIfNeeded()
  await expect(page.locator('.eclipse')).toHaveCSS('opacity', '1')
  await expect(page.locator('.eclipse')).toHaveJSProperty('complete', true)
  for (const url of routes) {
    const response = await request.get(url)
    expect(response.status()).toBe(200)
    const html = await response.text()
    expect(html).toContain('<h1')
    expect(html).toContain('property="og:image"')
    expect(html).toContain('rel="canonical"')
  }
})

test('no JavaScript leaves the studio, media and contact links readable', async ({ browser, baseURL }) => {
  const page = await browser.newPage({ javaScriptEnabled: false, baseURL })
  try {
    await page.goto('/')
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
    await expect(page.locator('.still-art img')).toHaveJSProperty('complete', true)
    await expect(page.locator('.turn')).toBeHidden()
    await expect(page.getByRole('link', { name: 'Watch trailer' })).toHaveAttribute('href', games[0].trailer)
    await expect(page.locator('a.mail')).toHaveAttribute('href', 'mailto:dillon@archaldstudio.com')
    await expect(page.locator('.composer')).toBeHidden()
  } finally {
    await page.close()
  }
})

test('animation pauses outside the stage and while watching the trailer', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('archald-seen', '1')
    const draw = WebGL2RenderingContext.prototype.clear
    WebGL2RenderingContext.prototype.clear = function (mask: number) {
      const canvas = this.canvas as HTMLCanvasElement
      canvas.dataset.count = String(Number(canvas.dataset.count ?? 0) + 1)
      return draw.call(this, mask)
    }
  })
  await page.goto('/')
  const hero = page.locator('.instrument canvas')
  const count = async () => Number(await hero.getAttribute('data-count'))
  await expect.poll(count).toBeGreaterThan(2)
  await page.locator('.watch').evaluate((element: HTMLElement) => element.click())
  await expect(page.locator('dialog')).toBeVisible()
  const paused = await count()
  await page.waitForTimeout(210)
  expect(await count()).toBe(paused)
  await page.keyboard.press('Escape')
  await expect.poll(count).toBeGreaterThan(paused)
  await page.locator('#news').evaluate((el) => el.scrollIntoView({ behavior: 'instant' }))
  await expect(hero).not.toBeInViewport()
  await page.waitForTimeout(120)
  const hidden = await count()
  await page.waitForTimeout(210)
  expect(await count()).toBe(hidden)
})
