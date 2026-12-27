import { readFile, writeFile, mkdir } from 'node:fs/promises'
import { render, routes, studio, authored, validStory } from '../dist-ssr/render.js'

// Validate the raw file, including encoding, as the deployment parser does.
const config = JSON.parse(await readFile('vercel.json', 'utf8'))
if (!config.cleanUrls) throw Error('Pre-rendered paths require cleanUrls on Vercel')

if (new Set(routes).size !== routes.length) throw Error('Duplicate page URL')
for (const post of authored) if (!validStory(post)) throw Error('Review the article ' + post.slug)
const shell = await readFile('dist/index.html', 'utf8')
for (const path of [...routes, '/news/steam', '/404']) {
  // React hoists document metadata above the rendered markup.
  const markup = render(path)
  const headPattern = /<(title)>[\s\S]*?<\/title>|<(?:meta|link) [^>]*\/>/g
  const metadata = markup.match(headPattern)?.join('\n') ?? ''
  const html = shell
    .replace('</head>', () => metadata + '\n</head>')
    .replace('<div id="root"></div>', () => '<div id="root">' + markup.replace(headPattern, '') + '</div>')
  const file = 'dist' + (path === '/' ? '/index' : path) + '.html'
  await mkdir(file.slice(0, file.lastIndexOf('/')), { recursive: true })
  await writeFile(file, html)
}
const links = routes.map((path) => '<url><loc>' + studio.origin + path + '</loc></url>')
await writeFile(
  'dist/sitemap.xml',
  '<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' +
    links.join('') +
    '</urlset>',
)
await writeFile('dist/robots.txt', 'User-agent: *\nAllow: /\nSitemap: ' + studio.origin + '/sitemap.xml\n')
