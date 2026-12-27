import { mesh, program, stage, type Frame, type GL } from './stage'

// A rounded, chamfered plate. Only one cross section is uploaded. Each
// instance is placed in the moving local frame of the circular centreline.
function plate(gl: GL) {
  const v: number[] = [],
    ix: number[] = []
  const sides = 7,
    perimeter = sides * 4
  // Tangent offset, perimeter inset, normal, amount of polished edge
  const rings = [
    [-1, 0.004, 0, -1, 0],
    [-0.65, 0.0006, 0.82, -0.57, 1],
    [-0.3, 0, 1, 0, 1],
    [0.3, 0, 1, 0, 1],
    [0.65, 0.0006, 0.82, 0.57, 1],
    [1, 0.004, 0, 1, 0],
  ]
  for (const [i, [z, inset, r, side, rim]] of rings.entries()) {
    for (let j = 0; j < perimeter; j++) {
      const corner = Math.floor(j / sides)
      const a = ((corner + (j % sides) / (sides - 1)) * Math.PI) / 2
      const x = Math.cos(a),
        y = Math.sin(a)
      const cx = corner === 0 || corner === 3 ? 0.252 : -0.252
      const cy = corner < 2 ? 0.122 : -0.122
      v.push(cx + (0.055 - inset) * x, cy + (0.055 - inset) * y, z, x * r, y * r, side, rim)
      const a0 = i * perimeter + j,
        a1 = i * perimeter + ((j + 1) % perimeter)
      if (i > 0) ix.push(a0, a1, a0 - perimeter, a0 - perimeter, a1, a1 - perimeter)
    }
  }
  for (const f of [-1, 1]) {
    const c = v.length / 7,
      start = f === -1 ? 0 : (rings.length - 1) * perimeter
    v.push(0, 0, f, 0, 0, f, -1)
    for (let j = 0; j < perimeter; j++) ix.push(c, start + j, start + ((j + 1) % perimeter))
  }
  return mesh(gl, v, [3, 3, 1], ix)
}

// Cube made from six inset faces, twelve chamfers and eight corner facets.
function block(gl: GL) {
  const vertices: number[] = []
  const unit = [
    [1, 0, 0],
    [0, 1, 0],
    [0, 0, 1],
  ]
  const signs = [-1, 1]
  function polygon(normal: number[], corners: number[][]) {
    const [a, b, c, d] = corners
    for (const p of d ? [a, b, c, a, c, d] : corners) vertices.push(...p, ...normal)
  }
  const point = (axis: number, x: number, y: number, z: number) =>
    unit.map((_, i) => [x, 0.89 * y, 0.89 * z][(i + 3 - axis) % 3])
  for (let i = 0; i < 3; i++)
    for (const s of signs) {
      polygon(
        unit[i].map((n) => s * n),
        [point(i, s, 1, 1), point(i, s, 1, -1), point(i, s, -1, -1), point(i, s, -1, 1)],
      )
      for (const t of signs) {
        const j = (i + 1) % 3
        polygon(
          unit[i].map((a, k) => s * a + t * unit[j][k]),
          [point(i, s, t, 1), point(i, s, t, -1), point(j, t, -1, s), point(j, t, 1, s)],
        )
      }
    }
  for (const x of signs)
    for (const y of signs)
      for (const z of signs) polygon([x, y, z], [point(0, x, y, z), point(1, y, z, x), point(2, z, x, y)])
  return mesh(gl, vertices, [3, 3])
}
const common = `
uniform vec4 frame;
uniform vec2 hand;
uniform vec3 view;
uniform float reveal;
#define t frame.x
#define travel frame.y
#define spin frame.z
const float TAU=6.283185307;
mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,s,-s,c);}
float hash(float x){return fract(sin(x*139.831+1.375)*3422.167);}
vec4 project(vec3 p){
  p.xy*= .95*(1.+travel*.046)*(1.-.25*reveal);
  p.xy+=vec2(hand.x*.016,hand.y*.014+travel*.032);
  return vec4(p.x/view.x,p.y,-p.z*.5,1.-p.z*.168);
}
`

const ribbonVertex =
  common +
  `
layout(location=0) in vec3 local;
layout(location=1) in vec3 normal;
layout(location=2) in float edge;
out vec3 P,N;
out float rim,u;
uniform float count;
void main(){
  u=float(gl_InstanceID)*TAU/count;
  float a=u+spin-t*.069+travel*.88;
  float shock=smoothstep(.01,5.,abs(frame.w));
  float twist=1.5*u+t*.235+.51+.09*sin(u*3.+t*.7)+hand.x*.18+shock*.135*sin(u*11.-t*4.);
  vec2 uv=rot(twist)*local.xy;
  vec2 nv=rot(twist)*normal.xy;
  vec3 radial=vec3(cos(a),sin(a),0.);
  vec3 tangent=vec3(-radial.y,radial.x,0.);
  vec3 axis=vec3(0.,0.,1.);
  float d=.555+uv.x+shock*.024*sin(u*28.+t*4.);
  vec3 p=radial*d + tangent*(local.z*d*1.5/count) +
         axis*(uv.y+.087*sin(u*3.+.38+t*.25));
  vec3 n=radial*nv.x+axis*nv.y+tangent*normal.z;
  float tilt=.65+.11*sin(t*.38)+.27*hand.y+.16*sin(spin)+travel*.45;
  float yaw=.25+.16*hand.x+.10*cos(t*.44)+.19*sin(spin*.5);
  float turn=-.69+sin(t*.16)*.15+reveal*.48;
  p.yz=rot(tilt)*p.yz; n.yz=rot(tilt)*n.yz;
  p.xz=rot(yaw)*p.xz; n.xz=rot(yaw)*n.xz;
  p.xy=rot(turn)*p.xy; n.xy=rot(turn)*n.xy;
  P=p;N=n;rim=edge;
  gl_Position=project(p);
}`

const ribbonFragment =
  common +
  `
in vec3 P,N;
in float rim,u;
out vec4 color;
void main(){
  vec3 n=normalize(N);
  vec3 v=normalize(vec3(-P.xy*.168,1.-P.z*.168));
  if(dot(n,v)<0.)n=-n;
  vec3 r=reflect(-v,n);
  float fres=pow(1.-clamp(dot(n,v),0.,1.),3.);
  vec3 lamp=normalize(vec3(-.48+hand.x*.36,.85+.16*hand.y,.59));
  float key=max(0.,dot(n,lamp));
  float foil=.5+.5*sin(4.5*n.x-6.*n.y+P.x*4.+.6*sin(t*.37));
  float sheen=pow(max(0.,dot(r,lamp)),9.);
  float sky=smoothstep(-.23,.71,r.y+.17*r.x);
  float strip=pow(max(0.,dot(r,normalize(vec3(.7,1.,.1)))),12.);
  float front=smoothstep(-.6,.25,P.z);
  float top=smoothstep(-.53,.72,P.y);
  float edge=clamp(rim,0.,1.);
  float lip=pow(max(0.,1.+min(rim,0.)),9.);
  float cuts=pow(.5+.5*cos(u*18.),3.);
  float shine=.059+.38*key+.28*foil+.35*sky+1.15*sheen+1.2*strip+.44*fres;
  vec3 ivory=vec3(.98,.98,.945);
  vec3 ember=vec3(1.,.072,.022);
  float glow=.5-.5*sin(u*3.+.5*t+spin*.6-.7);
  float copper=smoothstep(.35,.75,glow-.53*P.y+.12*sin(P.x*7.));
  vec3 light=vec3(.012,.014,.016)+ivory*(.045+.19*key+.09*sky)*(.18+.82*lip);
  light+=mix(ivory,ember,copper)*shine*edge*(.8+.52*top+.46*copper);
  light+=ember*(.073+.31*lip+.24*edge)*copper;
  light+=ivory*edge*(.07*cuts+.35*sheen);
  float sweep=exp(-abs(6.*(P.y+.67*P.x+.85*cos(t*.42+hand.x*.56))));
  float scan=exp(-abs(80.*(P.y-.70*sin(t*.48+hand.y*.47))));
  light*=.18+.82*front;
  light*=.61+.35*smoothstep(-.09,.71,P.y-P.x*.42)+.23*sweep;
  light+=ember*((.27+.49*edge)*sweep+.24*scan)*(.14+lip*.86);
  light+=vec3(.046,.012,.011)*(1.-front);
  light+=sweep*edge*vec3(.28,.04,.02)*smoothstep(.7,4.,abs(frame.w));
  color=vec4(light*(1.-reveal),1.-reveal);
}`

const streamVertex =
  common +
  `
out vec3 tint;
out float energy;
uniform vec2 grid;
void main(){
  float id=float(gl_VertexID);
  float i=mod(id,grid.x), j=floor(id/grid.x);
  float a=TAU*(i+mod(j,2.)*.5)/grid.x, b=(j+.5)*3.14159265/grid.y;
  float longitude=a+.5*sin(b*4.-t*.38);
  vec3 d=vec3(sin(b)*cos(longitude),cos(b),sin(b)*sin(longitude));
  float wave=sin(3.5*d.x+5.*d.y+3.*d.z+t*.56);
  float ridge=sin(8.*d.y+3.*d.z+wave*2.+t*.3);
  float ripple=sin(6.*d.x-4.*d.z+t*.67);
  vec3 p=d*(.715+.09*wave+.061*ridge+.056*ripple);
  p.xz=rot(t*.065+spin+hand.x*.34+travel)*p.xz;
  p.yz=rot(.69+.28*hand.y+.15*sin(.23*t))*p.yz;
  p.xy=rot(-.68+travel*.48+reveal)*p.xy;
  gl_Position=project(p);
  float hot=smoothstep(-.13,.33,ripple*.55+wave*.4-.3*p.y);
  float lit=smoothstep(-.5,.5,p.z);
  float rare=pow(.5+.5*sin(8.*a+4.*b+t*.48),10.);
  tint=mix(vec3(.94,.92,.81),vec3(1.,.084,.026),hot)+vec3(.14*rare);
  energy=(.21+.63*lit+.2*rare)*(.72+.25*ridge)*(1.-reveal);
  gl_PointSize=max(1.15,view.y*.0037*(.64+.41*lit+.25*rare));
}`
const points = `
in vec3 tint;
in float energy;
out vec4 color;
void main(){
  float opacity=energy*(1.-smoothstep(.19,.5,length(gl_PointCoord-.5)));
  color=vec4(tint*opacity,opacity);
}`

const latticeVertex =
  common +
  `
layout(location=0) in vec3 local;
layout(location=1) in vec3 normal;
out vec3 P,N,origin;
out float hot;
void main(){
  float index=float(gl_InstanceID);
  vec3 cell=vec3(mod(index,7.),mod(floor(index/7.),7.),floor(index/49.))-3.;
  float h=hash(index+1.);
  float radius=length(cell);
  float wave=.5+.5*cos(t*.87-radius*1.5+spin*.72);
  float pulse=wave*wave*.5+min(abs(frame.w)*.16,.72);
  vec3 n=normalize(normal);
  float outer=step(3.8,radius);
  float s=.062-.015*outer+.006*wave;
  vec3 p=local*s;
  float drift=(h-.5)*(.19+outer*.8)*pulse;
  p.xy=rot(drift)*p.xy;n.xy=rot(drift)*n.xy;
  p.xz=rot(drift*1.8)*p.xz;n.xz=rot(drift*1.8)*n.xz;
  vec3 center=cell*(.15+.014*pulse+.024*outer*h*wave);
  vec3 q=p+center;
  float a=.72+t*.14+spin+travel*.8+hand.x*.22;
  float b=.55+.19*sin(t*.3+spin)+.3*hand.y;
  float c=.1*sin(t*.56)+.4*reveal;
  q.xz=rot(a)*q.xz;n.xz=rot(a)*n.xz;
  q.yz=rot(b)*q.yz;n.yz=rot(b)*n.yz;
  q.xy=rot(c)*q.xy;n.xy=rot(c)*n.xy;
  N=n;P=q;origin=local;
  hot=max(1.-smoothstep(1.75,3.32,radius),step(.955,h)*.94);
  gl_Position=project(q*.9);
}`
const latticeFragment =
  common +
  `
in vec3 N,P,origin;
in float hot;
out vec4 color;
void main(){
  vec3 n=normalize(N);
  if(n.z<0.)n=-n;
  vec3 viewDir=normalize(vec3(-P.xy*.168,1.-P.z*.168));
  vec3 key=normalize(vec3(-.6+hand.x*.42,.72,.57));
  float lit=max(0.,dot(n,key));
  float rim=pow(1.-clamp(dot(n,viewDir),0.,1.),3.);
  float shine=pow(max(dot(reflect(-viewDir,n),key),0.),12.);
  float occ=smoothstep(.31,.76,length(P));
  vec3 face=abs(origin);
  float edge=smoothstep(.75,.99,max(max(min(face.x,face.y),min(face.x,face.z)),min(face.z,face.y)));
  vec3 light=vec3(.038,.036,.03)+vec3(.66,.675,.67)*(.12+lit*.48+.62*shine+.31*rim)*(.24+.76*occ);
  light+=edge*vec3(.49,.45,.41)*(.22+lit+.28*shine);
  light+=vec3(.56,.09,.02)*pow(max(0.,dot(n,-normalize(P))),2.);
  light=mix(light,vec3(1.28,.066,.012)+lit*vec3(.42,.31,.14)+.31*edge,hot);
  light*=.45+.55*smoothstep(-.5,.21,P.z);
  color=vec4(light*(1.-reveal),1.-reveal);
}`

// Specks follow a shallow air current. Their velocity reacts to the handwheel.
const dustVertex =
  common +
  `
out vec3 tint;
out float energy;
void main(){
  float i=float(gl_VertexID);
  float q=hash(i+4.);
  float phase=hash(i+11.)*TAU;
  float a=phase+spin*(.09+.18*q)+t*(.012+q*.034);
  float d=.24+.67*hash(i+80.)+.036*sin(t*.22+phase);
  vec2 p=vec2(cos(a),sin(a))*d+hand*(.025+.046*q)+vec2(.012*sin(t+i),.012*cos(.7*t+i));
  p.y+=travel*.04;
  float glint=pow(.5+.5*sin(t*(.6+q)+phase*8.),3.);
  energy=(.1+.32*glint+.075*min(abs(frame.w),4.))*(.35+.65*q);
  energy*=1.-smoothstep(.79,.95,length(p));
  tint=mix(vec3(.94,.86,.75),vec3(1.,.14,.034),step(.38,hash(i+32.)));
  gl_PointSize=max(1.1,view.y*(.0012+.0028*pow(q,5.)));
  gl_Position=vec4(p,0.,1.);
}`

export function artwork(gl: GL, index: number) {
  const dots = index === 1
  const shader = program(
    gl,
    [ribbonVertex, streamVertex, latticeVertex][index],
    [ribbonFragment, points, latticeFragment][index],
  )
  const model = index === 0 ? plate(gl) : index === 2 ? block(gl) : null
  const reveal = shader.uniform('reveal')
  const grid = shader.uniform('grid'),
    count = shader.uniform('count')
  return {
    draw(frame: Frame, fade: number) {
      shader.activate(frame)
      gl.uniform1f(reveal, fade)
      if (dots) {
        gl.disable(gl.DEPTH_TEST)
        gl.enable(gl.BLEND)
        gl.blendFunc(gl.ONE, gl.ONE)
        const columns = frame.size < 570 ? 292 : 436
        const rows = frame.size < 570 ? 114 : 166
        gl.uniform2f(grid, columns, rows)
        gl.drawArrays(gl.POINTS, 0, columns * rows)
      } else {
        gl.disable(gl.BLEND)
        gl.enable(gl.DEPTH_TEST)
        const n = frame.size < 570 ? 136 : 176
        gl.uniform1f(count, n)
        model!.draw(index === 0 ? n : 343)
      }
    },
    destroy() {
      model?.destroy()
      shader.destroy()
    },
  }
}

export function install(canvas: HTMLCanvasElement) {
  return stage(canvas, (gl, root) => {
    const cache = new Map<number, ReturnType<typeof artwork>>()
    const dust = program(gl, dustVertex, points)
    let active = Number(root.dataset.art),
      fade = 0
    return {
      paint(frame) {
        const next = Number(root.dataset.art)
        if (next !== active) {
          active = next
          fade = 1
        }
        let art = cache.get(active)
        if (!art) {
          art = artwork(gl, active)
          cache.set(active, art)
        }
        fade = Math.max(0, fade - frame.dt * 2.1)
        art.draw(frame, fade ** 3)
        gl.disable(gl.DEPTH_TEST)
        gl.enable(gl.BLEND)
        gl.blendFunc(gl.ONE, gl.ONE)
        dust.activate(frame)
        gl.drawArrays(gl.POINTS, 0, frame.size < 570 ? 86 : 190)
      },
      destroy() {
        cache.forEach((art) => art.destroy())
        dust.destroy()
      },
    }
  })
}
