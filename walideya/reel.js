// Cuts real pictures and clips like a film: depth, camera moves, grading, transitions. One shader, runs on the device.
const FS = `#version 300 es
precision highp float; in vec2 v; out vec4 o; uniform sampler2D A,B; uniform vec4 a0,a1,a2,b0,b1,b2; uniform float asp,p,t,hit,cam; uniform int kind;
// x0: center.xy, zoom, texture aspect; x1: move.xy, card, tilt; x2: focus.xy, roll, seed
float h(vec2 q){return fract(sin(dot(q,vec2(41.3,289.1)))*43758.55);}
float n2(vec2 q){vec2 i=floor(q),f=fract(q);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
vec2 fit(vec2 u,vec4 x,float fa){vec2 s=x.w>fa?vec2(fa/x.w,1.):vec2(1.,x.w/fa);s/=x.z;vec2 c=clamp(x.xy,s*.5,1.-s*.5);return c+(u-.5)*s;}
vec3 soft(sampler2D T,vec2 q){vec3 c=vec3(0);float L=max(0.,log2(float(textureSize(T,0).x))-5.);for(int i=0;i<9;i++){vec2 d=vec2(float(i%3)-1.,float(i/3)-1.)*.035;c+=textureLod(T,clamp(q+d,.02,.98),L).rgb;}return c/9.;}
vec3 shot(sampler2D T,vec2 u,vec4 x0,vec4 x1,vec4 x2){
  float r=x2.z;vec2 w=u-.5;w.x*=asp;w=mat2(cos(r),-sin(r),sin(r),cos(r))*w;w.x/=asp;
  if(x1.z<.5){vec2 q=fit(w+.5,x0,asp);vec2 e=(q-x2.xy)*vec2(x0.w,1.);float d=.75*exp(-dot(e,e)*9.)+.45*smoothstep(.45,1.,q.y);q-=x1.xy*d;return texture(T,clamp(q,.001,.999)).rgb;}
  vec3 g=soft(T,fit(w*.86+.5,vec4(x2.xy,1.35,x0.w),asp));g*=.42;
  vec2 c=w-vec2(0.,-.055);float ta=x1.w;float z=1.+c.x*ta*.9;c/=z;float W=.455,H=W*asp/x0.w;if(H>.34){H=.34;W=H*x0.w/asp;}
  vec2 px=vec2(c.x*asp,c.y),hs=vec2(W*asp,H);vec2 k=abs(px)-hs+.018;float sd=length(max(k,0.))-.018;float sh=length(max(abs(px-vec2(.012,.03))-hs+.03,0.));g*=mix(.35,1.,smoothstep(0.,.11,sh));
  vec2 q=c/vec2(W,H)*.5+.5;q=(q-x2.xy)/x0.z+x2.xy;q=clamp(q,.002,.998);vec3 im=texture(T,q).rgb;im=mix(im,vec3(1.,.97,.93),smoothstep(-.007,-.004,sd));float gl=smoothstep(.10,0.,abs(c.x+c.y*.35-ta*6.))*.10;im+=gl;
  return mix(g,im,smoothstep(.0015,-.0015,sd));}
vec3 AA(vec2 u){return shot(A,u,a0,a1,a2);} vec3 BB(vec2 u){return shot(B,u,b0,b1,b2);}
void main(){vec2 u=vec2(v.x,1.-v.y);vec3 c;
  if(p>=1.){c=BB(u);}
  else{float e=p<.5?4.*p*p*p:1.-pow(-2.*p+2.,3.)*.5,sp=sin(p*3.14159);
    if(kind==0||kind==1){vec2 d=kind==0?vec2(1,0):vec2(0,1);c=vec3(0);for(int i=0;i<10;i++){float s=e+(float(i)/9.-.5)*.20*sp;vec2 q=u+d*s;float y=kind==0?q.x:q.y;c+=y<1.?AA(q):BB(q-d);}c/=10.;}
    else if(kind==2){c=vec3(0);for(int i=0;i<10;i++){float s=(float(i)/9.)*.16*sp;vec2 q=u-.5;c+=p<.5?AA(q*(1.-e*.9-s)+.5):BB(q*(1.45-.45*e*1.-s*.8+(e-1.)*0.)+.5);}c/=10.;}
    else if(kind==3){vec3 a=AA(u),b=BB(u);c=mix(a,b,smoothstep(.35,.65,p))+vec3(1.,.93,.82)*pow(sp,3.)*1.1;}
    else if(kind==4){float m=n2(u*vec2(3.*asp,3.)+7.)*.6+u.y*.4;float k=smoothstep(m-.12,m+.02,e*1.2-.08);c=mix(AA(u),BB(u),k)+vec3(1.,.55,.25)*k*(1.-k)*2.2;}
    else{float s=floor(u.y*14.+t*9.);float j=(h(vec2(s,floor(t*24.)))-.5)*.22*sp;vec2 q=vec2(u.x+j,u.y);vec3 x=p<.5?AA(q):BB(q),y=p<.5?AA(q+vec2(.012*sp,0.)):BB(q+vec2(.012*sp,0.));c=vec3(y.r,x.g,x.b);}}
  if(cam>.5){if(p>=1.){vec2 e=vec2(1.)/vec2(textureSize(B,0))*.8;vec3 n=BB(u+vec2(0.,e.y)),s2=BB(u-vec2(0.,e.y)),w2=BB(u-vec2(e.x,0.)),ea=BB(u+vec2(e.x,0.)),mn=min(c,min(min(n,s2),min(w2,ea))),mx=max(c,max(max(n,s2),max(w2,ea)));vec3 am=sqrt(clamp(min(mn,1.-mx)/max(mx,1e-3),0.,1.));vec3 k=-am*.16;c=clamp((c+(n+s2+w2+ea)*k)/(1.+4.*k),mn-.02,mx+.02);}vec2 g=u-.5;c*=1.-smoothstep(.35,1.1,dot(g,g)*1.6)*.28;c+=(h(u*911.+fract(t)*vec2(17.,31.))-.5)*.012;o=vec4(clamp(c,0.,1.),1.);return;}
  // impact on numbers and cuts
  c*=1.+hit*.35;
  float l=dot(c,vec3(.3,.59,.11));c=mix(vec3(l),c,1.10);c=mix(c,c*c*(3.-2.*c),.42);c+=mix(vec3(-.004,.006,.020),vec3(.026,.008,-.016),smoothstep(.12,.85,l));
  float a=u.x*.9+u.y*.35-fract(t*.045)*2.6+.6;c+=vec3(1.,.62,.32)*exp(-a*a*16.)*.085*(1.-.5*l);
  for(int i=0;i<14;i++){float f=float(i);vec2 q=vec2(fract(h(vec2(f,3.))+t*(.010+.012*h(vec2(f,5.)))+.02*sin(t*.6+f)),fract(h(vec2(f,9.))-t*(.012+.02*h(vec2(f,1.)))));float r=.0018+.0045*h(vec2(f,2.));float d=length((u-q)*vec2(asp,1.));c+=vec3(1.,.9,.75)*smoothstep(r*2.2,0.,d)*.30*(.4+.6*sin(t*1.4+f*2.));}
  vec2 g=u-.5;c*=1.-smoothstep(.22,.95,dot(g,g)*1.75)*.62;c*=1.-.40*smoothstep(.40,.0,abs(u.y-.70))*smoothstep(.0,.6,1.-abs(g.x)*.6)*.55;
  c+=(h(u*911.+fract(t)*vec2(17.,31.))-.5)*.030;o=vec4(clamp(c,0.,1.),1.);}`;
const MOVES = ['rein', 'raus', 'rechts', 'links', 'hoch', 'karte', 'schwebe'], ez = x => x * x * (3 - 2 * x);
export class Reel {
  constructor() { const c = this.canvas = document.createElement('canvas'), g = this.g = c.getContext('webgl2', { antialias: false, preserveDrawingBuffer: true, alpha: false }); if (!g) throw Error('webgl2'); this.tex = new Map(); this.setup(); c.addEventListener('webglcontextlost', e => { e.preventDefault(); this.lost = true; }); c.addEventListener('webglcontextrestored', () => { this.tex.clear(); this.setup(); this.lost = false; }); }
  setup() { const g = this.g, P = this.P = g.createProgram(); for (const [t, s] of [[g.VERTEX_SHADER, '#version 300 es\nin vec2 q;out vec2 v;void main(){v=q*.5+.5;gl_Position=vec4(q,0,1);}'], [g.FRAGMENT_SHADER, FS]]) { const h = g.createShader(t); g.shaderSource(h, s); g.compileShader(h); if (!g.getShaderParameter(h, g.COMPILE_STATUS) && !g.isContextLost()) throw Error(g.getShaderInfoLog(h)); g.attachShader(P, h); } g.linkProgram(P); g.useProgram(P); g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW); const l = g.getAttribLocation(P, 'q'); g.enableVertexAttribArray(l); g.vertexAttribPointer(l, 2, g.FLOAT, false, 0, 0); this.u = {}; for (const n of ['A', 'B', 'a0', 'a1', 'a2', 'b0', 'b1', 'b2', 'asp', 'p', 't', 'hit', 'cam', 'kind']) this.u[n] = g.getUniformLocation(P, n); }
  size(w, h) { if (this.canvas.width !== w || this.canvas.height !== h) { this.canvas.width = w; this.canvas.height = h; } }
  // src: picture or clip; kept as textures, oldest dropped first
  bind(unit, m) { const g = this.g; g.activeTexture(g.TEXTURE0 + unit); let e = this.tex.get(m.id); const s = m.src; if (!e) { e = { t: g.createTexture(), at: -1 }; this.tex.set(m.id, e); if (this.tex.size > 7) { const [k, o] = this.tex.entries().next().value; g.deleteTexture(o.t); this.tex.delete(k); } } else { this.tex.delete(m.id); this.tex.set(m.id, e); } g.bindTexture(g.TEXTURE_2D, e.t); const now = m.typ === 'video' ? s.currentTime : 0; if (e.at !== now && (m.typ !== 'video' || s.readyState >= 2)) { g.pixelStorei(g.UNPACK_FLIP_Y_WEBGL, false); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, s); g.generateMipmap(g.TEXTURE_2D); for (const [k, x] of [[g.TEXTURE_MIN_FILTER, g.LINEAR_MIPMAP_LINEAR], [g.TEXTURE_MAG_FILTER, g.LINEAR], [g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE], [g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE]]) g.texParameteri(g.TEXTURE_2D, k, x); e.at = now; } }
  view(m, u, move, seed) { const a = m.w / m.h, e = .25 * ez(u) + .75 * u, s = seed % 2 ? 1 : -1; let cx = m.fx, cy = m.fy, z = 1.08, dx = 0, dy = 0, card = 0, tilt = 0, roll = 0; const f = this.canvas.width / this.canvas.height, room = Math.max(0, 1 - f / a) * .5;
    if (move === 'rein') { z = 1.04 + .24 * e; dx = .012 * s * (e - .5) * 2; dy = -.02 * e; } else if (move === 'raus') { z = 1.34 - .26 * e; dy = .02 * e; } else if (move === 'rechts' || move === 'links') { const k = move === 'rechts' ? 1 : -1; z = 1.12 + .05 * e; cx += k * (e - .5) * Math.min(.30, room * .9 + .06); dx = k * (e - .5) * .045; } else if (move === 'hoch') { z = 1.22; cy += .14 * (.5 - e); dy = (e - .5) * .05; } else if (move === 'karte') { card = 1; z = 1.02 + .13 * e; tilt = s * (.30 - .42 * e); } else if (move === 'film') z = 1; else { z = 1.12 + .10 * e; roll = s * (.028 - .05 * e); dx = .03 * s * (e - .5); }
    return [[cx, cy, z, a], [dx, dy, card, tilt], [m.fx, m.fy, roll, seed]]; }
  // a, b: { m, u, move, seed }; p: 0..1 transition from a to b
  draw(a, b, p, kind, t, hit = 0) { const g = this.g, U = this.u, c = this.canvas; if (this.lost) return c; g.viewport(0, 0, c.width, c.height); g.useProgram(this.P); if (!a) p = 1; this.bind(1, b.m); if (p < 1) this.bind(0, a.m); g.uniform1i(U.A, p < 1 ? 0 : 1); g.uniform1i(U.B, 1); const vb = this.view(b.m, b.u, b.move, b.seed), va = p < 1 ? this.view(a.m, a.u, a.move, a.seed) : vb; va.forEach((x, i) => g.uniform4f(U['a' + i], ...x)); vb.forEach((x, i) => g.uniform4f(U['b' + i], ...x)); g.uniform1f(U.asp, c.width / c.height); g.uniform1f(U.p, p); g.uniform1f(U.t, t); g.uniform1f(U.hit, hit); g.uniform1f(U.cam, this.film ? 1 : 0); g.uniform1i(U.kind, kind); g.drawArrays(g.TRIANGLES, 0, 3); return c; }
}
export function moveFor(m, i, frame) { const a = m.w / m.h; if (a > 2.2 * frame && i % 3 === 1) return 'karte'; if (m.w / frame < m.h * .55) return 'hoch'; return ['rein', a > frame * 1.4 ? 'rechts' : 'schwebe', 'raus', 'schwebe', a > frame * 1.4 ? 'links' : 'hoch', 'rein'][i % 6]; }
export { MOVES };
