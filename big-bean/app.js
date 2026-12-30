(() => {
'use strict';
/* ui.js: chapters, menu search, the order tray and opening hours. Plain script, shared by all samples. */
/* ---------------------------------------------------------------- the page around it */
let uiOnce;
function pageUI() {
  if (uiOnce) return uiOnce;
  /* the first picture with round corners makes Chrome stop for about 0.1 s: draw one now, unseen, and not in the middle of a scroll */
  const round = [...document.querySelectorAll('main img')].find((e) => getComputedStyle(e).borderRadius !== '0px');
  if (round) { const i = new Image(66, 66); i.alt = ''; i.setAttribute('aria-hidden', 'true'); i.fetchPriority = 'low'; i.src = round.src; i.style.cssText = `position:absolute;left:0;top:0;z-index:-1;width:66px;height:66px;opacity:.01;pointer-events:none;border-radius:${getComputedStyle(round).borderRadius}`; document.body.prepend(i); }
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

/* film: Big Bean Restro Cafe. A dark table and one warm lamp. The burger falls together, the camera steps back, milk goes in, dishes come at you. */
const BOX = [[60, 45, 804, 337], [60, 338, 804, 562], [60, 550, 804, 734], [60, 730, 804, 947], [60, 898, 804, 1189], [60, 1166, 804, 1427]]; // bun, lettuce, tomato, cheese, chicken, base: where each piece sits in the 864 x 1536 picture
const POUR = {"d":{"m":[[0.9999,0.00081,0.00277],[0.9996,0.00077,0.00415],[1.0001,0.00026,0.00404],[1.0002,-0.00025,0.00517],[0.9994,-0.00041,0.00516],[0.9998,0.00067,0.00283],[0.9995,0.00344,0.00245],[1.0,0.00123,0.00115],[0.9999,0.0004,0.00125],[0.9996,0.00031,0.00054],[1.0,0.00044,0.00073],[0.9999,0.00076,0.00173],[0.9999,0.00037,0.00121],[0.9999,0.00048,0.00107],[0.9999,0.00083,0.00107],[0.9999,0.00068,0.00075],[0.9997,0.00055,0.00074],[0.9998,0.0003,0.00066],[1.0005,-0.00035,0.0006],[1.0003,-0.00054,0.00076],[0.9997,-0.00029,0.0008],[0.9997,-0.0002,0.00061],[0.9999,-0.00021,0.00054],[0.9998,-0.00038,0.00084],[1.0,-0.00032,0.00087],[0.9995,3e-05,0.00113],[0.9996,0.00059,0.00144],[0.9997,0.00074,0.00206],[0.9998,0.00072,0.00277],[0.9985,0.00141,0.00577],[0.9993,0.00079,0.00296],[0.9991,0.00089,0.00338],[0.9993,0.00094,0.00436],[0.9991,0.00094,0.00528],[0.9995,0.00066,0.00524],[0.9992,0.00062,0.00555],[0.9989,0.00041,0.00553],[0.9993,0.00037,0.00564],[0.9991,0.00072,0.00578],[0.9993,0.00079,0.00591],[0.9995,0.00055,0.00604],[0.9994,0.00048,0.00909],[0.9995,0.00025,0.00723],[0.9992,0.00023,0.00757],[0.9993,0.00029,0.00833],[0.9991,0.00032,0.0092],[0.9988,0.00042,0.00892],[0.9992,0.00033,0.00893],[0.9993,0.00051,0.0094],[0.9995,0.00054,0.01055],[0.9999,0.00031,0.00884],[0.9996,0.00026,0.00885],[0.9994,8e-05,0.00919],[0.9983,0.0001,0.01549],[0.9995,-0.00014,0.00877],[0.9995,-0.00013,0.00879],[0.9997,0.00023,0.00861]],"p":[[0.69,0.4],[0.6908,0.4028],[0.6915,0.407],[0.6918,0.411],[0.6915,0.4162],[0.691,0.4214],[0.6916,0.4242],[0.695,0.4267],[0.6962,0.4279],[0.6966,0.4291],[0.6968,0.4297],[0.6973,0.4304],[0.698,0.4322],[0.6984,0.4334],[0.6988,0.4345],[0.6996,0.4355],[0.7003,0.4363],[0.7008,0.437],[0.701,0.4377],[0.7008,0.4383],[0.7003,0.439],[0.7,0.4398],[0.6997,0.4405],[0.6995,0.441],[0.699,0.4419],[0.6987,0.4427],[0.6986,0.4439],[0.6992,0.4454],[0.6998,0.4474],[0.7005,0.4502],[0.7016,0.4561],[0.7023,0.459],[0.703,0.4625],[0.7038,0.4668],[0.7045,0.4722],[0.7051,0.4774],[0.7056,0.483],[0.7057,0.4885],[0.706,0.4942],[0.7065,0.5],[0.7071,0.5059],[0.7076,0.5119],[0.7079,0.521],[0.7081,0.5282],[0.7082,0.5358],[0.7083,0.5441],[0.7084,0.5532],[0.7086,0.5621],[0.7088,0.571],[0.7091,0.5803],[0.7096,0.5908],[0.7098,0.5997],[0.71,0.6085],[0.71,0.6176],[0.7097,0.6329],[0.7095,0.6416],[0.7093,0.6503],[0.7094,0.6589]]},"m":{"m":[[0.9999,0.00149,0.00277],[0.9996,0.00135,0.00415],[1.0001,0.00051,0.00404],[1.0002,-0.00042,0.00517],[0.9994,-0.00097,0.00516],[0.9998,0.00119,0.00283],[0.9995,0.00632,0.00245],[1.0,0.00233,0.00115],[0.9999,0.00073,0.00125],[0.9996,0.00048,0.00054],[1.0,0.00085,0.00073],[0.9999,0.0014,0.00173],[0.9999,0.00065,0.00121],[0.9999,0.00087,0.00107],[0.9999,0.00153,0.00107],[0.9999,0.00124,0.00075],[0.9997,0.00095,0.00074],[0.9998,0.00049,0.00066],[1.0005,-0.0005,0.0006],[1.0003,-0.00093,0.00076],[0.9997,-0.00064,0.0008],[0.9997,-0.00048,0.00061],[0.9999,-0.00043,0.00054],[0.9998,-0.00079,0.00084],[1.0,-0.00061,0.00087],[0.9995,-0.0001,0.00113],[0.9996,0.001,0.00144],[0.9997,0.00131,0.00206],[0.9998,0.0013,0.00277],[0.9985,0.00219,0.00577],[0.9993,0.00128,0.00296],[0.9991,0.0014,0.00338],[0.9993,0.00153,0.00436],[0.9991,0.0015,0.00528],[0.9995,0.0011,0.00524],[0.9992,0.00091,0.00555],[0.9989,0.00043,0.00553],[0.9993,0.00048,0.00564],[0.9991,0.00108,0.00578],[0.9993,0.00125,0.00591],[0.9995,0.00089,0.00604],[0.9994,0.00072,0.00909],[0.9995,0.00033,0.00723],[0.9992,0.00019,0.00757],[0.9993,0.00032,0.00833],[0.9991,0.0003,0.0092],[0.9988,0.00042,0.00892],[0.9992,0.00038,0.00893],[0.9993,0.00075,0.0094],[0.9995,0.00087,0.01055],[0.9999,0.00055,0.00884],[0.9996,0.00038,0.00885],[0.9994,-3e-05,0.00919],[0.9983,-0.00033,0.01549],[0.9995,-0.00041,0.00877],[0.9995,-0.0004,0.00879],[0.9997,0.00034,0.00861]],"p":[[0.5477,0.4],[0.5492,0.4028],[0.5505,0.407],[0.551,0.411],[0.5506,0.4162],[0.5496,0.4214],[0.5508,0.4242],[0.5571,0.4267],[0.5594,0.4279],[0.5602,0.4291],[0.5606,0.4297],[0.5615,0.4304],[0.5629,0.4322],[0.5635,0.4334],[0.5644,0.4345],[0.5659,0.4355],[0.5671,0.4363],[0.5681,0.437],[0.5685,0.4377],[0.5681,0.4383],[0.5672,0.439],[0.5665,0.4398],[0.566,0.4405],[0.5656,0.441],[0.5648,0.4419],[0.5641,0.4427],[0.564,0.4439],[0.565,0.4454],[0.5663,0.4474],[0.5676,0.4502],[0.5697,0.4561],[0.5709,0.459],[0.5722,0.4625],[0.5737,0.4668],[0.5752,0.4722],[0.5762,0.4774],[0.5771,0.483],[0.5774,0.4885],[0.5778,0.4942],[0.5788,0.5],[0.58,0.5059],[0.5809,0.5119],[0.5816,0.521],[0.5818,0.5282],[0.582,0.5358],[0.5822,0.5441],[0.5825,0.5532],[0.5828,0.5621],[0.5831,0.571],[0.5838,0.5803],[0.5846,0.5908],[0.5852,0.5997],[0.5855,0.6085],[0.5854,0.6176],[0.585,0.6329],[0.5845,0.6416],[0.5841,0.6503],[0.5844,0.6589]]}}, FILM = 1536 / 896; // the pour film: d the whole picture, m a tall cut for phones (its middle is at 0.665); p: where the middle of the coffee is
const cupAt = (k) => { const P = POUR.d.p, x = sat(k) * (P.length - 1), i = Math.min(P.length - 2, Math.floor(x)); return [0, 1].map((c) => mix(P[i][c], P[i + 1][c], x - i)); };
const LAND = [384, 288, 202, 154, 92, 0], ORDER = [5, 4, 3, 2, 0, 1], RISE = [0.1, 0.03, 0.08, 0.02, 0.06, 0];
const DISH = [{ n: 'Cappuccino', p: 179 }, { n: 'Boss Signature Burger', p: 419 }, { n: 'Loaded Fries', p: 479 }, { n: 'Curacao Blue Mocktail', p: 249 }, { n: 'Big Bean Signature Falooda', p: 319 }];
const DARK = { e: rgb(0x0c0806), g: rgb(0x4a2c17) }, NIGHT = rgb(0x0c0806);
let want = 0, sel = 0, eat = -1, was = 0, rest = 1;
const heroCopy = document.querySelector('.hero-copy');
const land = (x) => { x = sat(x); return 1 - Math.pow(1 - x, 3) * Math.cos(x * 5.2); }; // comes down, gives a little, settles

film((F) => {
  const L = BOX.map((_, i) => F.pic(`img/l-${i}.webp`)), pic = (n) => F.pic(`img/${n}.webp`, true), beans = [0, 1, 2, 3, 4, 5].map((i) => pic(`b-${i}`)), falooda = pic('falooda'), blue = pic('curacao'), dish = DISH.map((_, i) => pic(`d-${i}`)), front = pic('front');
  const reels = {}, slim = () => (isStacked() && F.view.w / F.view.h < 0.58 ? 'm' : 'd'), reel = (m) => (reels[m] ||= F.clip(m === 'm' ? 'img/pourm' : 'img/pour', 58, { ...POUR[m], cap: coarse ? 14 : 28 }));
  const r = rnd(11), rain = Array.from({ length: coarse ? 12 : 18 }, (_, k) => ({ x: (((k * 0.618) % 1) - 0.5) * 1.9, y: 0.62 + r() * 1.1, z: k % 3 ? -0.15 + r() * 0.3 : 0.35 + r() * 0.35, s: k % 3 ? 0.06 + r() * 0.04 : 0.15 + r() * 0.08, v: 2.1 + r() * 0.8, i: k % 6, q: r() * 6.3, w: (r() - 0.5) * 7 }));

  /* the burger: x, y = the middle of what you see, u = screen heights per picture pixel, f(i) = 0 floating, 1 landed */
  function burger(x, y, u, f, a = 1, z = 0) {
    const top = BOX[0][1] + LAND[0] * f(0), mid = (top + BOX[5][3]) / 2;
    for (const i of ORDER) { const [x0, y0, x1, y1] = BOX[i], k = f(i), o = { x: x + ((x0 + x1) / 2 - 432) * u, y: y - ((y0 + y1) / 2 + LAND[i] * k - mid) * u, h: (y1 - y0) * u, z: z + RISE[i] * (1 - sat(k)), a };
      if (i < 5 && k > 0.4) F.layer(L[i], { ...o, y: o.y - 34 * u, tint: [0.05, 0.015, 0, 1], blur: 20 * u, a: 0.62 * sm(span(k, 0.4, 0.95)) * a }); F.layer(L[i], o); }
  }

  return { first: L, hold: [0, 0.3, 0.5, 0.5, 0.5], tick({ dt, s, px, py, stacked, view, A }) {
    const [p0, p1, p2, p3, p4] = s.p, [t0, t1, t2, t3] = s.tr, cam = F.cam; cam.x = -px * 0.03; cam.y = -py * 0.015; cam.ap = 0.05;
    if (Math.abs(want - sel) > 0.002) { sel += (want - sel) * (1 - Math.exp(-dt * 6.5)); F.dirty = true; } else sel = want; if (flags.reduce) sel = want;
    if (eat >= 0) { eat += dt; F.dirty = true; if (eat > 1.5) eat = -1; }
    const hv = 1 - sm(span(p0, 0.2, 0.46)); if (heroCopy._v !== hv) { heroCopy._v = hv; heroCopy.style.opacity = hv; heroCopy.style.visibility = hv < 0.02 ? 'hidden' : ''; }

    if (t3 < 0.5) {
      const X = stacked ? 0 : 0.42, back = eio(span(t0, 0, 1)), table = 1 - sm(span(t1, 0.1, 0.6));
      F.field({ e: DARK.e, g: DARK.g, at: [mix(X, stacked ? 0 : 0.4, back), stacked ? 0.16 : 0.02, stacked ? 0.42 : 0.62, 0.95 * table] });

      /* 1. the pieces come down one after the other, then the camera steps back to the rest of the table */
      if (t1 < 0.62) {
        const f0 = stacked ? 0.13 : 0, f = (i) => mix(f0, 1, land(span(p0, 0.1 + 0.085 * (4 - Math.min(i, 4)), 0.42 + 0.085 * (4 - Math.min(i, 4))))) - 0.05 * bump(p0, 0, 0.08, 0.1, 0.2) * (4.5 - i) / 4.5, down = sm(span(p0, 0.46, 0.84));
        const far = sm(span(t0, 0.35, 0.95)) * table, focus = sm(span(p1, 0.5, 0.85)), dolly = (p1 - 0.4) * 0.09; cam.x += dolly * (1 - sm(span(t1, 0, 0.45))); cam.focus = mix(0, -0.36, focus * (t0 >= 1 ? 1 : 0));
        if (far > 0.01) { const o = { blend: 'screen', a: far, exp: mix(0.72, 1.05, focus), z: -0.36 + (1 - far) * 0.2 };
          if (stacked) { F.layer(falooda, { ...o, x: -0.058, y: 0.19, h: 0.46, fade: [0.12, 0.1, 0.2, 0.16] }); F.layer(blue, { ...o, x: 0.135, y: 0.195, h: 0.5, fade: [0.12, 0.06, 0.1, 0.2] }); }
          else { F.layer(falooda, { ...o, x: 0.17, y: 0.015, h: 0.8, fade: [0.12, 0.1, 0.2, 0.14] }); F.layer(blue, { ...o, x: 0.69, y: 0.005, h: 0.87, fade: [0.14, 0.05, 0.1, 0.16] }); } }
        const uA = stacked ? 0.475 / 1332 : 0.82 / 1382, uB = stacked ? 0.5 / 998 : 0.8 / 998, uC = stacked ? 0.27 / 998 : 0.45 / 998, u = mix(mix(uA, uB, down), uC, back) * (1 + 0.5 * sm(t1));
        burger(mix(X, stacked ? 0.0 : 0.43, back), mix(mix(stacked ? 0.183 : -0.035, stacked ? 0.15 : -0.03, down), stacked ? 0.045 : -0.18, back), u, f, table);
      }

      /* 2. milk last, slowly: scrolling pours it, lifts the jug away and leaves the cup steaming; at rest it settles on one whole frame, so it stays sharp */
      const m = slim(); if (p0 > 0.02 && !reels[m]) { reel(m); F.wake(); } // the film loads with the first scroll, never before the first picture
      const on = sm(span(t1, 0.35, 0.95)) * (1 - sm(span(t2, 0.1, 0.6)));
      if (on > 0.003 && reels[m]) {
        const c = reels[m].ok ? m : Object.keys(reels).find((q) => reels[q].ok) || m; // after turning a tablet the other cut stays until the new one is here
        const at = 57 * (0.06 * sm(span(t1, 0.5, 1)) + 0.84 * p2 + 0.1 * span(t2, 0, 0.6)); rest = Math.abs(at - was) > 0.004 && !flags.reduce ? Math.max(0, rest - dt * 9) : Math.min(1, rest + dt * 3.5); was = at; if (rest < 1) F.dirty = true;
        const k = mix(at, Math.round(at), sm(rest)) / 57, sink = cupAt(k)[1] - cupAt(0)[1]; let look; cam.focus = 0; cam.ap = 0.06; // the camera rises, so the cup sinks in the picture: go half the way with it
        if (stacked) { const h = Math.max(0.7, A / FILM * 1.02) * (1 + 0.07 * p2), w = h * FILM, lim = (w - A) / 2; look = { x: Math.max(-lim, Math.min(lim, (0.5 - 0.655) * w)) + (c === 'm' ? 0.165 * w : 0), y: 0.52 - 0.35 * h / 0.7 + 0.5 * sink * h, h, fade: [0, 0.03, 0, 0.24] }; }
        else look = F.coverBox({ w: 1536, h: 896 }, { zoom: 1.05 + 0.06 * p2, fx: 0.62, fy: mix(0.5, 1, sm(k)), sx: -px * 0.012 });
        reels[c].draw(k, (T, o) => F.layer(T, { sharp: true, ...look, xf: o.xf, a: (o.a ?? 1) * on }));
      }

      /* the beans come down while one picture goes over into the next */
      if (t1 > 0.02 && t1 < 0.98 && !flags.reduce) { cam.ap = 0.06; for (const b of rain) { const y = b.y - t1 * b.v; if (y > -0.62 && y < 0.62) F.layer(beans[b.i], { x: b.x * (stacked ? 0.27 : 1), y, z: b.z, h: b.s * (stacked ? 0.6 : 1), rz: b.q + t1 * b.w, ry: t1 * b.w * 0.6, exp: 1.15 }); } }

      /* 3. feed the giant: five dishes in a row in the dark, the chosen one in focus; adding it sends it into the lens */
      const deck = sm(span(t2, 0.4, 1));
      if (deck > 0.003) {
        cam.focus = 0; cam.ap = 0.07; const H = stacked ? Math.max(0.69, A / 0.75 * 1.02) : 1.12, W = H * 0.75, cx = stacked ? 0 : A / 2 - W / 2 + 0.01, cy = stacked ? 0.52 - H / 2 : 0, bite = eat >= 0 ? eio(span(eat, 0, 0.62)) : 0, again = eat >= 0 ? eo(span(eat, 0.7, 1.5)) : 1, soft = stacked ? [0, 0, 0, 0.26] : [0.42, 0, 0, 0];
        const row = DISH.map((_, i) => i).sort((a, b) => Math.abs(b - sel) - Math.abs(a - sel));
        for (const i of row) { const o = i - sel, d = Math.abs(o), me = i === want && eat >= 0; if (d > 1.02) continue;
          const q = { x: cx + (o > 0 ? o * W * 0.9 : o * W * 0.25), y: cy, z: -0.5 * d - (1 - deck) * 0.7 - (me && eat > 0.62 ? (1 - again) * 0.8 : 0), h: H * (1 + 0.06 * p3), a: deck * (1 - sm(span(d, o > 0 ? 0.55 : 0.1, o > 0 ? 1 : 0.8))), fade: soft, exp: 0.98 - 0.25 * Math.min(1, d) };
          if (me && eat < 0.62) { const g = bite; F.layer(dish[i], { ...q, x: mix(q.x, cx * 0.3, g), y: mix(cy, 0, g), h: H * (1 + 3.2 * g * g), blur: 0.09 * g * g, a: q.a * (1 - span(g, 0.72, 1)) }); }
          else { if (me) q.a *= again; F.layer(dish[i], q); } }
      }
      if (!stacked) F.shade({ c: NIGHT, a: Math.max(0.6 * Math.max(sm(t0), deck), 0.82 * on), from: 0.3, to: 0.5 }); else F.shade({ c: NIGHT, a: 0.5 * Math.max(on, deck), from: 0.36, to: 0.5 });
      if (stacked) F.shade({ c: NIGHT, a: 0.95, from: -0.1, to: -0.27 }); else F.shade({ c: NIGHT, a: 0.72 * Math.max(sm(t0) * (1 - 0.35 * on), deck), from: -A / 2 + 1.0, to: -A / 2 + 0.3, x: true });
    } else {
      /* 4. the building that grew grass */
      F.field({ e: NIGHT, g: NIGHT }); const k = sm(span(t3, 0.8, 1));
      if (stacked) { const h0 = Math.max(0.6, A * 1.04), h = h0 * (1 + 0.05 * p4); F.layer(front, { sharp: true, x: 0, y: 0.53 - h0 / 2, h, fade: [0, 0, 0, 0.3] }); } else F.cover(front, { zoom: 1.02 + 0.05 * (k * 0.5 + p4 * 0.5), fx: 0.5, fy: 0.42, sx: -px * 0.012 });
      if (stacked) F.shade({ c: NIGHT, a: 0.6, from: 0.28, to: 0.5 }); else { F.shade({ c: NIGHT, a: 0.55, from: 0.2, to: 0.5 }); F.shade({ c: NIGHT, a: 0.75, from: -0.05, to: -0.5 }); }
    }
  } };
});

/* ---------------------------------------------------------------- the page: dishes, menu, order */
const pills = [...document.querySelectorAll('[data-dish]')], dName = document.getElementById('d-name'), dPrice = document.getElementById('d-price'), dAdd = document.getElementById('d-add'), stir = () => { if (window.__kit) window.__kit.F.dirty = true; };
function choose(i) { want = i; eat = -1; stir(); const d = DISH[i]; pills.forEach((b, k) => b.setAttribute('aria-pressed', String(k === i))); const b = pills[i], row = b.parentElement; row.scrollTo({ left: b.offsetLeft - row.offsetLeft - (row.clientWidth - b.offsetWidth) / 2, behavior: flags.reduce ? 'auto' : 'smooth' }); dName.textContent = d.n; dPrice.textContent = `₹${d.p}`; dAdd.dataset.n = d.n; dAdd.dataset.p = d.p; }
pills.forEach((b, i) => b.addEventListener('click', () => choose(i)));
dAdd.addEventListener('click', () => { if (!flags.reduce) { sel = want; eat = 0; stir(); } });
orders({ phone: '919645206040', hello: 'Hi Big Bean! I would like to order', note: '(prices from Google Maps, please confirm)' }); menuFinder();
const open = document.getElementById('open'); if (open) open.textContent = openNow(630, 1350) ? 'Open now, till 10:30 pm' : 'Opens 10:30 am';

})();
