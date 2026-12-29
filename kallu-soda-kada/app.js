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

/* film: Kallu Soda Kada. One green studio, one light. Scrolling flies the camera through the splash to the goli, then on to the mug. */
const CLIP = {"m":[[1.0115,-0.0025,0.001],[1.0104,-0.0023,0.001],[1.0151,-0.0034,0.0014],[1.0179,-0.0039,0.0014],[1.0206,-0.0045,0.002],[1.0237,-0.0052,0.0024],[1.0235,-0.0052,0.0026],[1.0291,-0.0064,0.0033],[1.033,-0.0072,0.0035],[1.0243,-0.0053,0.0025],[1.031,-0.0067,0.0038],[1.0349,-0.0076,0.0045],[1.0378,-0.0083,0.0047],[1.0209,-0.0046,0.0027],[1.0507,-0.0112,0.0065],[1.0255,-0.0056,0.0038],[1.0273,-0.006,0.0043],[1.092,-0.0205,0.0122],[1.0321,-0.0072,0.0045],[1.0339,-0.0076,0.0045],[1.0371,-0.0083,0.0049],[1.0378,-0.0084,0.0056],[1.0397,-0.0089,0.0058],[1.0403,-0.0092,0.0058],[1.042,-0.0095,0.0064],[1.0431,-0.0099,0.0065],[1.0447,-0.0104,0.0068],[0.9999,0.0,-0.0],[1.0441,-0.0101,0.0065],[1.046,-0.0106,0.007],[1.0435,-0.0099,0.0067],[1.0446,-0.0102,0.0066],[1.0448,-0.0103,0.0072],[1.0445,-0.0103,0.007],[1.0433,-0.01,0.0072],[1.0431,-0.01,0.0074],[1.0396,-0.0092,0.0067],[1.0423,-0.0099,0.0064],[1.0,-0.0,-0.0],[1.0391,-0.0091,0.0068],[1.0383,-0.009,0.0066],[1.0388,-0.0089,0.007],[1.0376,-0.0089,0.0065],[1.0,0.0,-0.0],[1.0754,-0.0179,0.0135],[1.0351,-0.0084,0.0068],[1.0,0.0,-0.0],[1.0335,-0.0078,0.0069],[1.0322,-0.0077,0.0057],[1.0304,-0.0074,0.0053],[1.0295,-0.0071,0.0053],[1.0277,-0.0067,0.0053],[1.0262,-0.0064,0.005],[1.0241,-0.0059,0.0048],[1.0223,-0.0056,0.0043],[1.021,-0.0052,0.0041],[1.0201,-0.0051,0.0038],[1.0182,-0.0045,0.0035],[1.0172,-0.0043,0.0032],[1.0163,-0.0041,0.003],[1.0159,-0.004,0.0032],[1.0147,-0.0038,0.0031],[1.0142,-0.0036,0.0031]],"e":[[[23,56,10],[62,93,48]],[[22,55,10],[61,91,48]],[[22,55,10],[60,90,48]],[[22,55,10],[59,89,47]],[[22,55,10],[57,87,45]],[[22,55,10],[56,85,44]],[[22,55,10],[58,85,47]],[[22,55,10],[58,86,47]],[[24,56,11],[54,85,44]],[[25,57,11],[61,92,47]],[[26,58,11],[58,89,44]],[[28,60,14],[56,87,42]],[[34,65,20],[58,89,44]],[[37,68,22],[66,96,50]],[[38,69,23],[68,99,53]],[[39,71,23],[72,103,56]],[[39,71,23],[75,105,60]],[[41,74,23],[75,106,59]],[[42,75,25],[85,115,69]],[[42,76,26],[84,115,67]],[[42,75,27],[83,115,65]],[[42,74,27],[80,112,60]],[[40,72,26],[83,115,61]],[[39,71,25],[80,113,57]],[[39,72,27],[82,115,59]],[[39,71,27],[84,118,55]],[[40,72,28],[86,120,56]],[[41,73,30],[93,127,54]],[[41,73,30],[93,127,54]],[[42,74,31],[104,136,59]],[[43,74,32],[108,140,61]],[[45,76,33],[100,133,60]],[[46,77,34],[96,129,62]],[[47,79,35],[88,121,61]],[[49,81,37],[81,115,59]],[[49,80,37],[82,116,60]],[[50,82,38],[83,116,60]],[[53,85,42],[84,118,60]],[[54,85,43],[86,120,62]],[[54,85,43],[86,120,61]],[[55,87,45],[89,123,64]],[[57,88,47],[91,125,66]],[[59,90,50],[88,121,64]],[[61,93,52],[90,124,66]],[[61,93,52],[90,124,65]],[[66,97,56],[96,129,71]],[[68,99,58],[92,125,66]],[[68,99,58],[92,125,66]],[[70,101,59],[89,123,64]],[[71,102,60],[87,119,63]],[[70,102,60],[86,118,63]],[[70,102,60],[82,114,61]],[[72,105,62],[81,113,61]],[[75,107,65],[75,107,58]],[[77,109,66],[74,104,59]],[[78,110,67],[66,95,54]],[[80,112,69],[64,93,54]],[[81,113,70],[64,92,55]],[[83,115,73],[63,90,57]],[[84,115,74],[62,88,58]],[[85,117,75],[62,88,58]],[[86,117,76],[60,86,56]],[[87,118,77],[59,85,55]],[[86,117,76],[61,87,58]]]};
/* where the marble is in the clip: frame, x, y, radius (share of the picture's width) */
const GOLI = [[0, 0.719, 0.369, 0.021], [8, 0.719, 0.366, 0.026], [16, 0.722, 0.361, 0.032], [24, 0.714, 0.36, 0.049], [32, 0.71, 0.377, 0.064], [40, 0.708, 0.39, 0.087], [48, 0.698, 0.414, 0.117], [56, 0.69, 0.447, 0.15], [63, 0.6875, 0.463, 0.165]];
const goliAt = (k) => { const x = sat(k) * 63; let i = 0; while (i < GOLI.length - 2 && x > GOLI[i + 1][0]) i++; const a = GOLI[i], b = GOLI[i + 1], f = span(x, a[0], b[0]); return [mix(a[1], b[1], f), mix(a[2], b[2], f), mix(a[3], b[3], f)]; };
const DRINKS = [
  { n: 'Kallu Soda', p: 40, img: 'mug', e: 0x0f2c08, g: 0x7fae2a }, { n: 'Milk Sarbath', p: 40, img: 'sarbath', e: 0x36091a, g: 0xc4536a },
  { n: 'Grape Soda', p: 50, img: 'grape', e: 0x180826, g: 0x6b2f9e }, { n: 'Pineapple Soda', p: 50, img: 'pineapple', e: 0x351903, g: 0xd58712 }, { n: 'Ice Cream Milk', p: 50, img: 'icecream', e: 0x06192e, g: 0x3d8cc0 },
].map((d) => ({ ...d, e: rgb(d.e), g: rgb(d.g) }));
const DEEP = { e: rgb(0x081a04), g: rgb(0x35590f) };
/* the shop's own photos hang one behind the other in the dark: file, caption, x, y, z, height, height on phones, turn */
const PHOTOS = [['p-sign', 'The sign on Ashramam Road', 0, 0.02, 0, 0.28, 0.175, -0.2], ['p-stall', 'The stall, June 2025', 0.02, 0, -1.3, 0.8, 0.7, 0.14], ['p-poster', 'The poster from the move, 2022', -0.02, 0, -2.6, 0.74, 0.6, -0.14], ['p-board', 'The board, June 2026', 0.02, 0, -3.9, 0.8, 0.7, 0.12]];
let press = -1, drink = 0, from = 0, wipe = 1, shown = -1;
const goli = document.getElementById('goli'), cap = document.getElementById('cap'), heroCopy = document.querySelector('.hero-copy');

film((F) => {
  const fly = F.clip('img/fly', 64, CLIP), pic = (n) => F.pic(`img/${n}.webp`, true), mugs = DRINKS.map((d) => pic(`m-${d.img}`)), drops = [1, 2, 3].map((i) => pic(`b-drop${i}`)), lime = pic('b-lime1'), mint = [pic('b-mint1'), pic('b-mint2')], shots = PHOTOS.map(([n]) => pic(n));
  const r = rnd(7), cloud = Array.from({ length: coarse ? 26 : 40 }, () => ({ x: (r() - 0.5) * 2.1, y: r() * 1.5, z: -0.75 + r() * 1.1, s: 0.006 + 0.022 * r() ** 2.4, v: 0.12 + r() * 0.5, d: Math.floor(r() * 3), q: r() * 6.3 }));
  const burst = Array.from({ length: coarse ? 24 : 38 }, () => { const a = r() * 6.28, u = 0.25 + r() * 0.9; return { vx: Math.cos(a) * u, vy: Math.sin(a) * u * 0.8 + 0.5, vz: 0.1 + r() * 1.5, s: 0.006 + 0.02 * r() ** 2, d: Math.floor(r() * 3), w: (r() - 0.5) * 5 }; });

  /* place one moment of the clip: fills the screen, or on phones a tall band with the bottle in the middle */
  function clip(k, dive, alpha, px, py, stacked, big) {
    const [gx, gy, gr] = goliAt(k); let box, fade = null;
    if (stacked) { const h0 = mix(mix(0.58, 0.66, k), 0.88, big), y0 = mix(mix(0.165, 0.172, k), 0.06, big), hA = Math.max(h0, (F.view.w / F.view.h / 2 + 0.01) / (1 - gx) * fly.h / fly.w), h = hA * (1 + dive * 1.5), w = h * fly.w / fly.h; box = { h, w, x: (0.5 - gx) * w, y: y0 - (hA - h0) / 2 + (gy - 0.5) * (h - hA) }; fade = [0, k > 0.6 ? 0.02 : 0.16, 0, 0.2]; }
    else box = F.coverBox(fly, { zoom: 1.012 + dive * 1.5, fx: mix(0.5, gx, dive), fy: mix(0.5, gy, dive), sx: -px * 0.012, sy: py * 0.012 });
    fly.draw(k, (T, o) => F.layer(T, { sharp: true, x: box.x, y: box.y, h: box.h, blur: dive * 0.045, fade, xf: o.xf, a: (o.a ?? 1) * alpha }));
    return { x: box.x + (gx - 0.5) * box.w, y: box.y - (gy - 0.5) * box.h, r: gr * box.w };
  }
  const drop = (d, x, y, z, h, a, rz, world) => F.layer(drops[d], { x, y, z, h, a, rz, world });

  return { first: [fly], hold: [0, 1, 0.5, 0.5, 0.4, 0.5], tick({ t, dt, s, px, py, stacked, view, A }) {
    const [p0, p1, p2, p3, p4, p5] = s.p, [t0, t1, t2, t3, t4] = s.tr, cam = F.cam;
    if (press >= 0) { press += dt; if (press > 4.2) press = -1; F.dirty = true; } if (wipe < 1) { wipe = Math.min(1, wipe + dt / 1.05); F.dirty = true; if (wipe === 1) from = drink; }
    if (t2 < 0.3 && drink) choose(0);
    const hv = 1 - sm(span(p0, 0.14, 0.4)); if (heroCopy._v !== hv) { heroCopy._v = hv; heroCopy.style.opacity = hv; heroCopy.style.visibility = hv < 0.02 ? 'hidden' : ''; }
    /* the clip: scroll moves the camera; pressing the goli throws it back to the splash and lets it creep in again */
    let k = p0 * 0.62 + t0 * 0.27 + p1 * 0.11; const macro = k > 0.42;
    if (press >= 0) k = macro ? mix(k, 0.045, eo(span(press, 0.1, 0.62)) * (1 - eio(span(press, 1.7, 4.1)))) : k + 0.2 * eo(span(press, 0.06, 0.3)) * (1 - eio(span(press, 0.32, 1.5)));
    const dive = sm(span(t1, 0, 0.8)), clipOn = t1 < 0.86, green = DRINKS[0];

    /* the studio behind everything */
    const a = t2 > 0.01 ? DRINKS[from] : green, b = DRINKS[drink], ease = eio(wipe), late = sm(t3), size = stacked ? 0.79 : 1.1, mugX = stacked ? -0.01 : mix(0.42, 0.4, sm(t2)), mugY = stacked ? 0.15 : 0.065, line = mugY - 0.406 * size + 0.095 * size, W = [mugX, mugY - 0.05, ease * 2.4, 0.03 + 0.05 * ease];
    const eF = mix3(a.e, DEEP.e, late), gF = mix3(a.g, DEEP.g, late), eT = mix3(b.e, DEEP.e, late), gT = mix3(b.g, DEEP.g, late), glow = [mix(mix(mugX, stacked ? 0 : 0.36, late), stacked ? 0 : -0.42, sm(t4)), mix(mugY, 0.08, late), stacked ? 0.6 : 0.78, 1];
    const big = sm(span(p0, 0.25, 0.62)) * (1 - sm(span(t0, 0.3, 0.95))) * (press < 0 ? 1 : 0), cy = mix(mix(0.165, 0.172, k), 0.06, big), ch = mix(mix(0.58, 0.66, k), 0.88, big), band = stacked && clipOn ? { top: cy + ch / 2 - (k > 0.6 ? 0.02 : 0.16) * ch, bottom: cy - ch / 2 + 0.2 * ch, soft: 0.06, c1: fly.edge(k, 0), c2: fly.edge(k, 1) } : null;
    const fl = 0.85 * Math.max(sm(span(t1, 0.4, 0.9)) * (1 - late), sm(t4)), floor = fl > 0.01 ? [line, fl] : null;
    F.field(wipe < 1 && t2 > 0 ? { e: eF, g: gF, at: glow, floor, to: { e: eT, g: gT, wipe: W } } : { e: eT, g: gT, at: glow, floor, band });

    /* 1. the splash and the marble */
    const G = clipOn ? clip(k, dive, 1 - sm(span(t1, 0.4, 0.84)), px, py, stacked, big) : null;
    if (stacked && clipOn) { F.shade({ c: DEEP.e, a: 0.92 * (1 - dive), from: mix(-0.08, -0.2, big), to: mix(-0.24, -0.46, big) }); F.shade({ c: DEEP.e, a: 0.6 * sm(span(k, 0.3, 0.5)) * (1 - dive), from: 0.32, to: 0.5 }); } else if (clipOn) F.shade({ c: DEEP.e, a: 0.86 * sm(span(k, 0.6, 0.95)) * (1 - dive), from: -A / 2 + 0.72, to: -A / 2 + 0.34, x: true });
    const hot = G && t1 < 0.05 && (p0 < 0.12 || k > 0.86) && (press < 0 || press > 3.9); goli.classList.toggle('on', !!hot);
    if (hot) { const R = Math.max(24, Math.min(G.r * view.h * 0.97, 300)); goli.style.cssText = `width:${2 * R}px;height:${2 * R}px;transform:translate(${(G.x + A / 2) * view.h - R}px,${(0.5 - G.y) * view.h - R}px)`; goli.classList.toggle('big', R > 60); }
    if (press > 0.05 && press < 2.6 && G) { cam.ap = 0.05; const q = press - 0.05, go = 0.42 * (1 - Math.exp(-q * 3.6)) + q * 0.1; for (const d of burst) { const z = Math.min(0.84, d.vz * go * 0.9); drop(d.d, G.x + d.vx * go, G.y + d.vy * go - 0.3 * q * q, z, d.s * (stacked ? 0.8 : 1), sat(q * 9) * (1 - span(q, 1.9, 2.5)) * (1 - span(z, 0.7, 0.84)), d.w * go, true); } }

    /* 2. the mug, with lime, mint and drops in front of and behind it */
    if (t1 > 0.3 && t4 < 0.02 && t3 < 0.99) {
      const m = eo(span(t1, 0.38, 1)), gone = sm(span(t3, 0, 0.8)), fz = mix(0.4, 0, m) + gone * 0.45; cam.ap = 0.055; cam.x = (p2 - 0.5) * 0.05 * (1 - sm(t2)) - px * 0.02; cam.y = -py * 0.01;
      const pos = { x: mugX + (stacked ? 0 : gone * 0.5), y: mugY + mix(-0.5, 0, m) - (stacked ? gone * 0.2 : 0), z: fz, h: size * mix(0.99, 1.05, p2), a: sm(span(t1, 0.36, 0.56)) * (1 - span(gone, 0.5, 1)) };
      const fall = p2 * 0.9 + t1 * 0.35 + t2 * 0.5, seen = sm(span(t1, 0.4, 0.8)) * (1 - sm(span(t2, 0.35, 1)));
      const bit = (T, x, y, z, h, rz) => F.layer(T, { x: mugX + x * (stacked ? 0.62 : 1), y: mugY + y * (stacked ? 0.7 : 1), z, h: h * (stacked ? 0.66 : 1), rz, a: seen });
      const rain = (front) => { for (const c of cloud) if ((c.z > 0.02) === front) drop(c.d, mugX * 0.7 + c.x * (stacked ? 0.4 : 0.8), ((c.y - fall * c.v + 3) % 1.5) - 0.62, c.z, c.s, seen * 0.95, c.q); };
      rain(false); bit(mint[1], 0.45, 0.42 - fall * 0.24, -0.35, 0.12, 0.4 - fall * 0.9); bit(lime, -0.47, 0.5 - fall * 0.42, -0.22, 0.17, fall * 1.1);
      if (wipe < 1 && from !== drink) { const h = pos.h * (1 - 0.02 * Math.sin(Math.PI * ease)); F.layer(mugs[from], { ...pos, h, wipe: W, side: -1 }); F.layer(mugs[drink], { ...pos, h, wipe: W, side: 1 }); } else F.layer(mugs[drink], pos);
      bit(mint[0], -0.42, 0.24 - fall * 0.5, 0.22, 0.13, -0.5 + fall * 1.4); bit(lime, 0.52, 0.66 - fall * 0.95, 0.32, 0.2, 2.4 + fall * 1.5); rain(true);
      if (stacked) F.shade({ c: mix3(eT, [0, 0, 0], 0.1), a: 0.9, from: -0.12, to: -0.3 });
    }

    /* 3. the shop's own photos: the camera goes from one to the next and the lens follows */
    if (t3 > 0.25 && t4 < 0.98) {
      const v = p4 * 2.999, i = Math.min(2, Math.floor(v)), f = eio(span(v - i, 0.36, 1)), at = i + f, on = sm(span(t3, 0.3, 0.9)) * (1 - sm(span(t4, 0, 0.42))), look = (q) => mix(PHOTOS[i][q], PHOTOS[i + 1][q], f), back = (1 - eo(span(t3, 0.25, 1))) * 0.7, D = stacked ? 1.42 : 1;
      cam.z = look(4) + D + back - sm(t4) * 0.4; cam.focus = look(4); cam.ap = 0.055; cam.x = look(2) - (stacked ? 0 : 0.37 * D) - px * 0.03; cam.y = look(3) - (stacked ? 0.145 * D : 0) - py * 0.02;
      for (let q = 3; q >= 0; q--) { const [, , hx, hy, hz, hd, hm, ry] = PHOTOS[q], ahead = Math.max(0, q - at), gap = cam.z - hz, vis = on * sat((gap - 0.12) / 0.5) * (1 - span(ahead, 1.05, 1.6)), dim = 1 - 0.42 * sat(ahead), o = { world: true, x: hx + (stacked ? 0.3 : 0.62) * sat(ahead), y: hy + (stacked ? 0.5 : 0.66) * sat(ahead), z: hz, h: stacked ? hm : hd, ry: ry * (0.7 + 1.6 * sat(Math.abs(q - at))) };
        F.layer(shots[q], { ...o, x: o.x + 0.012, y: o.y - 0.035, z: hz - 0.02, tint: [0, 0.03, 0, 1], blur: 0.035, a: 0.6 * vis }); F.layer(shots[q], { ...o, a: vis, exp: dim }); }
      if (stacked) F.shade({ c: DEEP.e, a: 0.94 * on, from: -0.13, to: -0.26 }); else F.shade({ c: DEEP.e, a: 0.6 * on, from: -A / 2 + 0.8, to: -A / 2 + 0.2, x: true });
      const now = Math.round(at); if (now !== shown) { shown = now; cap.textContent = PHOTOS[now][1]; }
    }

    /* 4. last orders: one more mug beside the card */
    if (t4 > 0.35) { cam.x = cam.y = 0; cam.z = 1; cam.focus = 0; cam.ap = 0.05; const m = eo(span(t4, 0.35, 1)), vx = stacked ? -0.01 : -0.42; for (const c of cloud) if (c.z < 0) drop(c.d, vx + c.x * (stacked ? 0.3 : 0.5), ((c.y + p5 * c.v * 0.3) % 1.5) - 0.62, c.z, c.s, m * 0.9, c.q); F.layer(mugs[0], { x: vx, y: mugY + mix(-0.4, 0, m), z: mix(0.3, 0, m), h: size, a: sm(span(t4, 0.35, 0.6)) }); }
  } };
});

/* ---------------------------------------------------------------- the page: press, pick, order */
let audio;
function popSound() { // made here with the Web Audio clock: a cork-like tock, two clinks and the fizz
  try {
    audio ??= new (window.AudioContext || window.webkitAudioContext)(); const a = audio, t = a.currentTime + 0.06, out = a.createGain(); out.gain.value = 0.5; out.connect(a.destination);
    const tone = (type, f0, f1, at, len, v) => { const o = a.createOscillator(), g = a.createGain(); o.type = type; o.frequency.setValueAtTime(f0, at); o.frequency.exponentialRampToValueAtTime(f1, at + len); g.gain.setValueAtTime(v, at); g.gain.exponentialRampToValueAtTime(0.001, at + len); o.connect(g).connect(out); o.start(at); o.stop(at + len); };
    tone('sine', 760, 130, t, 0.09, 0.9); tone('triangle', 3100, 2700, t + 0.13, 0.05, 0.25); tone('triangle', 3400, 2900, t + 0.23, 0.04, 0.16);
    const n = a.createBufferSource(), b = a.createBuffer(1, a.sampleRate * 2, a.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (0.7 + 0.3 * Math.sin(i * 0.0021)); n.buffer = b; const f = a.createBiquadFilter(), g = a.createGain(); f.type = 'highpass'; f.frequency.value = 4200; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.4, t + 0.03); g.gain.exponentialRampToValueAtTime(0.001, t + 1.8); n.connect(f).connect(g).connect(out); n.start(t); n.stop(t + 2);
  } catch (e) { /* silent phones stay silent */ }
}
goli.addEventListener('click', () => { if (press >= 0 && press < 3.8) return; popSound(); if (!flags.reduce) { press = 0; if (window.__kit) window.__kit.F.dirty = true; } });
const tabs = [...document.querySelectorAll('[data-drink]')], price = document.getElementById('pick-price'), name = document.getElementById('pick-name'), addBtn = document.getElementById('pick-add');
function choose(i) { if (i === drink) return; from = drink; drink = i; wipe = flags.reduce ? 1 : 0; if (window.__kit) window.__kit.F.dirty = true; const d = DRINKS[i]; tabs.forEach((b, k) => b.setAttribute('aria-pressed', String(k === i))); price.textContent = `₹${d.p}`; name.textContent = d.n; addBtn.dataset.n = d.n; addBtn.dataset.p = d.p; }
tabs.forEach((b, i) => b.addEventListener('click', () => choose(i)));
orders({ phone: '918714255347', hello: 'Hi Kallu Soda Kada! I would like to order' });
const open = document.getElementById('open'); if (open) { const on = openNow(630, 1320); open.textContent = on ? 'Open now, till 10 pm' : 'Opens 10:30 am'; }

})();
