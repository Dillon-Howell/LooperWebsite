/** WebGL resources, interaction and the clock shared by each independent scene. */
export type GL = WebGL2RenderingContext
export type Frame = {
  time: number
  dt: number
  x: number
  y: number
  travel: number
  size: number
  spin: number
  speed: number
  quality: number
}
type Setup = (
  gl: GL,
  root: HTMLElement,
) => {
  paint: (frame: Frame) => void
  destroy: () => void
}

export function program(gl: GL, vertex: string, fragment: string) {
  const handle = gl.createProgram()!
  for (const [type, code] of [
    [gl.VERTEX_SHADER, vertex],
    [gl.FRAGMENT_SHADER, fragment],
  ] as const) {
    const shader = gl.createShader(type)!
    gl.shaderSource(shader, '#version 300 es\nprecision highp float;\n' + code)
    gl.compileShader(shader)
    gl.attachShader(handle, shader)
    gl.deleteShader(shader)
  }
  gl.linkProgram(handle)
  if (!gl.getProgramParameter(handle, gl.LINK_STATUS)) {
    const issue = gl.getProgramInfoLog(handle)
    gl.deleteProgram(handle)
    throw Error(issue || 'Shader link failed')
  }
  const uniform = (name: string) => gl.getUniformLocation(handle, name)
  const frame = uniform('frame'),
    hand = uniform('hand'),
    view = uniform('view')
  return {
    activate({ time, travel, spin, speed, x, y, size, quality }: Frame) {
      gl.useProgram(handle)
      gl.uniform4f(frame, time, travel, spin, speed)
      gl.uniform2f(hand, x, y)
      gl.uniform3f(view, gl.drawingBufferWidth / gl.drawingBufferHeight, size, quality)
    },
    uniform,
    destroy: () => gl.deleteProgram(handle),
  }
}

/** Attribute arrays have a fixed interleaved layout. Optional indices are shared across instances. */
export function mesh(gl: GL, vertices: number[], layout: number[], indices?: number[]) {
  const vao = gl.createVertexArray()
  gl.bindVertexArray(vao)
  const buffer = gl.createBuffer()
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer)
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(vertices), gl.STATIC_DRAW)
  const stride = layout.reduce((a, b) => a + b, 0)
  let offset = 0
  layout.forEach((count, channel) => {
    gl.enableVertexAttribArray(channel)
    gl.vertexAttribPointer(channel, count, gl.FLOAT, false, 4 * stride, 4 * offset)
    offset += count
  })
  const elements = indices ? gl.createBuffer() : null
  if (indices) {
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, elements)
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(indices), gl.STATIC_DRAW)
  }
  gl.bindVertexArray(null)
  const count = indices ? indices.length : vertices.length / stride
  return {
    draw(instances = 1) {
      gl.bindVertexArray(vao)
      if (elements) gl.drawElementsInstanced(gl.TRIANGLES, count, gl.UNSIGNED_SHORT, 0, instances)
      else gl.drawArraysInstanced(gl.TRIANGLES, 0, count, instances)
      gl.bindVertexArray(null)
    },
    destroy() {
      gl.deleteVertexArray(vao)
      gl.deleteBuffer(buffer)
      gl.deleteBuffer(elements)
    },
  }
}

export function stage(canvas: HTMLCanvasElement, setup: Setup) {
  const root = canvas.parentElement!
  const target = root.closest<HTMLElement>('section') ?? root
  const button = root.querySelector<HTMLButtonElement>('.turn')
  const gl = canvas.getContext('webgl2', {
    alpha: true,
    antialias: true,
    premultipliedAlpha: true,
    powerPreference: 'low-power',
  })
  if (!gl) return
  canvas.hidden = false
  let scene = setup(gl, root)
  let visible = false,
    raf = 0,
    last = 0,
    slow = 0,
    quality = 1
  let time = 0,
    x = 0,
    y = 0,
    mx = 0,
    my = 0,
    travel = 0,
    spin = 0,
    speed = 0
  let finger = -1,
    initial = 0,
    previous = 0,
    at = 0,
    moved = false
  function resize() {
    const w = Math.max(1, canvas.clientWidth),
      h = Math.max(1, canvas.clientHeight)
    const ratio = Math.min(devicePixelRatio, 2, Math.sqrt(2140000 / (w * h))) * quality
    canvas.width = Math.max(1, Math.round(w * ratio))
    canvas.height = Math.max(1, Math.round(h * ratio))
    gl!.viewport(0, 0, canvas.width, canvas.height)
    scroll()
  }
  function scroll() {
    const { top, height } = target.getBoundingClientRect()
    travel = Math.max(-1, Math.min(1, -top / height))
  }
  function tick(now: number) {
    const elapsed = last ? now - last : 16.67
    if (elapsed < 14) {
      raf = requestAnimationFrame(tick)
      return
    }
    slow = elapsed > 27 ? slow + 1 : Math.max(0, slow - 1)
    if (slow > 32 && quality > 0.64) {
      slow = 0
      quality *= 0.79
      resize()
    }
    last = now
    const dt = Math.min(0.065, elapsed * 0.001)
    time += dt
    const smooth = 1 - Math.exp(-dt * 5)
    x += (mx - x) * smooth
    y += (my - y) * smooth
    if (finger === -1) {
      spin += speed * dt
      speed *= Math.exp(-dt * 1.86)
    }
    gl!.clear(gl!.COLOR_BUFFER_BIT | gl!.DEPTH_BUFFER_BIT)
    try {
      scene.paint({ time, dt, x, y, travel, size: canvas.width, spin, speed, quality })
    } catch {
      // Restore the matching still even if a later shader cannot be allocated.
      canvas.classList.remove('rendering')
      canvas.hidden = true
      return
    }
    if (!canvas.classList.contains('rendering')) canvas.classList.add('rendering')
    raf = requestAnimationFrame(tick)
  }
  function sync() {
    cancelAnimationFrame(raf)
    last = 0
    if (visible && !document.hidden && !document.querySelector('dialog[open]') && !gl!.isContextLost()) {
      scroll()
      raf = requestAnimationFrame(tick)
    }
  }
  function point(e: PointerEvent) {
    if (e.pointerType === 'touch' && finger < 0) return
    const box = root.getBoundingClientRect()
    mx = Math.max(-1, Math.min(1, (2 * (e.clientX - box.left)) / box.width - 1))
    my = Math.max(-1, Math.min(1, 1 - (2 * (e.clientY - box.top)) / box.height))
    if (e.pointerId !== finger) return
    if (Math.abs(e.clientX - initial) > 5) moved = true
    const step = ((e.clientX - previous) * 5) / box.width
    spin += step
    speed = Math.max(-8, Math.min(8, (step * 1000) / Math.max(8, e.timeStamp - at)))
    previous = e.clientX
    at = e.timeStamp
  }
  function down(e: PointerEvent) {
    if (e.button !== 0 || !e.isPrimary) return
    initial = previous = e.clientX
    speed = 0
    at = e.timeStamp
    moved = false
    finger = e.pointerId
    button?.setPointerCapture(finger)
  }
  function up(e: PointerEvent) {
    if (e.pointerId !== finger) return
    if (e.timeStamp - at > 90) speed = 0
    finger = -1
    if (e.pointerType === 'touch') reset()
  }
  function flick(e: MouseEvent) {
    if (!moved || !e.detail) speed = 5.9
  }
  function reset() {
    mx = my = 0
  }
  function lost(e: Event) {
    e.preventDefault()
    cancelAnimationFrame(raf)
    canvas.classList.remove('rendering')
  }
  function restored() {
    scene = setup(gl!, root)
    resize()
    sync()
  }
  const io = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting
    sync()
  })
  const ro = new ResizeObserver(resize)
  document.addEventListener('studio-viewer', sync)
  resize()
  io.observe(canvas)
  ro.observe(canvas)
  target.addEventListener('pointermove', point)
  target.addEventListener('pointerleave', reset)
  button?.addEventListener('pointerdown', down)
  button?.addEventListener('lostpointercapture', up)
  button?.addEventListener('click', flick)
  document.addEventListener('visibilitychange', sync)
  window.addEventListener('scroll', scroll, { passive: true })
  canvas.addEventListener('webglcontextlost', lost)
  canvas.addEventListener('webglcontextrestored', restored)
  return () => {
    cancelAnimationFrame(raf)
    io.disconnect()
    ro.disconnect()
    document.removeEventListener('studio-viewer', sync)
    target.removeEventListener('pointermove', point)
    target.removeEventListener('pointerleave', reset)
    button?.removeEventListener('pointerdown', down)
    button?.removeEventListener('lostpointercapture', up)
    button?.removeEventListener('click', flick)
    document.removeEventListener('visibilitychange', sync)
    window.removeEventListener('scroll', scroll)
    canvas.removeEventListener('webglcontextlost', lost)
    canvas.removeEventListener('webglcontextrestored', restored)
    scene.destroy()
    gl.useProgram(null)
    canvas.classList.remove('rendering')
    canvas.width = canvas.height = 1
  }
}
