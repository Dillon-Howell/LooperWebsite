import { vec3 } from 'gl-matrix'

// The masked object is a closed, fluted torus knot. Extrude a tube along
// the curve's local frame, then derive smooth normals from nearby samples.
function knot() {
  const mesh: number[] = []
  const point = (t: number) => {
    const r = 1.26 + 0.43 * Math.cos(3 * t)
    return vec3.fromValues(r * Math.cos(2 * t), r * Math.sin(2 * t), 0.67 * Math.sin(3 * t))
  }
  function surface(t: number, v: number) {
    const p = point(t),
      tangent = vec3.create(),
      normal = vec3.create(),
      side = vec3.create()
    vec3.subtract(tangent, point(t + 0.001), point(t - 0.001))
    vec3.normalize(tangent, tangent)
    vec3.cross(normal, tangent, [0, 0, 1])
    vec3.normalize(normal, normal)
    vec3.cross(side, tangent, normal)
    const r = 0.475 + 0.062 * Math.cos(v * 5 + 6 * t)
    vec3.scaleAndAdd(p, p, normal, Math.sin(v) * r)
    return vec3.scaleAndAdd(p, p, side, Math.cos(v) * r)
  }
  const ring = 36,
    steps = 210,
    two = Math.PI * 2
  const vertices: number[][] = []
  for (let i = 0; i <= steps; i++)
    for (let j = 0; j <= ring; j++) {
      const t = (i * two) / steps,
        v = (j * two) / ring
      const p = surface(t, v),
        u = vec3.create(),
        w = vec3.create(),
        n = vec3.create()
      vec3.subtract(u, surface(t + 0.002, v), p)
      vec3.subtract(w, surface(t, v + 0.002), p)
      vec3.cross(n, u, w)
      vec3.normalize(n, n)
      vertices.push([...p, ...n, t])
    }
  for (let i = 0; i < steps; i++)
    for (let j = 0; j < ring; j++) {
      const k = i * (ring + 1) + j,
        l = k + ring + 1
      for (const id of [k, l, l + 1, k, l + 1, k + 1]) mesh.push(...vertices[id])
    }
  return mesh
}

function debris() {
  const mesh: number[] = []
  const points = [
    [0.21, 0.8, 0.05],
    [-0.3, -1, -0.1],
    [0.38, 0.12, 0.12],
    [-0.08, 0.16, 0.39],
    [-0.38, -0.1, -0.08],
    [0.04, -0.09, -0.32],
  ]
  for (let id = 0; id < 30; id++) {
    for (let i = 0; i < 4; i++)
      for (let cap = 0; cap < 2; cap++) {
        const a = points[cap],
          b = points[2 + i],
          c = points[2 + ((i + 1) % 4)]
        const u = vec3.create(),
          v = vec3.create(),
          n = vec3.create()
        vec3.sub(u, b, a)
        vec3.sub(v, c, a)
        vec3.cross(n, u, v)
        vec3.normalize(n, n)
        for (const p of [a, b, c]) mesh.push(...p, ...n, id)
      }
  }
  return mesh
}

const uniforms = `
precision highp float;
uniform float t,aspect,scroll,scale,pulse,world;
uniform vec2 mouse;
float hash(float i){return fract(sin(i*43.1+13.4)*1458.329);}
mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,s,-s,c);}
`
const vertex = `#version 300 es
${uniforms}
layout(location=0) in vec3 pos;
layout(location=1) in vec3 norm;
layout(location=2) in float id;
out vec3 normal;
out float track,fade;
void main(){
  vec3 p=pos,n=norm;
  track=id;
  #ifdef KNOT
    float rx=t*.126+mouse.x*.8+scroll*.88;
    float ry=t*.09+mouse.y*.72;
    p.xz*=rot(rx); n.xz*=rot(rx);
    p.yz*=rot(ry); n.yz*=rot(ry);
    p.xy*=rot(.4); n.xy*=rot(.4);
    p.xy*=min(1.,aspect)*.45;
    p.xy+=mouse*.04;
    fade=1.;
  #else
    float r=hash(id+3.),q=hash(id+18.);
    float rx=t*(r-.5)*.51+12.*r;
    p.xz*=rot(rx);n.xz*=rot(rx);
    p.xy*=rot(q*3.+.24*sin(t*.38+id));n.xy*=rot(q*3.+.24*sin(t*.38+id));
    p*=.008+.025*r*r;
    vec2 centre=vec2(-.1+hash(id+3.715)*1.3,q*2.5-1.28);
    centre.y+=.065*sin(id+t*(.19+r*.15))+.19*scroll;
    centre+=mouse*(.02+.064*r);
    p.xy+=centre*vec2(aspect,1.);
    p.z+=r*1.3-.6;
    fade=smoothstep(.37,.72,length(centre-vec2(.5,.1)));
  #endif
  normal=n;
  float w=1.-p.z*.078;
  gl_Position=vec4(p.x/aspect,p.y,-p.z*.22,w);
}`
const fragment = `#version 300 es
${uniforms}
in vec3 normal;
in float track,fade;
out vec4 color;
void main(){
  vec3 n=normalize(normal);
  if(n.z<0.)n=-n;
  float key=max(0.,dot(n,normalize(vec3(1.1,.62+.8*mouse.y,.24))));
  float rim=pow(1.-n.z,3.);
  vec3 light=vec3(.045,.04,.037)+vec3(.11,.105,.1)*key;
  #ifdef KNOT
    float lobe=dot(n,normalize(vec3(-.7,1.,.23)));
    float streak=pow(max(0.,lobe),18.);
    float ridge=.55+.45*smoothstep(-.8,.75,sin(track*165.));
    float stripe=pow(1.-abs(sin(n.y*4.+.4*t+track*3.)),7.);
    float scan=step(.12,fract(gl_FragCoord.y*.29));
    vec3 ember=vec3(1.,.195,.043);
    light*=.38;
    light+=ridge*(vec3(.64,.62,.58)*(streak+.14*stripe)+ember*(pow(key,9.)*1.3+.75*rim));
    light*=.52+.48*scan;
  #else
    if(fade<.25)discard;
    light+=vec3(1.,.53,.23)*pow(key,9.)*.83+rim*.28+vec3(.038);
  #endif
  color=vec4(light,fade);
}`
const sparks = `#version 300 es
${uniforms}
out float intensity;
void main(){
  float id=float(gl_VertexID);
  float z=hash(id+7.),y=hash(id+32.);
  float d=1.+z*1.5;
  vec2 p=vec2(hash(id)*2.6,y*2.5);
  float angle=hash(id+56.)*6.28;
  p+=vec2(.034*t,.028*t)*d;
  p=mod(p,vec2(2.6,2.5))-vec2(1.3,1.25);
  p+=vec2(.046*sin(t*.42+angle),.04*cos(t*.61+id))+.055*mouse*d;
  p.y+=scroll*(.12+.34*z);
  float hit=(1.-pulse)*4.*z;
  p+=vec2(sin(angle),cos(angle))*pulse*.22;
  gl_Position=vec4(p,0.,1.);
  intensity=(.22+.78*z)*(.55+.45*sin(t*2.+angle))*smoothstep(-.85,.26,p.x);
  gl_PointSize=scale*(1.65+6.*pow(z,5.)+pulse*hit*7.);
}`
const glow = `#version 300 es
precision highp float;
in float intensity;
out vec4 color;
void main(){
  vec2 d=gl_PointCoord-vec2(.5);
  float v=length(vec2(d.x-d.y*.75,d.y*.45));
  float f=1.-smoothstep(.015,.245,v);
  color=vec4(1.,.235+.44*f,.063+.15*f,(f+.23*max(0.,1.-2.*length(d)))*intensity);
}`

function program(gl: WebGL2RenderingContext, vs: string, fs: string) {
  const obj = gl.createProgram()!
  for (const [type, source] of [
    [gl.VERTEX_SHADER, vs],
    [gl.FRAGMENT_SHADER, fs],
  ] as const) {
    const shader = gl.createShader(type)!
    gl.shaderSource(shader, source)
    gl.compileShader(shader)
    gl.attachShader(obj, shader)
    gl.deleteShader(shader)
  }
  gl.linkProgram(obj)
  if (!gl.getProgramParameter(obj, gl.LINK_STATUS)) {
    const problem = gl.getProgramInfoLog(obj)
    gl.deleteProgram(obj)
    throw Error(problem || 'Shader link failed')
  }
  const loc = (name: string) => gl.getUniformLocation(obj, name)
  return {
    obj,
    t: loc('t'),
    aspect: loc('aspect'),
    mouse: loc('mouse'),
    scroll: loc('scroll'),
    pulse: loc('pulse'),
    scale: loc('scale'),
  }
}

export function install(canvas: HTMLCanvasElement, sculpture: boolean) {
  const parent = canvas.parentElement!
  const scenery = parent.querySelector<HTMLElement>('.landscape')
  const gl = canvas.getContext('webgl2', {
    alpha: true,
    antialias: sculpture,
    premultipliedAlpha: false,
    powerPreference: 'low-power',
  })
  if (!gl) return
  canvas.hidden = false
  const define = (s: string) => (sculpture ? s.replace('\n', '\n#define KNOT\n') : s)
  const solid = program(gl, define(vertex), define(fragment))
  const dust = sculpture ? null : program(gl, sparks, glow)
  const data = new Float32Array(sculpture ? knot() : debris())
  const buffer = gl.createBuffer()
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer)
  gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW)
  for (let slot = 0; slot < 3; slot++) {
    gl.enableVertexAttribArray(slot)
    gl.vertexAttribPointer(slot, slot === 2 ? 1 : 3, gl.FLOAT, false, 28, slot * 12)
  }
  let x = 0,
    y = 0,
    mx = 0,
    my = 0,
    scroll = 0,
    pulse = 0,
    t = 0,
    last = 0,
    id = 0
  let visible = false,
    slow = 0,
    quality = 1,
    width = 1,
    height = 1,
    ratio = 1
  function size() {
    width = canvas.clientWidth
    height = canvas.clientHeight
    ratio = Math.min(devicePixelRatio, 1.6, Math.sqrt(2200000 / (width * height))) * quality
    canvas.width = Math.max(1, Math.round(width * ratio))
    canvas.height = Math.max(1, Math.round(height * ratio))
    gl!.viewport(0, 0, canvas.width, canvas.height)
  }
  function activate(render: typeof solid) {
    gl!.useProgram(render.obj)
    gl!.uniform1f(render.t, t)
    gl!.uniform1f(render.scroll, scroll)
    gl!.uniform1f(render.aspect, width / height)
    gl!.uniform1f(render.pulse, pulse)
    gl!.uniform1f(render.scale, ratio)
    gl!.uniform2f(render.mouse, x, y)
  }
  function frame(now: number) {
    const delta = last ? now - last : 16.7
    if (delta < 14) {
      id = requestAnimationFrame(frame)
      return
    }
    if (delta > 27) slow++
    else slow = Math.max(0, slow - 1)
    if (slow > 35 && quality > 0.62) {
      quality *= 0.78
      size()
      slow = 0
    }
    last = now
    const dt = Math.min(delta, 0.07 * 1000) * 0.001
    t += dt
    x += (mx - x) * dt * 3
    y += (my - y) * dt * 3
    pulse = Math.max(0, pulse - dt * 0.72)
    scroll = -parent.getBoundingClientRect().top / height
    if (sculpture) canvas.classList.add('rendering')
    if (scenery) {
      const portrait = height > width * 0.82
      const pan = portrait ? Math.min(width * 0.01, 5) : 10
      scenery.style.transform =
        'translate3d(' +
        -x * pan +
        'px,' +
        (y * pan * 0.7 + scroll * height * (portrait ? 0.035 : 0.13)) +
        'px,0) scale(' +
        (1.025 + scroll * 0.06 + pulse * 0.018) +
        ')'
    }
    gl!.clear(gl!.COLOR_BUFFER_BIT | gl!.DEPTH_BUFFER_BIT)
    if (sculpture || parent.dataset.world === '0') {
      gl!.enable(gl!.DEPTH_TEST)
      gl!.disable(gl!.BLEND)
      activate(solid)
      gl!.drawArrays(gl!.TRIANGLES, 0, data.length / 7)
    }
    if (dust) {
      gl!.disable(gl!.DEPTH_TEST)
      gl!.enable(gl!.BLEND)
      gl!.blendFuncSeparate(gl!.SRC_ALPHA, gl!.ONE, gl!.ONE, gl!.ONE)
      activate(dust)
      gl!.drawArrays(gl!.POINTS, 0, width < 700 ? 155 : 340)
    }
    id = requestAnimationFrame(frame)
  }
  function sync() {
    cancelAnimationFrame(id)
    last = 0
    if (visible && !document.hidden && !gl!.isContextLost()) id = requestAnimationFrame(frame)
  }
  function point(e: PointerEvent) {
    const box = parent.getBoundingClientRect()
    mx = ((e.clientX - box.left) / width) * 2 - 1
    my = 1 - ((e.clientY - box.top) / height) * 2
  }
  function reset() {
    mx = my = 0
  }
  function burst(e: PointerEvent) {
    if (!(e.target as Element).closest('button:not(.companion),a')) pulse = 1
  }
  const io = new IntersectionObserver(([e]) => {
    visible = e.isIntersecting
    sync()
  })
  const ro = new ResizeObserver(size)
  function lost() {
    cancelAnimationFrame(id)
    canvas.hidden = true
    canvas.classList.remove('rendering')
  }
  io.observe(canvas)
  ro.observe(canvas)
  parent.addEventListener('pointermove', point)
  parent.addEventListener('pointerleave', reset)
  parent.addEventListener('pointerdown', burst)
  document.addEventListener('visibilitychange', sync)
  canvas.addEventListener('webglcontextlost', lost)
  return () => {
    cancelAnimationFrame(id)
    io.disconnect()
    ro.disconnect()
    parent.removeEventListener('pointermove', point)
    parent.removeEventListener('pointerleave', reset)
    parent.removeEventListener('pointerdown', burst)
    canvas.removeEventListener('webglcontextlost', lost)
    document.removeEventListener('visibilitychange', sync)
    gl.deleteProgram(solid.obj)
    if (dust) gl.deleteProgram(dust.obj)
    gl.deleteBuffer(buffer)
    canvas.classList.remove('rendering')
    gl.clear(gl.COLOR_BUFFER_BIT)
    canvas.width = 1
    canvas.height = 1
    if (scenery) scenery.style.transform = ''
  }
}
