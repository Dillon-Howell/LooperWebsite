import { writeFile } from 'node:fs/promises'

// A family of closed radial waves. A cubic per short arc follows the exact
// tangents at both ends, so the browser can scale it without a dense polyline.
const loops = []
const steps = 48
const step = (Math.PI * 2) / steps
const coord = (x, y) => x.toFixed(1) + ' ' + y.toFixed(1)
for (let row = 0; row < 136; row++) {
  const phase = (Math.PI * 2 * row) / 136
  let path = ''
  for (let i = 0; i <= steps; i++) {
    const t = i * step
    const c = Math.cos(t),
      s = Math.sin(t),
      a = 3 * t + phase,
      b = 2 * t - 2 * phase
    const r = 302 + 97 * Math.cos(a) + 40 * Math.cos(b)
    const dr = -291 * Math.sin(a) - 80 * Math.sin(b)
    const x = 500 + r * c + 59 * Math.cos(phase - 0.5)
    const y = 490 + r * s + 74 * Math.sin(phase)
    const dx = ((dr * c - r * s) * step) / 3,
      dy = ((dr * s + r * c) * step) / 3
    path += i
      ? (i === 1 ? ' ' : 'S') + coord(x - dx, y - dy) + ' ' + coord(x, y)
      : 'M' + coord(x, y) + 'C' + coord(x + dx, y + dy)
  }
  loops.push('<path d="' + path + 'Z"/>')
}
await writeFile(
  'public/media/guilloche.svg',
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 1000" stroke="#100c09" stroke-width="1.7" fill="none">' +
    loops.join('') +
    '</svg>',
)
