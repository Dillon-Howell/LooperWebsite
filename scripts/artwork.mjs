import { writeFile } from 'node:fs/promises'
import { chromium } from '@playwright/test'
import { createServer } from 'vite'
import react from '@vitejs/plugin-react'

// Render the production shaders themselves. All source geometry lives in src/kinetic.ts.
const server = await createServer({
  configFile: false,
  cacheDir: 'node_modules/.artwork-vite',
  plugins: [react()],
  server: { host: '127.0.0.1', port: 0, open: false, hmr: false },
})
await server.listen()
const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] })
try {
  const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, reducedMotion: 'reduce' })
  await page.goto(server.resolvedUrls.local[0])
  await page.waitForSelector('.hero')
  const frames = await page.evaluate(async () => {
    const { artwork } = await import('/src/kinetic.ts')
    const { worlds } = await import('/src/content.ts')
    const canvas = document.createElement('canvas')
    const gl = canvas.getContext('webgl2', { alpha: true, antialias: true })
    if (!gl) throw Error('WebGL2 is needed to render artwork')
    const outputs = []
    gl.enable(gl.DEPTH_TEST)
    for (const [index, { id }] of worlds.entries()) {
      const render = artwork(gl, index)
      for (const size of index === 1 ? [960, 540] : [1440, 720]) {
        canvas.width = canvas.height = size
        gl.viewport(0, 0, size, size)
        gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT)
        render.draw(
          {
            time: [0.16, 3.2, 0.3][index],
            dt: 0,
            x: 0,
            y: 0,
            travel: 0,
            size,
            spin: 0,
            speed: 0,
            quality: 1,
          },
          0,
        )
        if (gl.getError() !== gl.NO_ERROR) throw Error('Artwork failed for ' + id)
        outputs.push({
          name: id + (size <= 720 ? '-sm' : '') + '.webp',
          image: canvas.toDataURL('image/webp', index === 1 ? 0.87 : 0.915),
        })
      }
      render.destroy()
    }
    const image = document.querySelector('.still-art img')
    image.src = outputs[0].image
    await image.decode()
    await document.fonts.ready
    return outputs
  })
  await page.addStyleTag({
    content: `
    header{box-shadow:none;background:none;height:112px;padding:0 6.1vw}
    .brand{font-size:32px}
    nav, .utilities, .hamburger,.hero-foot,.hero .actions,.hero .kicker{display:none}
    .hero{min-height:630px;height:630px;padding-block:90px 0}
    .hero h1{font-size:99px}
    .hero-copy p{font-size:20px;margin-bottom:0;max-width:23em}
    .instrument{width:658px;left:74%}
  `,
  })
  const preview = await page.screenshot({ type: 'jpeg', quality: 92 })
  for (const { name, image } of frames) {
    if (!image.startsWith('data:image/webp;base64,')) throw Error('Missing WebP encoder')
    await writeFile('public/media/' + name, Buffer.from(image.split(',')[1], 'base64'))
  }
  await writeFile('public/media/studio-preview.jpg', preview)
  console.log('Rendered ' + frames.length + ' web images and studio-preview.jpg')
} finally {
  await browser.close()
  await server.close()
}
