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
 c.rgb*=uExp; if(uGam!=1.&&c.a>0.)c.rgb=pow(max(c.rgb/c.a,0.),vec3(uGam))*c.a; c.rgb=mix(c.rgb,uTint.rgb*c.a,uTint.a); o=c*f*uAlpha; }`;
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
  const pLayer = prog(VS, FS_LAYER(coarse ? 22 : 34)), pField = prog(VS_FULL, FS_FIELD), pBits = prog(VS_BITS, FS_BITS), pSteam = prog(VS, FS_STEAM), pShade = prog(VS_FULL, FS_SHADE);
  gl.bindVertexArray(gl.createVertexArray()); gl.enable(gl.BLEND); gl.disable(gl.DEPTH_TEST);
  const aniso = gl.getExtension('EXT_texture_filter_anisotropic');
  const F = { gl, dirty: true, view: { w: 1, h: 1, px: 1 }, cam: { x: 0, y: 0, z: 1, focus: 0, ap: 0.02 } };
  const blank = (rep) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([0, 0, 0, 0])); for (const q of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, q, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); return t; };
  const none = blank();
  const bitmap = async (b) => { try { return await createImageBitmap(b, { premultiplyAlpha: 'premultiply', colorSpaceConversion: 'none' }); } catch (e) { const i = new Image(); i.src = URL.createObjectURL(b); await i.decode(); return i; } };
  const put = (t, im, mip) => { gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, !(window.ImageBitmap && im instanceof ImageBitmap)); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im); if (mip) { gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); if (aniso) gl.texParameterf(gl.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, 4); } };
  /* one picture */
  const wait = [];
  F.wake = () => { wait.splice(0).forEach((f) => f()); };
  F.pic = (url, later) => { const T = { t: blank(), w: 1, h: 1, ok: false }; T.load = () => { T.done = blobOf(url).then(bitmap).then((im) => { T.w = im.width || im.naturalWidth; T.h = im.height || im.naturalHeight; put(T.t, im, true); im.close?.(); T.ok = true; F.dirty = true; return T; }); T.done.catch((e) => console.error(String(e))); }; if (later) wait.push(T.load); else T.load(); return T; };
  /* a clip as pictures: name-00.webp, name-01.webp ... Frames load from coarse to fine, decode ahead of the scroll, and
     between two frames both are shown, each moved by the measured camera move (info.m), so slow scrolling glides. */
  F.clip = (name, n, info) => {
    const S = { ok: false, w: 1, h: 1, n }, blob = [], bm = new Map(), busy = new Set(), tx = [], file = (i) => `${name}-${String(i).padStart(2, '0')}.webp`; let last = 0, used = 0;
    const order = [0]; for (let q = 1 << Math.ceil(Math.log2(n)); q >= 1; q >>= 1) for (let i = 0; i < n; i += q) if (!order.includes(i)) order.push(i); if (order.indexOf(n - 1) > 1) { order.splice(order.indexOf(n - 1), 1); order.splice(1, 0, n - 1); }
    const cap = coarse ? 16 : 36, near = (x) => { let b = -1, d = 1e9; for (const q of bm.keys()) if (Math.abs(q - x) < d) { d = Math.abs(q - x); b = q; } return b; };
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
  F.shade = ({ c, a, from, to, x }) => { if (a <= 0.003) return; const u = use(pShade); blend(); gl.uniform1f(u.uAs, F.view.w / F.view.h); gl.uniform4f(u.uCol, ...c, a); gl.uniform4f(u.uR, from, to, x ? 1 : 0, 0); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); };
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
    F.dirty = false; F.t = t; F.cam.x = F.cam.y = 0; F.cam.z = 1; F.cam.focus = 0; F.begin(); o.tick({ t, dt, s: flags.reduce ? still(st) : st, px, py, stacked: isStacked(), view, A: view.w / view.h }, F); words(real); ui.chapter(real);
    if (idle) idle = false; else if (!SNAP) { frames++; if (dt > 0.026) slow++; if (frames >= 80) { if (slow > 36 && dpr > 1 && now - lastAdapt > 2500) { dpr = Math.max(1, dpr - 0.3); size(); lastAdapt = now; } frames = 0; slow = 0; } }
    if (first) { first = false; requestAnimationFrame(() => html.classList.add('gl-live')); }
  }
  window.__kit = { L: () => L, story, F, go(y, time, step) { scrollTo(0, y); if (time !== undefined) t = time - (step || 0); ys = y; const now = performance.now(); if (step !== undefined) last = now - step * 1000; frame(now, true); return true; } };
  frame(performance.now(), true); F.wake();
  const loop = (now) => { if (!document.hidden) frame(now); requestAnimationFrame(loop); }; requestAnimationFrame(loop);
}

/* film: Thaza Family Food Park. One round table seen from above. It turns, it stops, dinner is decided. */
const TAU = Math.PI * 2, DEG = Math.PI / 180, Q = (a, b, c) => [['Quarter', a], ['Half', b], ['Full', c]];
/* where each dish stands: angle clockwise from the top, distance and size as shares of half the picture; then its words and prices from the menu */
const SPOT = [
  { a: -1.6, r: 0.668, s: 0.297, n: 'Chicken Manthi', line: 'Rice for one, or for the whole back seat.', o: Q(180, 360, 700) },
  { a: 45.9, r: 0.796, s: 0.257, n: 'Chicken by the bucket', line: 'Counted out, so nobody argues about the last piece.', o: [['4 pcs', 390, 'Combo Meal'], ['8 pcs', 690, 'Royal Meal'], ['12 pcs', 1050, 'Jumbo Meal']] },
  { a: 89.6, r: 0.697, s: 0.302, n: 'Al Faham', line: 'Mexican, peri peri, pepper, kanthari and honey are on the board too.', o: Q(150, 250, 490) },
  { a: 131.6, r: 0.711, s: 0.175, n: 'Royal Falooda', line: 'Dinner can wait. Bring two spoons.', o: [['One glass', 150]] },
  { a: 178.2, r: 0.637, s: 0.315, n: 'Beef Fry and Porotta', line: 'Order the porotta by the pile.', o: [['Beef Fry', 180, 'Beef Fry'], ['Porotta, each', 10, 'Porotta']] },
  { a: 235.8, r: 0.7215, s: 0.279, n: 'Chicken Noodles', line: 'For the one who never wants rice.', o: [['One plate', 170]] },
  { a: 279, r: 0.745, s: 0.18, n: 'Oreo Shake', line: 'With ice cream, like all fifteen shakes here.', o: [['One glass', 100]] },
  { a: 314.3, r: 0.775, s: 0.196, n: 'Blue Lagoon', line: 'One of five mocktails. The blue one.', o: [['One glass', 90]] },
];
const MEAL = [[2, 190], [4, 390], [8, 690], [12, 1050]];
/* twelve pieces of chicken in the air: x, y, z, which piece, turn, size */
const AIR = [[-0.13, 0.13, 0, 2, -0.2, 0.24], [0.15, 0.16, 0, 0, 0.1, 0.22], [0.02, 0.31, -0.08, 3, 0.3, 0.21], [-0.27, 0.29, 0.04, 1, -0.5, 0.2], [0.31, 0.32, -0.12, 4, 0.2, 0.2], [0.33, 0.06, 0.14, 1, 1.9, 0.18], [-0.33, 0.06, 0.12, 3, 2.4, 0.18], [0.17, 0.44, -0.2, 2, 2.6, 0.2], [-0.14, 0.45, -0.24, 0, -1.2, 0.19], [-0.45, 0.2, 0.42, 2, 0.9, 0.2], [0.47, 0.2, 0.38, 0, -0.8, 0.2], [0.0, 0.02, 0.5, 4, 1.2, 0.2]];
const DARK = { e: rgb(0x120818), g: rgb(0x47203c) }, NIGHT = rgb(0x120818), PLATE = [[908 / 2236, 457 / 864], [1305 / 2236, 463 / 864], [1865 / 2236, 436 / 864]], GLASS = [0.175, 0.503, 0.835];
const heroCopy = document.querySelector('.hero-copy'), ask = heroCopy.querySelector('.ask'), ticket = document.getElementById('result');
const front = () => (isStacked() ? 180 : 270), lock = (i, from) => { const b = (SPOT[i].a - front()) * DEG; return b + Math.ceil((from - b) / TAU) * TAU; };
let rot = lock(0, 0) - 1.95, spin = null, picked = -1, zoom = 0, meal = 0, mealSeg = -1, passed = 0, vel = 0; const air = AIR.map(() => 0), airV = AIR.map(() => 0);

film((F) => {
  const disc = F.pic('img/table.webp'), tall = F.pic('img/table-h.webp', true), pic = (n) => F.pic(`img/${n}.webp`, true), plates = pic('plates'), bucket = pic('bucket'), piece = [0, 1, 2, 3, 4].map((i) => pic(`p-${i}`)), crumb = [0, 1, 2].map((i) => pic(`c-${i}`)), trio = pic('trio');
  const r = rnd(5), dust = Array.from({ length: 14 }, (_, k) => ({ x: (r() - 0.5) * 1.1, y: r() * 0.62 - 0.05, z: -0.3 + r() * 0.8, s: 0.018 + r() * 0.022, i: k % 3, q: r() * 6 }));

  /* the table: x, y middle, D size, turn; tall things lean away from the middle of the lens */
  function table(x, y, D, phi, a, px, py, dim) {
    const c = Math.cos(phi), s = Math.sin(phi), lx = (x * 0.05 - px * 0.014) / D, ly = (y * 0.05 - py * 0.014) / D, u = lx * c + ly * s, v = -lx * s + ly * c;
    F.layer(disc, { x: x + 0.01, y: y - 0.035 * D, h: D * 1.01, rz: phi, tint: [0.02, 0.004, 0.03, 1], blur: 0.05 * D, a: 0.75 * a });
    const sweep = Math.min(0.2, Math.abs(vel) * 0.016), n = sweep > 0.004 ? (coarse ? 8 : 14) : 1;
    for (let k = 0; k < n; k++) F.layer(disc, { sharp: true, x, y, h: D, rz: phi - Math.sign(vel) * sweep * k / n, a: a / (k + 1), rx: py * 0.03, ry: px * 0.03, depth: n === 1 ? tall : null, par: [u, -v, 0.012 + 0.02 * (D - 1)] });
    if (dim) F.layer(disc, { sharp: true, x, y, h: D, rz: phi, tint: [0.04, 0.012, 0.055, 1], a: dim[3], wipe: [dim[0], dim[1], dim[2] * 1.32, dim[2] * 0.42], side: -1 });
  }

  return { first: [disc], hold: [0, 0.5, 0.95, 0.5, 0.5], tick({ t, dt, s, px, py, stacked, view, A }) {
    const [p0, p1, p2, p3, p4] = s.p, [t0, t1, t2, t3] = s.tr, cam = F.cam; cam.ap = 0.05;
    if (spin) { const was = rot; spin.t += dt; const k = Math.min(1, spin.t / spin.d); rot = spin.from + (spin.to - spin.from) * (1 - Math.pow(1 - k, 3.4)); vel = dt ? (rot - was) / dt : 0; F.dirty = true; const n = Math.floor((rot / DEG + 22) / 45); if (n !== passed) { passed = n; tock(); } if (k >= 1) { vel = 0; const i = spin.i; spin = null; land(i); } }
    if (picked >= 0 && !spin ? zoom < 1 : zoom > 0) { zoom = sat(zoom + (picked >= 0 && !spin ? 1 : -1.6) * dt / 1.1); F.dirty = true; }
    const hv = 1 - sm(span(p0, 0.12, 0.36)); if (heroCopy._v !== hv) { heroCopy._v = hv; heroCopy.style.opacity = hv; heroCopy.style.visibility = hv < 0.02 ? 'hidden' : ''; }

    if (t3 < 0.5) {
      F.field({ ...DARK, at: [stacked ? 0 : 0.45, stacked ? 0.2 : 0, stacked ? 0.5 : 0.75, 0.9] });
      const PX = stacked ? 0 : 0.42, PY = stacked ? 0.2 : -0.01;

      /* 1. the table turns, then the lens goes down into the manthi */
      const off = sm(span(t0, 0.35, 0.8));
      if (off < 1) {
        const k = eio(span(p0, 0.12, 1)), z = eio(zoom), at = (i, X, Y, D) => (stacked ? [X, Y + SPOT[i].r * D / 2] : [X + SPOT[i].r * D / 2, Y]), i = Math.max(0, picked), D0 = stacked ? 0.68 : 1.27, D1 = (stacked ? 0.3 : 0.5) / SPOT[i].s, d1 = Math.min(D1, stacked ? 1.15 : 1.9), D2 = 2 * (stacked ? 0.15 : 0.251) / SPOT[0].s;
        const c0 = stacked ? [0, 0.238] : [0.56, -0.02], c1 = at(i, stacked ? 0 : 0.27, stacked ? 0.215 : 0, d1), c2 = at(0, PX, PY, D2), D = mix(mix(D0, d1, z), D2, k) * (1 + 0.05 * sm(t0)), x = mix(mix(c0[0], c1[0], z), c2[0], k), y = mix(mix(c0[1], c1[1], z), c2[1], k), phi = mix(rot, lock(0, rot + 0.5), k), f = (stacked ? 180 : 270) * DEG, q = SPOT[i].r * D / 2;
        table(x, y, D, phi, 1, px, py, z > 0.01 && k < 0.99 ? [x + Math.sin(f) * q, y + Math.cos(f) * q, SPOT[i].s * D / 2, 0.6 * z * (1 - k)] : null);
      }

      /* 2. a quarter, a half, a full: the camera walks along the table and the plate grows */
      const on = off * (1 - sm(span(t1, 0.1, 0.55)));
      if (on > 0.003) {
        const v = sm(span(p1, 0.16, 0.42)) + sm(span(p1, 0.54, 0.82)), i = Math.min(1, Math.floor(v)), f = v - i, H = stacked ? [0.777, 0.79, 0.655] : [1.3, 1.27, 1.13], h = mix(H[i], H[i + 1], f) * (1 + 0.12 * sm(t1)), w = h * plates.w / plates.h, u = mix(PLATE[i][0], PLATE[i + 1][0], f), q = mix(PLATE[i][1], PLATE[i + 1][1], f);
        F.layer(plates, { sharp: true, x: PX - (u - 0.5) * w - px * 0.01, y: PY + (q - 0.5) * h - py * 0.006, h, fade: stacked ? [0, 0.02, 0, 0.16] : [0, 0, 0, 0], a: on, exp: 1.06 }); lit('manthi', Math.round(v));
      }

      /* 3. chicken by the count: what is in the air is what you get */
      const up = sm(span(t1, 0.35, 0.95)), gone = eio(span(t2, 0.05, 0.6));
      if (up > 0.003 && gone < 1) {
        const seg = p2 < 0.24 ? 0 : p2 < 0.48 ? 1 : p2 < 0.72 ? 2 : 3; if (seg !== mealSeg && t1 > 0.5) { mealSeg = seg; setMeal(seg); }
        const n = flags.reduce ? 12 : MEAL[meal][0], K = stacked ? 0.56 : 1, bx = stacked ? 0 : 0.42, by = stacked ? 0.06 : -0.235, bh = stacked ? 0.37 : 0.6; cam.focus = 0; cam.ap = 0.055; cam.x = -px * 0.02 + (p2 - 0.5) * 0.05;
        AIR.forEach((_, i) => { const goal = i < n && up > 0.5 ? 1 : 0; if (flags.reduce || CAPTURE) { air[i] = goal; return; } if (Math.abs(goal - air[i]) > 0.001 || Math.abs(airV[i]) > 0.001) { const h = Math.min(dt, 0.033); airV[i] += ((goal - air[i]) * 46 - airV[i] * 9.5) * h * (1 - 0.02 * i); air[i] += airV[i] * h; F.dirty = true; } else { air[i] = goal; airV[i] = 0; } });
        const show = (f) => AIR.forEach(([x, y, z, k, q, h], i) => { if ((z > 0.2) !== f) return; const e = air[i]; if (e < 0.004) return; const fall = gone * gone * 1.1, Y = by + bh * 0.42 + (y * 0.9 + 0.015 + (1 - e) * (0.75 - y)) * K * 1.02 - fall * (y + 0.5) * K; F.layer(piece[k], { x: bx + x * K * (stacked ? 0.62 : 1), y: Y, z, h: h * K * (stacked ? 1.05 : 1), rz: q + (1 - e) * 2.2 + (p2 - 0.5) * (i % 2 ? 0.5 : -0.6) + gone * 1.5, ry: (p2 - 0.5) * 0.5, a: Math.min(1, e * 3) * Math.min(1, up * 1.6) }); });
        const lay = (f) => dust.forEach((d) => { if ((d.z > 0.2) !== f) return; F.layer(crumb[d.i], { x: bx + d.x * K * (stacked ? 0.45 : 0.9), y: by + bh * 0.5 + (d.y - (p2 - 0.4) * 0.25) * K - gone * 0.4, z: d.z, h: d.s * K * 1.3, rz: d.q + p2 * 3, a: up * (1 - gone) * 0.9 * sat(air[1]) }); });
        lay(false); show(false); const y = by - (1 - up) * 0.8 - gone * 0.9; F.layer(bucket, { x: bx + 0.01, y: y - 0.02, h: bh, tint: [0, 0, 0, 1], blur: 0.05, a: 0.5 }); F.layer(bucket, { x: bx, y, h: bh, fade: stacked ? [0, 0, 0, 0.42] : [0, 0, 0, 0] }); lay(true); show(true);
      }

      /* 4. three cold glasses at the window, the road behind them */
      const sip = sm(span(t2, 0.4, 0.95));
      if (sip > 0.003) {
        const v = sm(span(p3, 0.14, 0.42)) + sm(span(p3, 0.54, 0.84)), i = Math.min(1, Math.floor(v)), u = mix(GLASS[i], GLASS[i + 1], v - i), h = (stacked ? 0.69 : 1.04) * (1 + 0.04 * (1 - sip)), w = h * trio.w / trio.h, X = stacked ? 0 : 0.42, Y = stacked ? 0.17 : -0.012;
        F.layer(trio, { sharp: true, x: X - (u - 0.5) * w - px * 0.012, y: Y - py * 0.008, h, fade: stacked ? [0.08, 0, 0.08, 0.2] : [0.16, 0, 0.1, 0], a: sip, exp: 1.04 }); lit('sweet', Math.round(v));
        cam.focus = 0; cam.x = (v - 1) * 0.16 - px * 0.03; F.bits(2, stacked ? 9 : 16, { box: [X + 0.1, -0.1, stacked ? 0.8 : 1.9, 0.6], z: [0.25, 0.6], col: [1, 0.62, 0.3], a: 0.085 * sip }); cam.x = 0;
      }
      if (stacked) F.shade({ c: NIGHT, a: 0.96, from: -0.06, to: -0.2 }); else { F.shade({ c: NIGHT, a: mix(0.82 * sm(t0) * (1 - 0.4 * up), 0.95, sip), from: mix(0.12, 0.2, sip), to: mix(-0.42, -0.22, sip), x: true }); F.shade({ c: NIGHT, a: 0.62, from: 0.33, to: 0.5 }); }
      if (stacked) F.shade({ c: NIGHT, a: 0.82, from: 0.33, to: 0.5 });
    } else {
      /* 5. back to the table, laid for whoever comes in */
      F.field({ ...DARK, at: [stacked ? 0 : -0.35, stacked ? 0.25 : 0, 0.7, 0.9] }); vel = 0;
      table(stacked ? 0 : -0.4, stacked ? 0.235 : -0.02, (stacked ? 0.72 : 1.3) * (1 + 0.08 * p4), -0.4 + 1.1 * p4 + 0.5 * t3, 1, px, py); F.shade({ c: NIGHT, a: 0.78, from: 0.32, to: 0.5 }); if (stacked) F.shade({ c: NIGHT, a: 0.9, from: 0.02, to: -0.2 });
    }
  } };
});

/* ---------------------------------------------------------------- the page: the spin, the sizes, menu, order */
const stir = () => { if (window.__kit) window.__kit.F.dirty = true; }, inr2 = (n) => `₹${n.toLocaleString('en-IN')}`, spins = [...document.querySelectorAll('[data-spin]')];
let ac = null; const tock = () => { if (!ac || flags.reduce) return; const n = ac.currentTime, o = ac.createOscillator(), g = ac.createGain(); o.type = 'triangle'; o.frequency.setValueAtTime(1500, n); o.frequency.exponentialRampToValueAtTime(420, n + 0.03); g.gain.setValueAtTime(0.09, n); g.gain.exponentialRampToValueAtTime(0.001, n + 0.05); o.connect(g).connect(ac.destination); o.start(n); o.stop(n + 0.06); };
const rest = SPOT.map((_, i) => i); let bag = [];
function land(i) {
  picked = i; const d = SPOT[i]; document.getElementById('r-name').textContent = d.n; document.getElementById('r-line').textContent = d.line;
  document.getElementById('r-sizes').innerHTML = d.o.map(([l, p, n]) => `<button type="button" data-add data-n="${n || (d.n === 'Al Faham' ? 'Al Faham, normal' : d.n)}"${/^(Beef|Porotta|One)/.test(l) ? '' : ` data-s="${l}"`} data-p="${p}" aria-label="Add ${n || d.n}, ${l}, ${inr2(p)}"><span>${l}</span>${inr2(p)}</button>`).join('');
  ask.hidden = true; ticket.hidden = false; ticket.classList.remove('wait'); heroCopy.classList.add('has'); spins.forEach((b) => { b.disabled = false; }); spins[0].textContent = 'Spin the table'; stir();
}
function go() {
  if (spin) return; try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); ac.resume(); } catch (e) { ac = null; }
  if (!bag.length) bag = rest.filter((i) => i !== picked).sort(() => Math.random() - 0.5); const i = bag.pop(); if (scrollY > 40) scrollTo({ top: 0, behavior: flags.reduce ? 'auto' : 'smooth' });
  if (flags.reduce) { rot = lock(i, rot); zoom = 1; land(i); return; }
  picked = picked < 0 ? -1 : picked; spin = { from: rot, to: lock(i, rot + TAU * 2.6), t: 0, d: 3.9, i }; ticket.classList.add('wait'); spins.forEach((b) => { b.disabled = true; }); spins[0].textContent = 'Turning'; stir();
}
spins.forEach((b) => b.addEventListener('click', go));
function lit(id, i) { const g = document.getElementById(id); if (g._i === i) return; g._i = i; g.querySelectorAll('.sizes button').forEach((b, k) => b.classList.toggle('now', k === i)); }
function setMeal(i) { meal = i; lit('buckets', i); document.getElementById('m-n').textContent = MEAL[i][0]; document.getElementById('m-p').textContent = `pieces, ${inr2(MEAL[i][1])}`; stir(); }
document.querySelectorAll('#buckets .sizes button').forEach((b, i) => b.addEventListener('click', () => setMeal(i)));
orders({ phone: '919495231111', hello: 'Hi Thaza Family Food Park! I would like to order' }); menuFinder();
const open = document.getElementById('open'); if (open) open.textContent = openNow(690, 1410) ? 'Open now, till 11:30 pm' : 'Opens at 11:30 am';

})();
