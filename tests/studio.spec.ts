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

test('intro, sound, hidden interaction and world navigation', async ({ page, isMobile }) => {
  await page.goto('/')
  await page.getByRole('button', { name: /skip intro/i }).click()
  await page.reload()
  await expect(page.locator('.intro')).toBeHidden()
  await page.getByRole('button', { name: 'Pet the dog' }).click()
  await expect(page.locator('.prints')).toBeVisible()
  const sound = page.getByRole('button', { name: /ambient wind/i })
  await expect(sound).toHaveAttribute('aria-pressed', 'false')
  await sound.click()
  await expect(sound).toHaveAttribute('aria-pressed', 'true')
  await sound.click()
  await page.getByLabel('Previous world').click()
  await expect(page.locator('.hero')).toHaveAttribute('data-world', '2')
  await page.getByLabel('Next world').click()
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
  await page.locator('.game-nav button').first().click()
  await page.keyboard.press('ArrowLeft')
  await expect(page.locator('.frame img')).toHaveAttribute('src', games[0].screenshots.at(-1)!.src)
  await page.getByLabel('Close viewer').click()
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
  await page.goto('/')
  await expect(page.getByLabel('Play motion')).toBeVisible()
  await expect(page.locator('canvas.rendering')).toHaveCount(0)
  expect(await page.evaluate(() => document.getAnimations().length)).toBe(0)
  await accessible(page)
  if (!stories.length) return
  if (stories.length > 3) await page.getByText('All news').click()
  await expect(page.locator('.story')).toHaveCount(stories.length)
  await page.locator('.story').first().click()
  await expect(page).toHaveURL(storyPath(stories[0]))
  await accessible(page)
})

test('no WebGL and no JavaScript leave readable pages', async ({ page, request }) => {
  await page.addInitScript(() =>
    Object.defineProperty(HTMLCanvasElement.prototype, 'getContext', { value: () => null }),
  )
  await page.goto('/#games')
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
