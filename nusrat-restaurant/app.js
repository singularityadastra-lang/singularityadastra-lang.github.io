(() => {
'use strict';
/* ui.js: chapters, menu search, the order tray and opening hours. Plain script, shared by all samples. */
/* ---------------------------------------------------------------- the page around it */
let uiOnce;
function pageUI() {
  if (uiOnce) return uiOnce;
  const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { threshold: 0.12 });
  document.querySelectorAll('.reveal').forEach((el) => io.observe(el));
  const cov = new IntersectionObserver((es) => es.forEach((e) => html.classList.toggle('covered', e.isIntersecting)), { rootMargin: '0px 0px -94% 0px' }); document.querySelectorAll('[data-cover]').forEach((el) => cov.observe(el));
  const navs = [...document.querySelectorAll('[data-nav]')]; let was = -1; const subs = [];
  return (uiOnce = { onChapter: (f) => subs.push(f), chapter(s) { if (s.ch !== was) { was = s.ch; html.dataset.at = s.ch; navs.forEach((a) => a.classList.toggle('on', a.dataset.nav.split(' ').includes(String(s.ch)))); } subs.forEach((f) => f(s)); } });
}
/* no 3D on this device: our own rendered stills, one per chapter */
function stillsFallback(ui) {
  const holder = document.querySelector('.stills'), chs = [...document.querySelectorAll('[data-ch]')], pics = [holder.querySelector('picture')];
  const load = (i) => { if (!chs[i] || pics[i] || !holder.dataset.src) return; const p = document.createElement('picture'); p.innerHTML = `<source media="${stackedMQ.media}" srcset="${pick(`${holder.dataset.src}${i}-m.webp`)}"><img src="${pick(`${holder.dataset.src}${i}-d.webp`)}" alt="">`; holder.append(p); pics[i] = p; };
  const upd = () => { const y = scrollY + innerHeight * 0.5; let ch = 0; const p = chs.map((el, i) => { const r = el.getBoundingClientRect(), top = r.top + scrollY; if (y >= top) ch = i; return sat((scrollY - top) / Math.max(1, r.height - innerHeight)); }); load(ch); load(ch + 1); pics.forEach((q, k) => q && q.classList.toggle('on', k === ch)); ui.chapter({ y: scrollY, p, ch, tr: [], end: 0 }); };
  addEventListener('scroll', upd, { passive: true }); addEventListener('resize', upd); upd();
}

/* ---------------------------------------------------------------- menu, sizes and the WhatsApp order
   The menu itself is plain HTML (so Google can read it). Each price is a button: <button data-add data-n data-s data-p> */
const inr = (n) => `₹${n.toLocaleString('en-IN')}`;
function orders({ phone, hello, note = '', keepName = true }) {
  const tray = document.getElementById('tray'); if (!tray) return null;
  const $ = (s) => tray.querySelector(s), basket = new Map(); let mode = tray.querySelector('[data-mode][aria-pressed=true]')?.dataset.mode || 'Takeaway', open = false;
  const list = $('.tray-list'), go = $('.tray-go'), count = $('.tray-count'), sum = $('.tray-sum'), live = $('.tray-live');
  const text = () => { let tot = 0, open2 = false; const rows = [...basket.values()].map((i) => { if (i.p) tot += i.p * i.q; else open2 = true; return `${i.q} x ${i.n}${i.s ? ` (${i.s})` : ''}${i.p ? ` - ${inr(i.p * i.q)}` : ' - price as per size'}`; }); return `${hello}\n${mode}:\n${rows.join('\n')}\nTotal ${inr(tot)}${open2 ? ' + items priced by size' : ''}${note ? ` ${note}` : ''}`; };
  function draw() {
    let q = 0, tot = 0; basket.forEach((i) => { q += i.q; tot += (i.p || 0) * i.q; });
    tray.classList.toggle('has', q > 0); html.classList.toggle('has-tray', q > 0); if (!q) { open = false; } tray.classList.toggle('open', open);
    count.textContent = q; sum.textContent = inr(tot); $('.tray-toggle').setAttribute('aria-expanded', String(open));
    list.replaceChildren(...[...basket.entries()].map(([k, i]) => { const li = document.createElement('li'); li.innerHTML = `<span><b></b><small></small></span><span class="qty"><button type="button" aria-label="One less">−</button><output></output><button type="button" aria-label="One more">+</button></span>`; li.querySelector('b').textContent = i.n; li.querySelector('small').textContent = [i.s, i.p ? inr(i.p) : 'as per size'].filter(Boolean).join(' · '); li.querySelector('output').textContent = i.q; const [a, b] = li.querySelectorAll('button'); a.onclick = () => change(k, -1); b.onclick = () => change(k, 1); return li; }));
    go.href = `https://wa.me/${phone}?text=${encodeURIComponent(text())}`;
  }
  const change = (k, d) => { const i = basket.get(k); i.q += d; if (i.q < 1) basket.delete(k); draw(); };
  const put = (n, s, p) => { const k = `${n}|${s}`, i = basket.get(k); if (i) i.q++; else basket.set(k, { n, s, p, q: 1 }); draw(); live.textContent = `${n} added`; };
  document.addEventListener('click', (e) => { const b = e.target.closest('[data-add]'); if (!b) return; put(b.dataset.n, b.dataset.s || '', Number(b.dataset.p) || 0); b.classList.remove('hit'); void b.offsetWidth; b.classList.add('hit'); });
  $('.tray-toggle').onclick = () => { open = !open; draw(); };
  tray.querySelectorAll('[data-mode]').forEach((b) => { b.onclick = () => { mode = b.dataset.mode; tray.querySelectorAll('[data-mode]').forEach((x) => x.setAttribute('aria-pressed', String(x === b))); draw(); }; });
  draw(); return { put };
}
/* search box and section chips over the HTML menu */
function menuFinder() {
  const root = document.getElementById('menu-list'); if (!root) return;
  const secs = [...root.querySelectorAll('.m-sec')], input = document.getElementById('menu-q'), chips = [...document.querySelectorAll('.m-chip')], none = document.getElementById('menu-none');
  let cat = chips[0]?.dataset.c || '*'; const fold = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, ' ').replace(/manthi|mandhi/g, 'mandi').replace(/porotta|parotta/g, 'parotta').trim();
  secs.forEach((s) => s.querySelectorAll('li').forEach((li) => { li._t = fold(li.dataset.t || li.textContent); }));
  const draw = () => { const q = fold(input?.value || ''), words = q.split(' ').filter(Boolean); let n = 0; secs.forEach((s) => { let k = 0; const own = q || cat === '*' || s.dataset.g === cat || s.id === `m-${cat}`; s.querySelectorAll('li').forEach((li) => { const hit = own && words.every((w) => li._t.includes(w)); li.hidden = !hit; if (hit) k++; }); s.hidden = !k; n += k; }); if (none) none.hidden = n > 0; chips.forEach((c) => c.setAttribute('aria-pressed', String(!q && c.dataset.c === cat))); };
  input?.addEventListener('input', draw); chips.forEach((c) => { c.onclick = () => { cat = c.dataset.c; if (input) input.value = ''; draw(); }; }); draw();
  return { show(c) { cat = c; if (input) input.value = ''; draw(); } };
}
/* open now? hours in minutes after midnight, India time */
function openNow(from, to) { const d = new Date(Date.now() + 330 * 60000), m = d.getUTCHours() * 60 + d.getUTCMinutes(); return to <= 1440 ? m >= from && m < to : m >= from || m < to - 1440; }

/* film.js: real pictures in real depth, moved by scrolling. WebGL2, no libraries. Phoenix Digital.
   A layer is a picture on a plane. x, y, h are measured in screen heights from the middle of the screen, as seen by the
   camera at rest (cam.z = 1). z moves it towards the lens (0 = the plane in focus, below 1). Moving the camera gives true
   parallax, and everything away from cam.focus gets lens blur. */
const html = document.documentElement;
html.classList.remove('no-js');
const qs = new URLSearchParams(location.search), CAPTURE = qs.has('capture'), QA = qs.has('qa'), SNAP = CAPTURE || QA;
const stackedMQ = matchMedia('(max-width: 767px) and (max-aspect-ratio: 13/10), (max-aspect-ratio: 4/5)'), motionMQ = matchMedia('(prefers-reduced-motion: reduce)');
const coarse = matchMedia('(pointer: coarse)').matches, weak = (navigator.hardwareConcurrency || 8) <= 4 || (navigator.deviceMemory || 8) <= 4;
if (CAPTURE) html.classList.add('capture');
const flags = { reduce: motionMQ.matches && !CAPTURE }, isStacked = () => stackedMQ.matches;
const sat = (x) => Math.min(1, Math.max(0, x)), sm = (x) => { x = sat(x); return x * x * (3 - 2 * x); }, eio = (x) => { x = sat(x); return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
const eo = (x) => 1 - Math.pow(1 - sat(x), 3), mix = (a, b, t) => a + (b - a) * t, span = (x, a, b) => sat((x - a) / (b - a)), bump = (x, a, b, c, d) => sm(span(x, a, b)) * (1 - sm(span(x, c, d)));
const rgb = (h) => [(h >> 16 & 255) / 255, (h >> 8 & 255) / 255, (h & 255) / 255], mix3 = (a, b, k) => a.map((v, i) => mix(v, b[i], k));
const rnd = (seed) => { let s = seed | 0; return () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
const pick = (u) => (window.__IMG && window.__IMG[u]) || u;
/* a weak network may drop a picture: ask three times before giving up */
const fetchTry = async (u, n = 0) => { try { return await fetch(u); } catch (e) { if (n > 2) throw e; await new Promise((r) => setTimeout(r, 500 * 2 ** n)); return fetchTry(u, n + 1); } };
const blobOf = async (u) => { u = pick(u); if (u.startsWith('data:')) { const [h, b] = u.split(','), s = atob(b), a = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) a[i] = s.charCodeAt(i); return new Blob([a], { type: h.slice(5, h.indexOf(';')) }); } const r = await fetchTry(u); if (!r.ok) throw new Error(`${u}: ${r.status}`); return r.blob(); };

/* ---------------------------------------------------------------- shaders */
const VS = `#version 300 es
precision highp float; uniform vec4 uA,uB,uC; uniform vec2 uPad; out vec2 vUv;
void main(){ vec2 q=vec2(gl_VertexID&1,gl_VertexID>>1), p=q*(1.+2.*uPad)-uPad; vUv=p;
 vec3 v=vec3((p.x-.5)*uB.x,.5-p.y,0.)*uA.w; float c=cos(uB.w),s=sin(uB.w); v.xy=vec2(v.x*c-v.y*s,v.x*s+v.y*c);
 c=cos(uB.y); s=sin(uB.y); v=vec3(v.x,v.y*c,v.y*s); c=cos(uB.z); s=sin(uB.z); v=vec3(v.x*c,v.y,v.z+v.x*s);
 v.xy+=uA.xy; gl_Position=vec4((v.xy-uC.xy)*2./vec2(uC.w,1.),0.,uC.z-uA.z-v.z*.5); }`;
const FS_LAYER = (taps) => `#version 300 es
precision highp float; precision highp int; uniform sampler2D uT,uD; uniform vec4 uCrop,uFade,uTint; uniform vec3 uPar; uniform vec2 uBlur,uPiv; uniform float uLod,uAlpha,uExp,uHasD,uGam,uSide; uniform vec4 uWp; uniform vec2 uRes; in vec2 vUv; out vec4 o;
vec4 tap(vec2 p,float l){ vec2 g=step(vec2(0.),p)*step(p,vec2(1.)); return textureLod(uT,mix(uCrop.xy,uCrop.zw,p),l)*g.x*g.y; }
float dep(vec2 p){ return textureLod(uD,clamp(p,.002,.998),0.).r; }
void main(){ vec2 p=vUv;
 if(uHasD>.5){ vec2 dir=uPar.xy+(p-uPiv)*uPar.z; float h=1.,ph=1.,pd=0.; vec2 q=p; const float N=16.;
  for(float i=0.;i<=N;i++){ h=1.-i/N; q=p-dir*(h-.35); float d=dep(q); if(d>=h){ float a=d-h,b=ph-pd; float k=i<.5?0.:b/max(1e-4,a+b); h=mix(ph,h,k); q=p-dir*(h-.35); break; } ph=h; pd=d; } p=q; }
 vec4 c; if(uBlur.y<.0007){ vec2 g=step(vec2(0.),p)*step(p,vec2(1.)); c=texture(uT,mix(uCrop.xy,uCrop.zw,p))*g.x*g.y; }
 else { c=vec4(0.); float w=0., j=6.2832*fract(sin(dot(mod(gl_FragCoord.xy,vec2(977.,983.)),vec2(12.9898,78.233)))*43758.5453); for(int i=0;i<${taps};i++){ float f=float(i)+.5, r=sqrt(f/${taps}.), a=f*2.399963+j; vec4 s=tap(p+vec2(cos(a),sin(a))*r*uBlur,uLod); float k=1.+3.*pow(max(s.r,max(s.g,s.b)),6.); c+=s*k; w+=k; } c/=w; }
 float f=1.; if(uFade.x>0.)f*=smoothstep(0.,uFade.x,vUv.x); if(uFade.y>0.)f*=smoothstep(0.,uFade.y,vUv.y); if(uFade.z>0.)f*=smoothstep(0.,uFade.z,1.-vUv.x); if(uFade.w>0.)f*=smoothstep(0.,uFade.w,1.-vUv.y);
 if(uSide!=0.){ float m=smoothstep(uWp.z,uWp.z-uWp.w,length((gl_FragCoord.xy-uRes*.5)/uRes.y-uWp.xy)); f*=uSide>0.?m:1.-m; }
 c.rgb*=uExp; if(uGam!=1.&&c.a>0.)c.rgb=pow(max(c.rgb/c.a,0.),vec3(uGam))*c.a; c.rgb=mix(c.rgb,uTint.rgb*c.a,uTint.a); c.rgb+=(fract(sin(dot(mod(gl_FragCoord.xy,vec2(977.,983.)),vec2(12.9898,78.233)))*43758.5453)-.5)*.0068*c.a; o=c*f*uAlpha; }`;
const VS_FULL = `#version 300 es
precision highp float; uniform float uAs; out vec2 vQ; void main(){ vec2 q=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.; vQ=q*vec2(uAs,1.)*.5; gl_Position=vec4(q,0.,1.); }`;
const FS_FIELD = `#version 300 es
precision highp float; uniform vec3 uE,uG,uE2,uG2,uB1,uB2; uniform vec4 uGl,uW,uFl,uBd; in vec2 vQ; out vec4 o;
float h(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }
vec3 fld(vec3 e,vec3 g,vec2 q){ vec2 d=(q-uGl.xy)*vec2(1.,1.04); float r=length(d)/uGl.z; vec3 c=mix(e,g,exp(-r*r*1.5)*uGl.w);
 if(uFl.y>0.){ float k=smoothstep(uFl.x+.022,uFl.x-.03,q.y); vec2 m=vec2(d.x*1.2,(uFl.x-q.y)*2.6); vec3 f=mix(e*.55,g*.7,exp(-dot(m,m)/(uGl.z*uGl.z)*2.2)*uGl.w*.7); c=mix(c,f,k*uFl.y); } return c; }
void main(){ vec3 c=fld(uE,uG,vQ); if(uW.z>0.){ float r=length(vQ-uW.xy); c=mix(c,fld(uE2,uG2,vQ),smoothstep(uW.z,uW.z-uW.w,r)); }
 if(uBd.w>0.){ float up=smoothstep(uBd.x-uBd.z,uBd.x,vQ.y), dn=smoothstep(uBd.y+uBd.z,uBd.y,vQ.y); c=mix(c,mix(uB1,uE,clamp((vQ.y-uBd.x)*2.2,0.,1.)),up*uBd.w); c=mix(c,mix(uB2,uE,clamp((uBd.y-vQ.y)*3.4,0.,1.)),dn*uBd.w); } o=vec4(c+(h(gl_FragCoord.xy)-.5)/170.,1.); }`;
const FS_SHADE = `#version 300 es
precision highp float; uniform vec4 uCol,uR; in vec2 vQ; out vec4 o; void main(){ float v=uR.z>.5?vQ.x:vQ.y; float a=uCol.a*smoothstep(uR.x,uR.y,v); o=vec4(uCol.rgb*a,a); }`;
/* a light seen by the lens: brightest in the middle, no edge; strong light turns white, weak light keeps its own colour, as fire does */
const FS_GLOW = `#version 300 es
precision highp float; uniform vec4 uCol,uG; in vec2 vQ; out vec4 o; void main(){ float d=length(vQ-uG.xy)/uG.z, v=.6*exp(-d*d*9.)+.4*exp(-d*d*2.); vec3 c=1.-exp(-uCol.rgb*v*uG.w); o=vec4(clamp(c+(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5)*.007*min(1.,v*30.),0.,1.)*uCol.a,0.); }`;
/* small bright things: 0 sparks from a fire, 1 fizz bubbles, 2 soft lights out of focus */
const VS_BITS = `#version 300 es
precision highp float; uniform vec4 uC,uBox,uP; uniform float uT,uMode,uPx,uAp,uFocus; out vec2 vP; out vec4 vK;
float h(float n){ return fract(sin(n*127.1)*43758.5453); }
void main(){ float i=float(gl_InstanceID); vec2 q=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.; vec4 r=vec4(h(i+1.),h(i+37.7),h(i+91.3),h(i+153.9)); float z=mix(uP.z,uP.w,r.z), life=1., sz, st=1., rot=0.; vec2 p;
 if(uMode<.5){ float s=mix(.16,.42,r.w), k=fract(r.y+uT*s); p=vec2(uBox.x+(r.x-.5)*uBox.z,uBox.y+k*uBox.w); float a=uT*mix(.8,1.9,r.x)+i; vec2 w=vec2(sin(a)+.5*sin(a*2.3+r.w*9.),.3*cos(a*1.7))*mix(.01,.055,k); p+=w; life=smoothstep(0.,.06,k)*pow(1.-k,1.5)*(.65+.35*sin(uT*17.*r.w+i)); sz=mix(.0011,.0034,r.w*r.w); st=mix(1.6,4.2,r.x); rot=-atan(cos(a)*.6,1.6); }
 else if(uMode<1.5){ float s=mix(.18,.6,r.w), k=fract(r.y+uT*s*uP.y); p=vec2(uBox.x+(r.x-.5)*uBox.z+sin(uT*2.+i)*.004,uBox.y+k*uBox.w); life=smoothstep(0.,.05,k)*smoothstep(1.,.86,k); sz=mix(.0016,.012,pow(r.w,3.)); }
 else { p=vec2(uBox.x+(r.x-.5)*uBox.z,uBox.y+r.y*uBox.w)+vec2(sin(uT*.11+i),cos(uT*.09+i*1.7))*.012; life=.55+.45*sin(uT*.6*r.w+i*2.); sz=mix(.012,.05,r.w); }
 float d=uC.z-z; float co=uMode>1.5?0.:uAp*abs(z-uFocus)/max(.06,d)*.5; float s=sz/d+co; vK=vec4(life*pow(sz/d/s,uMode<.5?1.1:1.4),r.w,co/s,r.x); vec2 e=q*vec2(1.,st)*s; float c=cos(rot),n=sin(rot); e=vec2(e.x*c-e.y*n,e.x*n+e.y*c); vP=q;
 vec2 sc=(p-uC.xy)/d+e; gl_Position=d>.05?vec4(sc*2./vec2(uC.w,1.),0.,1.):vec4(2.,2.,0.,1.); }`;
const FS_BITS = `#version 300 es
precision highp float; uniform vec4 uCol; uniform float uMode; in vec2 vP; in vec4 vK; out vec4 o;
void main(){ float r=length(vP); if(r>1.)discard; float a; vec3 c=uCol.rgb;
 if(uMode<.5){ float s=mix(exp(-r*r*5.),1.-smoothstep(.82,1.,r),vK.z); a=s; c=mix(vec3(1.,.36,.06),vec3(1.,.82,.45),vK.y*s); }
 else if(uMode<1.5){ float ring=smoothstep(.55,.95,r)*(1.-smoothstep(.95,1.,r)), hi=exp(-dot(vP-vec2(-.34,.36),vP-vec2(-.34,.36))*22.), lo=exp(-dot(vP-vec2(.3,-.45),vP-vec2(.3,-.45))*9.)*.5; a=mix(ring*.75+hi+lo+.07,(1.-smoothstep(.86,1.,r))*.5,vK.z); }
 else { a=(1.-smoothstep(.9,1.,r))*(.55+.45*smoothstep(.55,1.,r)); }
 o=vec4(c*a*vK.x*uCol.a,0.); }`;
/* steam and smoke: slow, thin, only where something is hot */
const FS_STEAM = `#version 300 es
precision highp float; uniform float uT,uA2,uSc; uniform vec3 uCol3; in vec2 vUv; out vec4 o;
float h(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
float f(vec2 p){ float s=0.,a=.5; for(int i=0;i<5;i++){ s+=a*n(p); p=p*2.03+17.1; a*=.5; } return s; }
void main(){ vec2 p=vec2(vUv.x-.5,1.-vUv.y); float y=p.y; vec2 q=vec2(p.x*uSc*2.4,y*uSc*1.5-uT*.22); vec2 w=vec2(f(q+vec2(0.,uT*.05)),f(q+vec2(5.2,-uT*.07))); float d=f(vec2(q.x*1.7,q.y*.8)+w*1.9); d=smoothstep(.42,.86,d); float x=p.x+(w.x-.5)*.42*y; float m=exp(-x*x/(.012+.09*y))*smoothstep(0.,.12,y)*smoothstep(1.,.32,y); o=vec4(uCol3*d*m*uA2,0.); }`;

/* ---------------------------------------------------------------- the camera and what it sees */
function makeFilm(canvas) {
  const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: 'high-performance', preserveDrawingBuffer: SNAP });
  if (!gl) throw new Error('no WebGL2 here');
  const prog = (vs, fs) => { const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) { const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); gl.attachShader(p, h); p[t] = h; } gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p) + (gl.getShaderInfoLog(p[gl.FRAGMENT_SHADER]) || '') + (gl.getShaderInfoLog(p[gl.VERTEX_SHADER]) || '')); const u = {}; for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const n = gl.getActiveUniform(p, i).name; u[n] = gl.getUniformLocation(p, n); } return { p, u }; };
  const pLayer = prog(VS, FS_LAYER(coarse ? 22 : 34)), pField = prog(VS_FULL, FS_FIELD), pBits = prog(VS_BITS, FS_BITS), pSteam = prog(VS, FS_STEAM), pShade = prog(VS_FULL, FS_SHADE), pGlow = prog(VS_FULL, FS_GLOW);
  gl.bindVertexArray(gl.createVertexArray()); gl.enable(gl.BLEND); gl.disable(gl.DEPTH_TEST);
  const aniso = gl.getExtension('EXT_texture_filter_anisotropic');
  const F = { gl, dirty: true, view: { w: 1, h: 1, px: 1 }, cam: { x: 0, y: 0, z: 1, focus: 0, ap: 0.02 } };
  const blank = (rep) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([0, 0, 0, 0])); for (const q of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, q, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); return t; };
  const none = blank();
  const bitmap = async (b) => { try { return await createImageBitmap(b, { premultiplyAlpha: 'premultiply', colorSpaceConversion: 'none' }); } catch (e) { const i = new Image(); i.src = URL.createObjectURL(b); await i.decode(); return i; } };
  const put = (t, im, mip) => { gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, !(window.ImageBitmap && im instanceof ImageBitmap)); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im); if (mip) { gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); if (aniso) gl.texParameterf(gl.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, 4); } };
  /* one picture; those that come later go to the graphics card one per frame, so scrolling never catches on them */
  const wait = []; let line = Promise.resolve(); const turn = () => (line = line.then(() => new Promise((r) => requestAnimationFrame(r))));
  F.wake = () => { wait.splice(0).forEach((f) => f()); };
  F.pic = (url, later) => { const T = { t: blank(), w: 1, h: 1, ok: false }; T.load = () => { T.done = blobOf(url).then(bitmap).then(async (im) => { if (later) await turn(); T.w = im.width || im.naturalWidth; T.h = im.height || im.naturalHeight; put(T.t, im, true); im.close?.(); T.ok = true; F.dirty = true; return T; }); T.done.catch((e) => console.error(String(e))); }; if (later) wait.push(T.load); else T.load(); return T; };
  /* a clip as pictures: name-00.webp, name-01.webp ... Frames load from coarse to fine, decode ahead of the scroll, and
     between two frames both are shown, each moved by the measured camera move (info.m), so slow scrolling glides. */
  F.clip = (name, n, info) => {
    const S = { ok: false, w: 1, h: 1, n }, blob = [], bm = new Map(), busy = new Set(), tx = [], file = (i) => `${name}-${String(i).padStart(2, '0')}.webp`; let last = 0, used = 0;
    const order = [0]; for (let q = 1 << Math.ceil(Math.log2(n)); q >= 1; q >>= 1) for (let i = 0; i < n; i += q) if (!order.includes(i)) order.push(i); if (order.indexOf(n - 1) > 1) { order.splice(order.indexOf(n - 1), 1); order.splice(1, 0, n - 1); }
    const cap = info.cap || (coarse ? 16 : 36), near = (x) => { let b = -1, d = 1e9; for (const q of bm.keys()) if (Math.abs(q - x) < d) { d = Math.abs(q - x); b = q; } return b; };
    const dec = (i) => { if (i < 0 || i >= n || !blob[i] || bm.has(i) || busy.has(i)) return; busy.add(i); bitmap(blob[i]).then((im) => { busy.delete(i); bm.set(i, im); if (bm.size > cap) { let far = i, fd = -1; for (const k of bm.keys()) { const d = Math.abs(k - last); if (d > fd) { fd = d; far = k; } } bm.get(far).close?.(); bm.delete(far); } F.dirty = true; }); };
    const tex = (i) => { let q = tx.find((c) => c.i === i); if (!q) { const im = bm.get(i); if (!im) return null; if (tx.length < 5) tx.push(q = { T: { t: blank(), ok: true } }); else q = tx.reduce((a, b) => (a.used < b.used ? a : b)); put(q.T.t, im, false); q.T.w = im.width; q.T.h = im.height; q.i = i; } q.used = ++used; return q.T; };
    S.draw = (k, fn) => { const x = sat(k) * (n - 1), i = Math.min(n - 2, Math.floor(x)), f = x - i, dir = x >= last ? 1 : -1; last = x; dec(i); dec(i + 1); for (let q = 1; q < 8; q++) dec(i + q * dir); const a = tex(i), b = f > 0.004 ? tex(i + 1) : null, [z, ox, oy] = info.m[i];
      if (a) { fn(a, { xf: [z ** f, ox * f, oy * f] }); if (b) { const y = z ** (f - 1); fn(b, { xf: [y, ox * (f - y), oy * (f - y)], a: f }); } } else { const T = tex(near(x)); if (T) fn(T, {}); } };
    S.edge = (k, side) => { const x = sat(k) * (n - 1), i = Math.min(n - 2, Math.floor(x)); return info.e[i][side].map((v, c) => mix(v, info.e[i + 1][side][c], x - i) / 255); };
    S.done = blobOf(file(0)).then((b) => { blob[0] = b; return bitmap(b); }).then((im) => { S.w = im.width; S.h = im.height; bm.set(0, im); S.ok = true; F.dirty = true; });
    wait.push(async () => { let i = 1; const run = async () => { while (i < order.length) { const q = order[i++]; try { blob[q] = await blobOf(file(q)); if (Math.abs(q - last) < 9) dec(q); } catch (e) { console.error(String(e)); } } }; await Promise.all([run(), run(), run(), run()]); });
    return S;
  };
  const use = (P) => { gl.useProgram(P.p); return P.u; };
  const blend = (b) => { if (b === 'add') gl.blendFunc(gl.ONE, gl.ONE); else if (b === 'screen') gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_COLOR); else gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); };
  const camU = (u) => gl.uniform4f(u.uC, F.cam.x, F.cam.y, F.cam.z, F.view.w / F.view.h);
  F.begin = () => { gl.viewport(0, 0, canvas.width, canvas.height); };
  /* the studio: e edge colour, g glow colour, at [x, y, radius, strength], floor [line, strength], to {e, g, wipe:[x, y, radius, softness]} */
  F.field = ({ e, g, at = [0, 0, 0.8, 1], floor, to, band }) => { const u = use(pField); gl.disable(gl.BLEND); gl.uniform1f(u.uAs, F.view.w / F.view.h); gl.uniform3fv(u.uE, e); gl.uniform3fv(u.uG, g); gl.uniform3fv(u.uE2, to ? to.e : e); gl.uniform3fv(u.uG2, to ? to.g : g); gl.uniform4f(u.uGl, ...at); gl.uniform4f(u.uFl, floor ? floor[0] : 0, floor ? floor[1] : 0, 0, 0); gl.uniform4f(u.uW, ...(to ? to.wipe : [0, 0, 0, 1])); gl.uniform4f(u.uBd, ...(band ? [band.top, band.bottom, band.soft, 1] : [0, 0, 1, 0])); gl.uniform3fv(u.uB1, band ? band.c1 : e); gl.uniform3fv(u.uB2, band ? band.c2 : e); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); gl.enable(gl.BLEND); };
  /* darken (or tint) one side for text: c colour, a strength, from/to in screen heights, x: left-right instead of up-down */
  /* a graphics card finishes a program only at its first use, and that can hold a frame for a quarter of a second: use each one once, on one pixel, while the first picture is at rest */
  const cold = [pGlow, pBits, pShade, pLayer, pField];
  F.warm = () => { const P = cold.pop(); if (!P) return false; use(P); blend(); gl.enable(gl.SCISSOR_TEST); gl.scissor(0, 0, 1, 1); if (P === pBits) gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, 1); else gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); gl.disable(gl.SCISSOR_TEST); return true; };
  F.shade = ({ c, a, from, to, x }) => { if (a <= 0.003) return; const u = use(pShade); blend(); gl.uniform1f(u.uAs, F.view.w / F.view.h); gl.uniform4f(u.uCol, ...c, a); gl.uniform4f(u.uR, from, to, x ? 1 : 0, 0); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); };
  /* a light at x, y: r its reach, c its colour, k how hard it burns (fade it with k, not with a: then it dims like a flame), a how much of it */
  F.glow = ({ x, y, r, c, k = 1, a = 1 }) => { if (a <= 0.003) return; const u = use(pGlow); blend('screen'); gl.uniform1f(u.uAs, F.view.w / F.view.h); gl.uniform4f(u.uCol, ...c, Math.min(1, a)); gl.uniform4f(u.uG, x, y, r, k); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); };
  F.layer = (T, o) => {
    if (!T || !T.ok) return; const a = o.a ?? 1; if (a <= 0.002) return;
    const z = o.z || 0, c = F.cam, d = c.z - z; if (d < 0.05) return;
    const crop = o.crop || [0, 0, 1, 1], asp = o.asp || (T.w * (crop[2] - crop[0])) / (T.h * (crop[3] - crop[1])), k = o.world ? 1 : 1 - z, X = o.xf || [1, 0, 0], H = o.h * k * X[0], x = (o.x + X[1] * o.h * asp) * k, y = (o.y - X[2] * o.h) * k, on = H / d;
    const r = (o.blur ?? 0) + (o.sharp ? 0 : c.ap * Math.abs(z - c.focus) / Math.max(0.06, d)), by = r / on, bx = by / asp, u = use(pLayer);
    blend(o.blend); camU(u); gl.uniform4f(u.uA, x, y, z, H); gl.uniform4f(u.uB, asp, o.rx || 0, o.ry || 0, o.rz || 0); gl.uniform2f(u.uPad, bx, by); gl.uniform2f(u.uBlur, bx, by);
    gl.uniform1f(u.uLod, Math.max(0, Math.log2(Math.max(1, by * T.h * (crop[3] - crop[1]) * 1.35 / Math.sqrt(coarse ? 22 : 34))))); gl.uniform4f(u.uCrop, ...crop); gl.uniform4f(u.uFade, ...(o.fade || [0, 0, 0, 0])); gl.uniform4f(u.uTint, ...(o.tint || [0, 0, 0, 0])); gl.uniform1f(u.uAlpha, Math.min(1, a)); gl.uniform1f(u.uSide, o.wipe ? o.side || 1 : 0); gl.uniform4f(u.uWp, ...(o.wipe || [0, 0, 1, 1])); gl.uniform2f(u.uRes, canvas.width, canvas.height); gl.uniform1f(u.uExp, o.exp ?? 1); gl.uniform1f(u.uGam, o.gam ?? 1);
    const D = o.depth && o.depth.ok; gl.uniform1f(u.uHasD, D ? 1 : 0); gl.uniform3f(u.uPar, ...(o.par || [0, 0, 0])); gl.uniform2f(u.uPiv, ...(o.piv || [0.5, 0.5]));
    gl.uniform1i(u.uT, 0); gl.uniform1i(u.uD, 1); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, D ? o.depth.t : none); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, T.t); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  };
  /* fill the screen with a picture; fx, fy = the point of the picture that must stay in view, zoom from there */
  F.coverBox = (T, o = {}) => { const A = F.view.w / F.view.h, ta = T.w / T.h, h = Math.max(1, A / ta) * (o.zoom || 1), w = h * ta, fx = o.fx ?? 0.5, fy = o.fy ?? 0.5, lim = (v, s, S) => Math.max(-(s - S) / 2, Math.min((s - S) / 2, v)); return { h, w, x: lim((0.5 - fx) * w + (o.sx || 0), w, A), y: lim((fy - 0.5) * h + (o.sy || 0), h, 1) }; };
  F.cover = (T, o = {}) => { if (T.ok) F.layer(T, { sharp: true, ...o, ...F.coverBox(T, o) }); };
  F.bits = (mode, n, o) => { const a = o.a ?? 1; if (a <= 0.003) return; const u = use(pBits); blend(o.blend || 'add'); camU(u); gl.uniform4f(u.uBox, ...o.box); gl.uniform4f(u.uP, 0, o.speed ?? 1, ...(o.z || [-0.4, 0.5])); gl.uniform1f(u.uT, o.t ?? F.t); gl.uniform1f(u.uMode, mode); gl.uniform1f(u.uAp, F.cam.ap); gl.uniform1f(u.uFocus, F.cam.focus); gl.uniform4f(u.uCol, ...(o.col || [1, 1, 1]), a); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, Math.round(n * (weak && coarse ? 0.55 : 1))); };
  F.steam = (o) => { const a = o.a ?? 0.3; if (a <= 0.003) return; const u = use(pSteam), z = o.z || 0, k = 1 - z; blend('screen'); camU(u); gl.uniform4f(u.uA, o.x * k, o.y * k, z, o.h * k); gl.uniform4f(u.uB, o.asp || 0.7, 0, 0, o.rz || 0); gl.uniform2f(u.uPad, 0, 0); gl.uniform1f(u.uT, F.t + (o.seed || 0)); gl.uniform1f(u.uA2, a); gl.uniform1f(u.uSc, o.scale || 1.6); gl.uniform3fv(u.uCol3, o.col || [0.8, 0.82, 0.85]); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); };
  return F;
}

/* ---------------------------------------------------------------- running it: o = { first: [things to wait for], tick(f, F) } made by build(F) */
async function film(build) {
  const ui = pageUI();
  try { await roll(build, ui); } catch (err) { console.error(err); html.classList.add('no-gl'); stillsFallback(ui); }
}
async function roll(build, ui) {
  const holder = document.getElementById('stage'), canvas = document.getElementById('gl'), F = makeFilm(canvas), view = F.view;
  let dpr = Math.min(devicePixelRatio || 1, CAPTURE ? 2 : coarse ? (weak ? 1.5 : 2) : 2), alive = true;
  const size = () => { view.w = holder.clientWidth || innerWidth; view.h = holder.clientHeight || innerHeight; view.px = view.h * dpr; canvas.width = Math.round(view.w * dpr); canvas.height = Math.round(view.h * dpr); F.dirty = true; };
  size(); const o = build(F); await Promise.all(o.first.map((x) => x.done || x));
  const chs = [...document.querySelectorAll('[data-ch]')]; let L = [];
  const layout = () => { const vh = innerHeight; L = chs.map((el) => { const top = el.getBoundingClientRect().top + scrollY; return { top, stop: Math.max(top, top + el.offsetHeight - vh) }; }); L[0].top = 0; L.end = Math.max(1, html.scrollHeight - vh); };
  const story = (y) => { const p = L.map((c) => c.stop > c.top + 1 ? sat((y - c.top) / (c.stop - c.top)) : y >= c.top ? 1 : 0); let ch = 0; L.forEach((c, i) => { if (y >= c.top - innerHeight * 0.5) ch = i; }); return { y, p, ch, tr: L.slice(1).map((c, i) => sat((y - L[i].stop) / Math.max(1, c.top - L[i].stop))), end: sat(y / L.end) }; };
  const fit = () => { layout(); if (holder.clientWidth !== view.w || holder.clientHeight !== view.h) size(); }; layout(); addEventListener('resize', fit); new ResizeObserver(fit).observe(holder); new ResizeObserver(layout).observe(document.body);
  motionMQ.addEventListener('change', (e) => { flags.reduce = e.matches; F.dirty = true; });
  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); alive = false; html.classList.remove('gl-live'); html.classList.add('no-gl'); stillsFallback(ui); });
  let ptrX = 0, ptrY = 0, px = 0, py = 0, ys = scrollY, t = 1.4, last = performance.now(), first = true, frames = 0, slow = 0, lastAdapt = 0, idle = false;
  const still = (s) => ({ ...s, p: s.p.map((v, i) => (i < s.ch ? 1 : i === s.ch ? (o.hold ? o.hold[i] : 0.5) : 0)), tr: s.tr.map((v, i) => (i < s.ch ? 1 : 0)) });
  if (!coarse && !SNAP) addEventListener('pointermove', (e) => { ptrX = e.clientX / view.w - 0.5; ptrY = e.clientY / view.h - 0.5; }, { passive: true });
  const says = chs.map((el) => el.querySelector('.say, .choose')), words = (s) => says.forEach((el, i) => { if (!el) return; const v = Math.min(i ? sm(span(s.tr[i - 1], 0.5, 0.92)) : 1, i < s.tr.length ? 1 - sm(span(s.tr[i], 0.02, 0.36)) : 1); if (el._v !== v) { el._v = v; el.style.opacity = v; el.style.visibility = v < 0.02 ? 'hidden' : ''; } });
  const covers = [...document.querySelectorAll('[data-cover]')], covered = () => covers.some((el) => { const r = el.getBoundingClientRect(); return r.top <= 0 && r.bottom >= innerHeight; });
  function frame(now, force) {
    const dt = Math.min(0.05, (now - last) / 1000); last = now; if (!alive) return;
    const real = story(scrollY); if (!first && !force && covered()) { ui.chapter(real); ys = scrollY; return; }
    const was = ys; ys = SNAP || first || flags.reduce || Math.abs(scrollY - ys) > innerHeight * 3 ? scrollY : ys + (scrollY - ys) * (1 - Math.exp(-dt * 8)); if (Math.abs(scrollY - ys) < 0.3) ys = scrollY;
    const settled = Math.abs(ptrX - px) + Math.abs(ptrY - py) < 0.002 || flags.reduce, st = story(ys);
    if (!F.dirty && !first && !force && was === ys && settled && (flags.reduce || !(o.live && o.live(st)))) { ui.chapter(real); idle = true; return; }
    if (!flags.reduce && !CAPTURE) t += dt; if (!flags.reduce) { px += (ptrX - px) * 0.05; py += (ptrY - py) * 0.05; }
    F.dirty = false; F.t = t; F.cam.x = F.cam.y = 0; F.cam.z = 1; F.cam.focus = 0; F.begin(); if (!first && F.warm()) F.dirty = true; o.tick({ t, dt, s: flags.reduce ? still(st) : st, px, py, stacked: isStacked(), view, A: view.w / view.h }, F); words(real); ui.chapter(real);
    if (idle) idle = false; else if (!SNAP) { frames++; if (dt > 0.026) slow++; if (frames >= 80) { if (slow > 36 && dpr > 1 && now - lastAdapt > 2500) { dpr = Math.max(1, dpr - 0.3); size(); lastAdapt = now; } frames = 0; slow = 0; } }
    if (first) { first = false; requestAnimationFrame(() => html.classList.add('gl-live')); }
  }
  window.__kit = { L: () => L, story, F, go(y, time, step) { scrollTo(0, y); if (time !== undefined) t = time - (step || 0); ys = y; const now = performance.now(); if (step !== undefined) last = now - step * 1000; frame(now, true); return true; } };
  frame(performance.now(), true); F.wake();
  const loop = (now) => { if (!document.hidden) frame(now); requestAnimationFrame(loop); }; requestAnimationFrame(loop);
}

/* film: Nusrat Restaurant. A dhow at night, a lantern, live charcoal, and one kitchen between two shores. */
const CLIP = {"d":{"m":[[1.0253,-0.00819,-0.0053],[1.0335,-0.01129,-0.00719],[1.0285,-0.01062,-0.00633],[1.0294,-0.01162,-0.00615],[1.0323,-0.01344,-0.00627],[1.0304,-0.01301,-0.00646],[1.019,-0.00837,-0.00423],[1.0301,-0.01367,-0.00632],[1.0344,-0.01553,-0.00595],[1.0247,-0.01149,-0.00463],[1.0223,-0.01079,-0.00467],[1.0236,-0.0115,-0.00457],[1.0283,-0.01378,-0.00454],[1.024,-0.01215,-0.00426],[1.0268,-0.01377,-0.00377],[1.0147,-0.00758,-0.0015],[1.0279,-0.01472,-0.00283],[1.0287,-0.01535,-0.00239],[1.0144,-0.00779,-0.00099],[1.03,-0.01634,-0.00099],[1.0311,-0.01712,0.00012],[1.0299,-0.01629,0.00102],[1.0197,-0.0103,0.001],[1.0349,-0.01864,0.00199],[1.0183,-0.00977,0.00134],[1.034,-0.01837,0.00299],[1.0175,-0.00952,0.0015],[1.0173,-0.00922,0.00145],[1.0398,-0.02088,0.00353],[1.0204,-0.01049,0.00185],[1.0196,-0.01019,0.00203],[1.0188,-0.00981,0.00213],[1.0394,-0.02033,0.0046],[1.0216,-0.01058,0.00244],[1.0239,-0.01165,0.00282],[1.0221,-0.01067,0.00271],[1.0217,-0.01044,0.00277],[1.0225,-0.01083,0.00297],[1.0207,-0.01002,0.00292],[1.0212,-0.01016,0.00302],[1.0211,-0.01011,0.00295],[1.0222,-0.01043,0.00284],[1.0229,-0.0108,0.0031],[1.0204,-0.00952,0.00266],[1.0373,-0.01702,0.00524],[1.0222,-0.01008,0.0035],[1.0217,-0.00986,0.0037],[1.0222,-0.01004,0.00407],[1.0226,-0.01019,0.00425],[1.0207,-0.00927,0.00414],[1.0422,-0.01917,0.00893],[1.0231,-0.00989,0.00481],[1.0246,-0.01041,0.00532],[1.0259,-0.01084,0.0058],[1.0241,-0.01036,0.00542],[1.025,-0.01076,0.00551],[1.0246,-0.01059,0.00511],[1.0266,-0.01147,0.00532],[1.0238,-0.0104,0.00453],[1.0264,-0.01142,0.00479],[1.0283,-0.01252,0.00464],[1.027,-0.01224,0.00437],[1.0248,-0.01191,0.00375]],"p":[[0.9113,0.5282],[0.9135,0.5236],[0.9161,0.5172],[0.9173,0.5114],[0.918,0.5056],[0.918,0.4995],[0.9177,0.493],[0.9173,0.4886],[0.9162,0.482],[0.915,0.4754],[0.9137,0.4702],[0.9121,0.4648],[0.9104,0.4594],[0.9082,0.4538],[0.9058,0.4484],[0.9029,0.4432],[0.9013,0.4409],[0.8978,0.4364],[0.8938,0.4322],[0.8917,0.4302],[0.8871,0.4272],[0.882,0.425],[0.8771,0.4238],[0.8743,0.4233],[0.8687,0.4226],[0.8657,0.4225],[0.8597,0.4229],[0.8565,0.423],[0.8535,0.4232],[0.8467,0.4236],[0.8432,0.4239],[0.8398,0.4245],[0.8363,0.4252],[0.8293,0.4268],[0.8258,0.4277],[0.822,0.4288],[0.8184,0.4299],[0.8148,0.4311],[0.8111,0.4326],[0.8075,0.4341],[0.8039,0.4357],[0.8001,0.4373],[0.7964,0.4388],[0.7924,0.4405],[0.7888,0.4419],[0.7826,0.445],[0.7788,0.4473],[0.7749,0.4498],[0.771,0.4528],[0.7669,0.456],[0.7632,0.4592],[0.7551,0.4664],[0.7511,0.4704],[0.7469,0.475],[0.7425,0.4802],[0.7379,0.4851],[0.7331,0.4903],[0.7283,0.4951],[0.7229,0.5003],[0.7178,0.5049],[0.7121,0.5098],[0.7056,0.5147],[0.6989,0.5195],[0.6919,0.5237]]},"m":{"m":[[1.0253,-0.00408,-0.0053],[1.0335,-0.00627,-0.00719],[1.0285,-0.00726,-0.00633],[1.0294,-0.00878,-0.00615],[1.0323,-0.01092,-0.00627],[1.0304,-0.01098,-0.00646],[1.019,-0.00734,-0.00423],[1.0301,-0.0124,-0.00632],[1.0344,-0.014,-0.00595],[1.0247,-0.01073,-0.00463],[1.0223,-0.01044,-0.00467],[1.0236,-0.01123,-0.00457],[1.0283,-0.01343,-0.00454],[1.024,-0.0123,-0.00426],[1.0268,-0.01413,-0.00377],[1.0147,-0.00778,-0.0015],[1.0279,-0.01543,-0.00283],[1.0287,-0.01629,-0.00239],[1.0144,-0.00835,-0.00099],[1.03,-0.0176,-0.00099],[1.0311,-0.01856,0.00012],[1.0299,-0.01751,0.00102],[1.0197,-0.01071,0.001],[1.0349,-0.01972,0.00199],[1.0183,-0.01036,0.00134],[1.034,-0.01965,0.00299],[1.0175,-0.01023,0.0015],[1.0173,-0.00974,0.00145],[1.0398,-0.02179,0.00353],[1.0204,-0.01077,0.00185],[1.0196,-0.01057,0.00203],[1.0188,-0.01018,0.00213],[1.0394,-0.0209,0.0046],[1.0216,-0.01037,0.00244],[1.0239,-0.01135,0.00282],[1.0221,-0.01033,0.00271],[1.0217,-0.01008,0.00277],[1.0225,-0.01045,0.00297],[1.0207,-0.00973,0.00292],[1.0212,-0.00975,0.00302],[1.0211,-0.00973,0.00295],[1.0222,-0.00982,0.00284],[1.0229,-0.01019,0.0031],[1.0204,-0.00889,0.00266],[1.0373,-0.01553,0.00524],[1.0222,-0.00911,0.0035],[1.0217,-0.00895,0.0037],[1.0222,-0.00909,0.00407],[1.0226,-0.00917,0.00425],[1.0207,-0.00827,0.00414],[1.0422,-0.01737,0.00893],[1.0231,-0.00838,0.00481],[1.0246,-0.00866,0.00532],[1.0259,-0.00888,0.0058],[1.0241,-0.00881,0.00542],[1.025,-0.00916,0.00551],[1.0246,-0.00902,0.00511],[1.0266,-0.00975,0.00532],[1.0238,-0.00903,0.00453],[1.0264,-0.00977,0.00479],[1.0283,-0.011,0.00464],[1.027,-0.01109,0.00437],[1.0248,-0.01146,0.00375]],"p":[[0.8295,0.5282],[0.8337,0.5236],[0.8386,0.5172],[0.841,0.5114],[0.8423,0.5056],[0.8424,0.4995],[0.8419,0.493],[0.841,0.4886],[0.8389,0.482],[0.8365,0.4754],[0.8341,0.4702],[0.8311,0.4648],[0.8277,0.4594],[0.8235,0.4538],[0.819,0.4484],[0.8134,0.4432],[0.8102,0.4409],[0.8034,0.4364],[0.7959,0.4322],[0.7918,0.4302],[0.7829,0.4272],[0.7732,0.425],[0.7638,0.4238],[0.7583,0.4233],[0.7476,0.4226],[0.7418,0.4225],[0.7304,0.4229],[0.7242,0.423],[0.7183,0.4232],[0.7052,0.4236],[0.6986,0.4239],[0.6919,0.4245],[0.6854,0.4252],[0.6718,0.4268],[0.6651,0.4277],[0.6577,0.4288],[0.6509,0.4299],[0.6441,0.4311],[0.6368,0.4326],[0.6299,0.4341],[0.6229,0.4357],[0.6158,0.4373],[0.6085,0.4388],[0.6008,0.4405],[0.594,0.4419],[0.582,0.445],[0.5747,0.4473],[0.5674,0.4498],[0.5598,0.4528],[0.5519,0.456],[0.5448,0.4592],[0.5293,0.4664],[0.5216,0.4704],[0.5134,0.475],[0.5049,0.4802],[0.4962,0.4851],[0.487,0.4903],[0.4776,0.4951],[0.4673,0.5003],[0.4575,0.5049],[0.4466,0.5098],[0.4341,0.5147],[0.4212,0.5195],[0.4078,0.5237]]}}, FILM = 1536 / 896; // the sea film: d the whole picture, m a tall cut for phones (its middle is at 0.74); p: where the bow lantern is
const lampAt = (k) => { const P = CLIP.d.p, x = sat(k) * (P.length - 1), i = Math.min(P.length - 2, Math.floor(x)); return [0, 1].map((c) => mix(P[i][c], P[i + 1][c], x - i)); };
const NIGHT = rgb(0x06100d), heroCopy = document.querySelector('.hero-copy'), cross = document.getElementById('crossing'), helm = document.getElementById('tiller');
let hand = null, side = '';

film((F) => {
  const reels = {}, slim = () => (isStacked() && F.view.w / F.view.h < 0.58 ? 'm' : 'd'), reel = (m) => (reels[m] ||= F.clip(m === 'm' ? 'img/dhowm' : 'img/dhow', 64, { ...CLIP[m], cap: coarse ? 14 : 28 }));
  const pic = (n) => F.pic(`img/${n}.webp`, true), grill = pic('grill'), deep = pic('grill-h'), leaf = pic('leaf'), mandi = pic('mandi'), night = pic('night');
  /* one framing for all: desktop fills the screen, a phone holds the dish (u) in the upper part */
  const box = (T, u, zoom, hp, X = 0) => { const A = F.view.w / F.view.h, r = T.w / T.h || 16 / 9; if (!isStacked()) return F.coverBox(T, { zoom, fx: 0.5 + (u - 0.5) * (zoom - 1) * 1.4 }); const h = Math.max(hp, A / r * 1.02) * zoom, w = h * r, lim = (w - A) / 2; return { h, w, x: Math.max(-lim, Math.min(lim, X - (u - 0.5) * w)), y: 0.5 - Math.max(hp, A / r * 1.02) / 2 }; };
  return { first: [reel(slim())], hold: [0, 0.5, 0.5, 0.5, 0.35], live: (s) => s.tr[0] > 0.3 && s.tr[2] < 0.6 && s.ch < 3, tick({ s, px, py, stacked, A }) {
    const [p0, p1, p2, p3, p4] = s.p, [t0, t1, t2, t3] = s.tr, low = stacked ? [0, 0, 0, 0.3] : [0, 0, 0, 0], mx = -px * 0.012, my = -py * 0.008;
    const hv = 1 - sm(span(p0, 0.07, 0.27)); if (heroCopy._v !== hv) { heroCopy._v = hv; heroCopy.style.opacity = hv; heroCopy.style.visibility = hv < 0.02 ? 'hidden' : ''; }
    F.cam.focus = 0; F.cam.ap = 0.05; F.field({ e: NIGHT, g: rgb(0x0b1c17), at: [0.3, 0.1, 0.9, 0.7] });

    if (t3 < 0.5) {
      const open = span(t0, 0.18, 0.82), fire = sm(span(t0, 0.18, 0.3)); let flame = null; // open: the charcoal grows out of the lantern's flame, a soft circle that ends beyond the corners
      /* 1. the dhow: scrolling sails the camera to the lantern at the bow, then into its light */
      if (open < 1) {
        const k = 0.9 * span(p0, 0.015, 1) + 0.1 * sm(span(t0, 0, 0.6)), [lu, lv] = lampAt(k), dive = sm(span(t0, 0.05, 0.8)), big = stacked ? sm(span(p0, 0.25, 0.7)) : 0, m = slim(); let h, w, x, y;
        if (stacked) { const h0 = Math.max(0.64, A / FILM * 1.02) * 1.02; h = Math.max(h0, mix(h0, 0.9, big)); w = h * FILM; const lim = (w - A) / 2; x = Math.max(-lim, Math.min(lim, (0.5 - mix(0.765, lu, sm(span(k, 0.2, 0.75)))) * w)); y = 0.505 - h / 2; }
        else { h = Math.max(1, A / FILM) * 1.1; w = h * FILM; x = A / 2 - 0.49 * w; y = Math.min((h - 1) / 2 - 0.006, 0.057 * h); } // the bow stays inside the right edge on every width
        const Z = 1 + 0.9 * dive, X = x + (lu - 0.5) * w * (1 - Z), Y = y - (lv - 0.5) * h * (1 - Z), look = { sharp: true, x: X + (m === 'm' ? 0.24 * w * Z : 0) + mx, y: Y + my, h: h * Z, fade: stacked ? [0, 0, 0, 0.2] : low, blur: 0.07 * dive * dive, exp: 1.12 + 0.2 * dive, tint: [1, 0.46, 0.1, 0.12 * dive] }; const R = 2.5 * open ** 2.1; flame = [x + (lu - 0.5) * w + mx, y - (lv - 0.5) * h + my, R, Math.min(0.62, 0.06 + 0.7 * R)];
        if (!reels[m]) { reel(m); F.wake(); } (reels[m].ok ? reels[m] : reels[m === 'm' ? 'd' : 'm'] || reels[m]).draw(k, (T, o) => F.layer(T, { ...look, xf: o.xf, a: (o.a ?? 1) * (1 - sm(span(t0, stacked ? 0.4 : 0.48, stacked ? 0.64 : 0.76))) }));
      }

      /* 2 and 3. charcoal, then the seam between Arabia (left) and Kerala (right) */
      const to = sm(span(t2, 0.1, 0.7));
      if (open > 0 && to < 1) {
        const auto = mix(0.93, stacked ? 0.07 : 0.37, sm(span(p2, 0.16, 0.84))), live = t1 > 0.98 && t2 < 0.02; if (!live) hand = null;
        const v = flags.reduce && hand === null ? 0.5 : hand ?? auto, T = 60 / F.view.w, seam = mix(1.12, T / 2 + (1 - T) * v, sm(span(t1, 0.2, 1))), X = (seam - 0.5) * A;
        if (hand === null) helm.value = v * 100; cross.style.setProperty('--x', `${seam * 100}%`); const on = sm(span(t1, 0.88, 1)) * (1 - sm(span(t2, 0, 0.12))); cross.style.setProperty('--o', on); cross.classList.toggle('off', on < 0.02); shore(v > (stacked ? 0.5 : 0.64) ? 'arabia' : 'kerala');
        const zoom = 1.03 + 0.09 * p1 + 0.03 * t1 + 0.12 * to, g = box(grill, 0.72, zoom, 0.7), l = box(leaf, 0.7, 1.05 + 0.05 * p2 + 0.12 * to, 0.7), R = 40, cut = [X - R, 0.1, R, 0.0015];
        if (seam < 1.05) F.layer(leaf, { sharp: true, ...l, x: l.x + mx, y: l.y + my, fade: low, a: 1 - to, exp: 1.08 });
        F.layer(grill, { sharp: true, ...g, x: g.x + mx, y: g.y + my, fade: low, a: fire * (1 - to), blur: 0.035 * (1 - sm(span(t0, 0.2, 0.85))), exp: 1.06, depth: deep, par: [px * 0.006, py * 0.005, 0.016 * p1], piv: [0.72, 0.55], ...(flame ? { wipe: flame, side: 1 } : seam < 1.05 ? { wipe: cut, side: 1 } : {}) });
        const burn = sm(span(t0, 0.25, 0.6)) * (1 - to) * sat(seam * 1.2 - 0.2); F.bits(0, stacked ? 34 : 70, { box: [stacked ? 0.02 : 0.42, stacked ? 0.12 : -0.02, stacked ? A : 1.1, stacked ? 0.7 : 1], z: [-0.3, 0.35], speed: 0.7, a: 0.85 * burn * (seam < 1.05 ? 0.6 : 1) });
      }
      /* 4. the mandi */
      if (to > 0) { const m = box(mandi, 0.66, 1.02 + 0.13 * p3 + 0.06 * (1 - to), 0.7); F.layer(mandi, { sharp: true, ...m, x: m.x + mx, y: m.y + my, fade: low, a: to, exp: 1.08 }); }
      const dim = Math.max(t0, 0.9 * hv);
      if (stacked) { F.shade({ c: mix3(NIGHT, rgb(0x170b04), sm(span(t0, 0.08, 0.3)) * (1 - sm(span(t0, 0.5, 0.85)))), a: 0.97 * Math.max(sm(span(t0, 0.05, 0.6)), hv), from: -0.02, to: -0.2 }); F.shade({ c: NIGHT, a: 0.7, from: 0.36, to: 0.5 }); }
      else { F.shade({ c: NIGHT, a: 0.86 * Math.max(t0, 0.35 * hv), from: 0.1, to: -0.6, x: true }); F.shade({ c: NIGHT, a: 0.6 * dim, from: 0.05, to: -0.5 }); F.shade({ c: NIGHT, a: 0.55, from: 0.34, to: 0.5 }); }
      if (flame) { // the flame fills the lens, then dies down over the coals: a wide warm light and its white-hot middle
        F.glow({ x: flame[0], y: flame[1], c: [1, 0.37, 0.085], r: mix(0.14, stacked ? 0.62 : 0.8, sm(span(t0, 0.04, 0.62))), k: (stacked ? 3.3 : 4.2) * sm(span(t0, 0.03, 0.36)) * (1 - sm(span(t0, 0.38, 0.72))) });
        F.glow({ x: flame[0], y: flame[1], c: [1, 0.72, 0.36], r: 0.07 + Math.min(stacked ? 0.26 : 0.42, 1.25 * flame[2]), k: 6 * sm(span(t0, 0.1, 0.25)) * (1 - sm(span(t0, 0.31, 0.56))) });
      }
    } else {
      /* 5. their own front, lights on */
      const n = box(night, 0.36, 1.02 + 0.06 * p4, 0.5); F.layer(night, { sharp: true, ...n, x: n.x + mx, y: n.y + (stacked ? -0.06 : 0), fade: stacked ? [0, 0.1, 0, 0.12] : low }); F.shade({ c: NIGHT, a: 0.75, from: stacked ? 0.42 : 0.3, to: 0.5 });
    }
  } };
});

/* ---------------------------------------------------------------- the page: helm, lists, menu, order */
function shore(n) { if (n === side) return; side = n; cross.querySelectorAll('[data-shore]').forEach((d) => { d.hidden = d.dataset.shore !== n; }); helm.setAttribute('aria-valuetext', n === 'arabia' ? 'Arabia' : 'Kerala'); }
helm.addEventListener('input', () => { hand = helm.value / 100; if (window.__kit) window.__kit.F.dirty = true; });
orders({ phone: '919526619966', hello: 'Hi Nusrat Restaurant! I would like to order', note: '(5% GST extra)' });
const finder = menuFinder(); document.querySelectorAll('[data-show]').forEach((a) => a.addEventListener('click', () => finder?.show?.(a.dataset.show)));
const doors = document.getElementById('open'); if (doors) doors.textContent = openNow(720, 1440) ? 'Open now, till midnight' : 'Opens at 12 noon';

})();
