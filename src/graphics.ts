import { mesh, program, stage } from './stage'
import { vec3 } from 'gl-matrix'

// The masked object is a closed, fluted torus knot. Extrude a tube along
// the curve's local frame, then derive smooth normals from nearby samples.
function knot() {
  const indices: number[] = []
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
      indices.push(k, l, l + 1, k, l + 1, k + 1)
    }
  return { vertices: vertices.flat(), indices }
}

const vertex = `
uniform vec4 frame;
uniform vec2 hand;
uniform vec3 view;
layout(location=0) in vec3 pos;
layout(location=1) in vec3 norm;
layout(location=2) in float id;
out vec3 normal;
out float track;
mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,s,-s,c);}
void main(){
  vec3 p=pos,n=norm;
  track=id;
  float rx=frame.x*.126+hand.x*.8+frame.y*.88;
  float ry=frame.x*.09+hand.y*.72;
  p.xz*=rot(rx); n.xz*=rot(rx);
  p.yz*=rot(ry); n.yz*=rot(ry);
  p.xy*=rot(.4); n.xy*=rot(.4);
  p.xy*=min(1.,view.x)*.45;
  p.xy+=hand*.04;
  normal=n;
  gl_Position=vec4(p.x/view.x,p.y,-p.z*.22,1.-p.z*.078);
}`
const fragment = `
uniform vec4 frame;
uniform vec2 hand;
in vec3 normal;
in float track;
out vec4 color;
void main(){
  vec3 n=normalize(normal);
  if(n.z<0.)n=-n;
  float key=max(0.,dot(n,normalize(vec3(1.1,.62+.8*hand.y,.24))));
  float rim=pow(max(0.,1.-n.z),3.);
  vec3 light=vec3(.045,.04,.037)+vec3(.11,.105,.1)*key;
  float lobe=dot(n,normalize(vec3(-.7,1.,.23)));
  float streak=pow(max(0.,lobe),18.);
  float ridge=.55+.45*smoothstep(-.8,.75,sin(track*165.));
  float stripe=pow(1.-abs(sin(n.y*4.+.4*frame.x+track*3.)),7.);
  float scan=step(.12,fract(gl_FragCoord.y*.29));
  vec3 ember=vec3(1.,.195,.043);
  light*=.38;
  light+=ridge*(vec3(.64,.62,.58)*(streak+.14*stripe)+ember*(pow(key,9.)*1.3+.75*rim));
  light*=.52+.48*scan;
  color=vec4(light,1.);
}`
export function install(canvas: HTMLCanvasElement) {
  return stage(canvas, (gl) => {
    const shader = program(gl, vertex, fragment)
    const { vertices, indices } = knot()
    const shape = mesh(gl, vertices, [3, 3, 1], indices)
    gl.enable(gl.DEPTH_TEST)
    return {
      paint(frame) {
        shader.activate(frame)
        shape.draw()
      },
      destroy() {
        shader.destroy()
        shape.destroy()
      },
    }
  })
}
