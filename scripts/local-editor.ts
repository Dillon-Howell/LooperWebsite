import { readFile, writeFile, rename, stat, unlink } from 'node:fs/promises'
import { resolve } from 'node:path'
import type { ViteDevServer } from 'vite'
import type { Story } from '../src/content'

type Catalog = typeof import('../src/content')

// Vite development middleware only. No write route is built into the site or its API.
export function localEditor(server: ViteDevServer) {
  const path = resolve(server.config.root, 'content', 'studio-posts.json')
  let writing = false
  server.middlewares.use('/editor', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store')
    res.setHeader('X-Content-Type-Options', 'nosniff')
    res.setHeader('X-Robots-Tag', 'noindex')
    res.setHeader(
      'Content-Security-Policy',
      "default-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'",
    )
    const reply = (value: unknown, status = 200) => {
      res.statusCode = status
      res.setHeader('Content-Type', 'application/json; charset=utf-8')
      res.end(JSON.stringify(value))
    }
    const origin = 'http://' + req.headers.host
    if (
      !/^http:\/\/(localhost|127\.0\.0\.1):\d+$/.test(origin) ||
      !['::1', '127.0.0.1', '::ffff:127.0.0.1'].includes(req.socket.remoteAddress ?? '') ||
      (req.headers.origin && req.headers.origin !== origin)
    ) {
      reply({ error: 'Open the editor on the local computer.' }, 403)
      return
    }
    try {
      const route = req.url?.split('?')[0] ?? '/'
      const file = (
        {
          '/': 'index.html',
          '/index.html': 'index.html',
          '/journal.js': 'journal.js',
          '/journal.css': 'journal.css',
        } as Record<string, string>
      )[route]
      if (req.method === 'GET' && file) {
        const body = await readFile(resolve(server.config.root, 'editor', file))
        res.setHeader(
          'Content-Type',
          file.endsWith('.js')
            ? 'text/javascript; charset=utf-8'
            : file.endsWith('.css')
              ? 'text/css; charset=utf-8'
              : 'text/html; charset=utf-8',
        )
        res.end(body)
        return
      }
      if (route !== '/posts') {
        reply({ error: 'Unknown route' }, 404)
        return
      }
      const { validStory, categories, games, coverOptions, imageThumb } = (await server.ssrLoadModule(
        '/src/content.ts',
      )) as Catalog
      const contents = async () => ({
        revision: (await stat(path)).mtimeMs,
        posts: JSON.parse(await readFile(path, 'utf8')) as Story[],
      })
      if (req.method === 'GET') {
        reply({
          ...(await contents()),
          categories,
          games: games.map((g) => ({ slug: g.slug, name: g.name })),
          covers: coverOptions,
        })
        return
      }
      if (
        req.method !== 'POST' ||
        req.headers.origin !== origin ||
        req.headers['content-type'] !== 'application/json'
      ) {
        reply({ error: 'Use the local editor to save.' }, 403)
        return
      }
      let data = ''
      req.setEncoding('utf8')
      for await (const chunk of req) {
        data += chunk
        if (data.length > 80000) {
          reply({ error: 'This story exceeds 80,000 characters.' }, 413)
          return
        }
      }
      if (writing) {
        reply({ error: 'A save is already in progress. Try again.' }, 409)
        return
      }
      writing = true
      try {
        const { post, revision, original } = JSON.parse(data)
        const { posts, revision: latest } = await contents()
        if (revision !== latest) {
          reply({ error: 'Another edit was saved. Copy your text and reload before saving.' }, 409)
          return
        }
        const index = posts.findIndex((p) => p.slug === post.slug)
        if (original ? original !== post.slug || index < 0 : index >= 0) {
          reply({ error: 'This URL is already taken. Use a different URL or open the existing post.' }, 409)
          return
        }
        const clean: Story = {
          title: post.title.trim(),
          slug: post.slug,
          category: post.category,
          date: post.date,
          game: post.game || undefined,
          image: post.image,
          thumbnail: imageThumb(post.image),
          body: post.body.map((p: string) => p.trim()).filter(Boolean),
        }
        if (!validStory(clean)) {
          reply(
            { error: 'Check the title, URL, date, game, category, image and body. URLs must be unique.' },
            400,
          )
          return
        }
        if (index >= 0) posts[index] = clean
        else posts.unshift(clean)
        const temp = path + '.' + process.pid + '.tmp'
        try {
          await writeFile(temp, JSON.stringify(posts, null, 2) + '\n', { flag: 'wx' })
          await rename(temp, path)
        } finally {
          await unlink(temp).catch(() => {})
        }
        reply(await contents())
      } finally {
        writing = false
      }
    } catch (e) {
      if (e instanceof SyntaxError || e instanceof TypeError)
        reply({ error: 'The post has invalid data.' }, 400)
      else reply({ error: 'Unable to access the local article file.' }, 500)
    }
  })
}
