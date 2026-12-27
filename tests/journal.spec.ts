import { test, expect } from '@playwright/test'
import { steamArchive, studio, games, authored } from '../src/content'
import { paragraphs } from '../api/steam-news'
import { steamURL } from '../shared/steam'

const trucker = games[0]
const item = {
  game: trucker.slug,
  title: 'A steadier dash and a little help from dispatch',
  gid: '1852363463742547',
  date: '2026-12-19T08:00:00Z',
  patch: true,
  body: ['Read this update on Steam.'],
}
const feed = {
  items: [
    item,
    { ...item, gid: steamArchive[0].steamId, title: steamArchive[0].title, date: steamArchive[0].date },
  ],
  unavailable: [],
}

test('Steam feed merges, filters, deduplicates and opens a new article', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  let offline = true
  await page.route('**/api/steam-news', (route) =>
    offline ? route.fulfill({ status: 503, json: {} }) : route.fulfill({ json: feed }),
  )
  await page.goto('/#news')
  await expect(page.getByText(/showing saved news/i)).toBeVisible()
  offline = false
  await page.getByRole('button', { name: 'Retry' }).click()
  await expect(page.getByText(/showing saved news/i)).toHaveCount(0)
  const filters = page.getByRole('group', { name: 'Filter news' })
  await filters.getByRole('button', { name: 'Studio' }).click()
  if (!authored.some((s) => !s.game))
    await expect(page.getByText('No studio announcements yet.')).toBeVisible()
  await filters.getByRole('button', { name: trucker.name }).click()
  await expect(filters.getByRole('button', { name: trucker.name })).toHaveAttribute('aria-pressed', 'true')
  await page.getByRole('button', { name: 'View all' }).click()
  await expect(page.locator('.story')).toHaveCount(
    steamArchive.length + 1 + authored.filter((s) => s.game === trucker.slug).length,
  )
  await expect(page.getByText(steamArchive[0].title)).toHaveCount(1)
  await page.getByText(item.title).click()
  await expect(page.getByRole('heading', { name: item.title })).toBeVisible()
  await expect(page.getByText('Original post on Steam')).toHaveAttribute(
    'href',
    steamURL(item.game, item.gid),
  )
  await expect(page.getByText(item.body[0])).toBeVisible()
  await page.getByText('All news').click()
  await expect(page).toHaveURL('/#news')
})
test('Contact keeps topic drafts and encodes a personal note safely', async ({ page, context }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await context.grantPermissions(['clipboard-read', 'clipboard-write'])
  await page.goto('/#contact')
  const form = page.getByRole('form', { name: 'Email draft' })
  const topic = form.getByLabel('Topic')
  const template = form.getByLabel('Email template')
  const note = form.getByLabel('Personal message')
  await expect(form).toBeVisible()
  await expect(topic.locator('option')).toHaveCount(studio.topics.length)
  for (const [i, t] of studio.topics.entries()) {
    await topic.selectOption({ index: i })
    expect(await template.inputValue()).toContain(t.greeting)
  }
  await topic.selectOption({ label: 'Content creators' })
  await form.getByLabel('Regarding').selectOption({ label: 'Scary Trucker' })
  const line = 'Name — Test\nChannel — Café + 🎬'
  const personal = 'Can I cover this? &bcc=example@example.org #1'
  await template.fill(line)
  await note.fill(personal)
  await topic.selectOption({ index: 0 })
  await expect(note).toHaveValue('')
  await topic.selectOption({ label: 'Content creators' })
  await expect(note).toHaveValue(personal)
  const mail = new URL((await form.getByRole('link', { name: 'Open email draft' }).getAttribute('href'))!)
  expect(mail.protocol).toBe('mailto:')
  expect(mail.pathname).toBe(studio.contact)
  expect(mail.searchParams.get('subject')).toContain('Content creators — Scary Trucker')
  expect(mail.searchParams.has('bcc')).toBe(false)
  expect(mail.searchParams.get('body')?.replaceAll('\r', '')).toBe(line + '\n\n' + personal)
  // Verify the copy action without touching the OS clipboard.
  await page.evaluate(() =>
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText: (text: string) => (document.body.dataset.copied = text) },
    }),
  )
  await form.getByRole('button', { name: 'Copy text' }).click()
  await expect(form.getByText('Copied', { exact: true })).toBeVisible()
  await expect(page.locator('body')).toHaveAttribute('data-copied', line + '\n\n' + personal)
  await page.goto('/press/scary-trucker#contact')
  await expect(topic).toHaveValue('2')
  await expect(form.getByLabel('Regarding')).toHaveValue('scary-trucker')
})

test('API has no write action and strips embedded media', async ({ request }) => {
  const result = await request.post('/api/steam-news', { data: {} })
  expect(result.status()).toBe(405)
  expect((await request.post('/editor/posts', { data: {} })).ok()).toBe(false)
  expect(paragraphs('[h2]Update[/h2]\n[list][*][b]Drive[/b]\n[*]Stop[/list][img]not a link[/img]')).toEqual([
    'Update',
    '• Drive',
    '• Stop',
  ])
})
