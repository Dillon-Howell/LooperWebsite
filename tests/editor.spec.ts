import { test, expect } from '@playwright/test'
import { createServer } from 'vite'
import { mkdir, copyFile, readFile, writeFile } from 'node:fs/promises'
import { dirname, resolve } from 'node:path'
import { localEditor } from '../scripts/local-editor'

test('local editor creates and updates articles in isolation', async ({ page, request }, info) => {
  const root = info.outputPath('editor-sandbox')
  for (const file of [
    'src/content.ts',
    'shared/steam.ts',
    'editor/index.html',
    'editor/journal.js',
    'editor/journal.css',
  ]) {
    const dest = resolve(root, file)
    await mkdir(dirname(dest), { recursive: true })
    await copyFile(resolve(file), dest)
  }
  const articles = resolve(root, 'content/studio-posts.json')
  await mkdir(dirname(articles), { recursive: true })
  await writeFile(articles, '[]')
  const server = await createServer({
    root,
    cacheDir: resolve(root, '.cache'),
    configFile: false,
    optimizeDeps: { noDiscovery: true, include: [] },
    publicDir: resolve('public'),
    server: { host: '127.0.0.1', port: 0, hmr: false },
    plugins: [{ name: 'local-studio-editor', configureServer: localEditor }],
  })
  try {
    await server.listen()
    const base = server.resolvedUrls!.local[0]
    const route = base + 'editor/posts'
    const fromElsewhere = await request.post(route, { headers: { Origin: 'https://example.org' }, data: {} })
    expect(fromElsewhere.status()).toBe(403)
    await page.goto(base + 'editor/')
    await expect(page.getByLabel('Title')).toBeEnabled()
    await page.getByLabel('Title').fill('Local editor check')
    await expect(page.getByLabel('URL slug')).toHaveValue('local-editor-check')
    await page.getByLabel('Story', { exact: true }).fill('First paragraph.\n\nSecond paragraph.')
    await expect(page.locator('#headline')).toHaveText('Local editor check')
    await page.getByRole('button', { name: 'Save locally' }).click()
    await expect(page.getByRole('status')).toContainText('Saved to this computer')
    const [story] = JSON.parse(await readFile(articles, 'utf8'))
    expect(story.game).toBeUndefined()
    expect(story.body).toHaveLength(2)
    const conflict = await request.post(route, {
      headers: { origin: new URL(base).origin },
      data: { post: story, revision: 0 },
    })
    expect(conflict.status()).toBe(409)
    await page.reload()
    await page.getByLabel('Studio posts').selectOption('local-editor-check')
    await expect(page.getByLabel('URL slug')).toHaveAttribute('readonly', '')
    await page.getByRole('combobox', { name: 'Section' }).selectOption('scary-trucker')
    await page.getByLabel('Article type').selectOption('Development')
    await page.getByLabel('Cover image').selectOption({ index: 5 })
    await page.getByLabel('Title').fill('Revised title')
    await page.getByRole('button', { name: 'Save locally' }).click()
    await expect(page.getByRole('status')).toContainText('Saved to this computer')
    const revised = JSON.parse(await readFile(articles, 'utf8'))
    expect(revised).toHaveLength(1)
    expect(revised[0]).toMatchObject({
      slug: story.slug,
      title: 'Revised title',
      category: 'Development',
      game: 'scary-trucker',
    })
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBeTruthy()
  } finally {
    await server.close()
  }
})
