// =====================================================================
//  ANDIȘURONNO · The Collection: page logic
//  splash · slide between bottles · inspect (turn + zoom) · dock · cards · phone tilt
// =====================================================================
import { createCollection } from './collection-scene.js';
import { VARIANTS } from './variants.js';

const $ = s => document.querySelector(s);
const root = document.documentElement;
const stage = $('#stage');
const haptic = () => navigator.vibrate?.(8); // Android only; iPhones ignore this

// ---------------------------------------------------------------------
// Splash: the grey logo fills with white as the bottles load
// ---------------------------------------------------------------------
const splash = $('#splash'), splashLogo = $('.splash-logo');
let progress = 0, shown = 0;
function splashTick() {
  shown += (progress - shown) * .08;
  if (progress >= 1 && shown > .985) shown = 1;
  splashLogo.style.setProperty('--p', (shown * 100).toFixed(1) + '%');
  splashLogo.style.setProperty('--glow', shown);
  splash.setAttribute('aria-valuenow', Math.round(shown * 100));
  if (shown < 1) requestAnimationFrame(splashTick);
  else setTimeout(() => { splash.classList.add('done'); stage.classList.add('active'); }, 450);
}
requestAnimationFrame(splashTick);

// ---------------------------------------------------------------------
// The 3D bottles
// ---------------------------------------------------------------------
let scene;
try {
  scene = createCollection($('#scene'), VARIANTS, p => { progress = Math.max(progress, p); });
  scene.ready.catch(err => { console.error(err); progress = 1; });
} catch (err) {
  // no WebGL: the page still works, just without bottles
  console.error(err); progress = 1;
  let i = 0;
  scene = new Proxy({}, { get: (_, k) => k === 'index' ? i : k === 'setIndex' ? v => { i = v; } : k === 'hit' ? () => -1 : k === 'slotPixels' ? () => 200 : () => 1 });
}

// ---------------------------------------------------------------------
// Which bottle is in the middle
// ---------------------------------------------------------------------
const pager = $('#pager');
const pagerDots = VARIANTS.map((v, i) => {
  const b = document.createElement('button');
  b.type = 'button'; b.setAttribute('aria-label', `Bottle ${i + 1}: ${v.name}`);
  b.addEventListener('click', () => select(i));
  pager.appendChild(b);
  return b;
});

function select(i) {
  i = Math.max(0, Math.min(VARIANTS.length - 1, i));
  const changed = i !== scene.index;
  scene.setIndex(i);
  const v = VARIANTS[i];
  $('#variantName').textContent = v.name;
  $('#variantSub').textContent = v.sub;
  pagerDots.forEach((d, k) => d.setAttribute('aria-current', k === i ? 'true' : 'false'));
  $('#prev').disabled = i === 0;
  $('#next').disabled = i === VARIANTS.length - 1;
  // the cards always show the bottle in the middle
  document.querySelectorAll('[data-field="name"]').forEach(el => { el.textContent = v.name; });
  document.querySelectorAll('[data-field="title"]').forEach(el => { el.textContent = v.title; });
  $('#infoText').innerHTML = '';
  for (const p of v.info) { const el = document.createElement('p'); el.textContent = p; $('#infoText').appendChild(el); }
  $('#orderLink').href = v.buy;
  showCollab(v.collab);
  // the page colours follow the bottle's theme (the 3D backdrop fades by itself)
  for (const t of new Set(VARIANTS.map(x => x.theme))) if (t.css) root.classList.toggle(t.css, t === v.theme);
  root.style.setProperty('--edge', v.theme.edge);
  document.querySelector('meta[name="theme-color"]').content = v.theme.edge;
  if (changed) {
    const box = $('#variant');
    box.classList.remove('swap'); void box.offsetWidth; box.classList.add('swap');
    haptic();
  }
}
// collab header: "Andișuronno × partner". Uses the partner's logo file if it's there, else its name in metal letters.
const collabLogo = $('#collabLogo'), collabPartner = $('#collabPartner');
collabLogo.addEventListener('load', () => collabPartner.classList.remove('no-logo'));
collabLogo.addEventListener('error', () => collabPartner.classList.add('no-logo'));
function showCollab(c) {
  $('#brand').classList.toggle('is-collab', !!c);
  $('#brand .collab').setAttribute('aria-hidden', c ? 'false' : 'true');
  $('#brand .brand-main').setAttribute('aria-hidden', c ? 'true' : 'false');
  // only the header you can see takes taps (they lie on top of each other)
  $('#brand .collab').inert = !c; $('#brand .brand-main').inert = !!c;
  if (!c) return;
  if (!c.logo) { collabPartner.classList.add('no-logo'); collabLogo.removeAttribute('src'); }   // no logo at all: the name
  else if (collabLogo.getAttribute('src') !== c.logo) { collabPartner.classList.add('no-logo'); collabLogo.src = c.logo; }
  collabLogo.alt = c.alt;
  $('#collabText').textContent = c.text;
  $('#collabKicker').textContent = c.kicker || '';
}

select(0);
$('#prev').addEventListener('click', () => select(scene.index - 1));
$('#next').addEventListener('click', () => select(scene.index + 1));

// ---------------------------------------------------------------------
// Modes: browse · sheet (a card is open) · inspect (one bottle up close)
// ---------------------------------------------------------------------
let mode = 'browse', openSheet = null;
function setMode(m) {
  mode = m;
  scene.setMode(m);
  stage.classList.toggle('has-sheet', m === 'sheet');
  stage.classList.toggle('inspecting', m === 'inspect');
}
function showSheet(name) {
  if (openSheet && openSheet.id !== 'sheet-' + name) hideSheet(true);
  const el = $('#sheet-' + name);
  openSheet = el;
  el.hidden = false; el.scrollTop = 0;
  requestAnimationFrame(() => el.classList.add('show'));
  setMode('sheet'); haptic();
}
function hideSheet(instant) {
  const el = openSheet; if (!el) return;
  openSheet = null;
  el.classList.remove('show');
  if (instant) el.hidden = true; else setTimeout(() => { if (openSheet !== el) el.hidden = true; }, 400);
  if (mode === 'sheet') setMode('browse');
}
document.querySelectorAll('[data-close]').forEach(b => b.addEventListener('click', () => hideSheet()));

function inspect() { hideSheet(true); setMode('inspect'); haptic(); }
function closeInspect() { setMode('browse'); }
$('#inspectClose').addEventListener('click', closeInspect);

addEventListener('keydown', e => {
  if (e.key === 'Escape') { if (mode === 'inspect') closeInspect(); else hideSheet(); }
  if (mode === 'inspect') return;
  if (e.key === 'ArrowLeft') select(scene.index - 1);
  if (e.key === 'ArrowRight') select(scene.index + 1);
});

// ---------------------------------------------------------------------
// Touch & mouse on the stage
//   browse / card open: swipe sideways = next bottle, tap a bottle = look at it up close
//   inspect: one finger turns it, two fingers zoom + slide, double-tap zooms in/out
// ---------------------------------------------------------------------
const touch = $('#touch');
const pts = new Map();           // fingers currently down
let g = null;                    // the gesture going on
let lastTap = { t: 0, x: 0, y: 0 };

const spread = () => { const [a, b] = [...pts.values()]; return Math.hypot(a.x - b.x, a.y - b.y); };
const middle = () => { const [a, b] = [...pts.values()]; return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }; };

touch.addEventListener('pointerdown', e => {
  touch.setPointerCapture?.(e.pointerId);
  pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (pts.size === 1) {
    g = { kind: null, x0: e.clientX, y0: e.clientY, t0: performance.now(), lx: e.clientX, ly: e.clientY, lt: performance.now(), vx: 0 };
  } else if (pts.size === 2 && mode === 'inspect') {
    if (g?.kind === 'rotate') scene.rotateEnd();
    g = { kind: 'pinch', d: spread(), m: middle() };
  }
});

touch.addEventListener('pointermove', e => {
  if (!pts.has(e.pointerId)) return;
  pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (!g) return;
  if (g.kind === 'pinch') {
    if (pts.size < 2) return;
    const d = spread(), m = middle();
    scene.zoomBy(d / g.d);
    scene.pan(m.x - g.m.x, m.y - g.m.y);
    g.d = d; g.m = m;
    return;
  }
  const dx = e.clientX - g.x0, dy = e.clientY - g.y0;
  if (!g.kind && Math.hypot(dx, dy) > 7) {
    if (mode === 'inspect') { g.kind = 'rotate'; scene.rotateStart(); }
    else g.kind = 'slide';
  }
  const now = performance.now(), dtSec = (now - g.lt) / 1000;
  if (g.kind === 'rotate') {
    scene.rotate(e.clientX - g.lx, e.clientY - g.ly, dtSec);
  } else if (g.kind === 'slide') {
    // at the first and last bottle the row resists, like iOS
    let off = dx;
    const i = scene.index;
    if ((i === 0 && off > 0) || (i === VARIANTS.length - 1 && off < 0)) off *= .35;
    scene.dragRow(off);
    if (dtSec > 0) g.vx = (e.clientX - g.lx) / (now - g.lt);
  }
  g.lx = e.clientX; g.ly = e.clientY; g.lt = now;
});

function pointerEnd(e, cancelled) {
  if (!pts.has(e.pointerId)) return;
  pts.delete(e.pointerId);
  if (!g) return;
  if (g.kind === 'pinch') {
    // one finger stays down after a pinch: let it turn the bottle again from where it is
    if (pts.size === 1) { const [p] = [...pts.values()]; g = { kind: null, x0: p.x, y0: p.y, t0: performance.now(), lx: p.x, ly: p.y, lt: performance.now(), vx: 0, afterPinch: true }; }
    else g = null;
    return;
  }
  if (pts.size > 0) return;
  const dx = e.clientX - g.x0;
  if (g.kind === 'rotate') scene.rotateEnd();
  else if (g.kind === 'slide') {
    scene.dragRow(null);
    const slot = scene.slotPixels();
    const flick = Math.abs(g.vx) > .45 ? -Math.sign(g.vx) : 0;
    const step = Math.abs(dx) > slot * .3 ? -Math.sign(dx) : flick;
    // a long drag can skip more than one bottle
    const skip = Math.max(Math.abs(step), Math.round(Math.abs(dx) / slot)) * Math.sign(step || 0);
    if (!cancelled) select(scene.index + skip);
  } else if (!g.kind && !cancelled && !g.afterPinch) tap(e.clientX, e.clientY);
  g = null;
}
touch.addEventListener('pointerup', e => pointerEnd(e, false));
touch.addEventListener('pointercancel', e => pointerEnd(e, true));

function tap(x, y) {
  const now = performance.now();
  const double = now - lastTap.t < 320 && Math.hypot(x - lastTap.x, y - lastTap.y) < 40;
  lastTap = double ? { t: 0, x, y } : { t: now, x, y };
  if (mode === 'inspect') {
    if (double) scene.setZoom(scene.zoom > 1.3 ? 1 : 2.2);
    return;
  }
  const hit = scene.hit(x, y);
  if (hit === scene.index) inspect();
  else if (hit >= 0) select(hit);
  else if (mode === 'sheet') hideSheet();
}

// mouse wheel / trackpad pinch zooms while inspecting
touch.addEventListener('wheel', e => {
  if (mode !== 'inspect') return;
  e.preventDefault();
  scene.zoomBy(Math.exp(-e.deltaY * (e.ctrlKey ? .01 : .0015)));
}, { passive: false });
// iPhone Safari: stop the page itself from zooming on pinch / double-tap
for (const ev of ['gesturestart', 'gesturechange', 'gestureend']) document.addEventListener(ev, e => e.preventDefault());

// ---------------------------------------------------------------------
// Dock: Bottle / Buy / Info, the same switcher as the main site
// ---------------------------------------------------------------------
const ICONS = {
  bottle: '<svg class="ico ico-bottle" viewBox="-26 -3 97 97"><path d="M10.5,1q0,-1 1,-1h22q1,0 1,1v9q0,1 -1,1h-4.5v9q0,4 4,4.5h7.5q4.5,0 4.5,4.5v59q0,3 -3,3h-39q-3,0 -3,-3v-59q0,-4.5 4.5,-4.5h7.5q4,-0.5 4,-4.5v-9h-4.5q-1,0 -1,-1z"/></svg>',
  buy: '<svg class="ico" viewBox="0 0 24 24"><path d="M5 8h14l-1 11.5a1.5 1.5 0 0 1-1.5 1.5h-9A1.5 1.5 0 0 1 6 19.5z"/><path d="M9 10V7a3 3 0 0 1 6 0v3"/></svg>',
  info: '<svg class="ico" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9.5"/><path d="M12 11v6"/><circle cx="12" cy="7.6" r=".6" fill="#fff"/></svg>'
};
const DOCK = [
  { id: 'bottle', label: 'Bottle', open: inspect },
  { id: 'buy', label: 'Buy', open: () => showSheet('buy') },
  { id: 'info', label: 'Info', open: () => showSheet('info') }
];
const dock = $('#dock');
let active = 1;
const dockEls = DOCK.map((d, i) => {
  const b = document.createElement('button');
  b.type = 'button'; b.className = 'dock-item glass press';
  b.innerHTML = ICONS[d.id] + `<span class="lbl">${d.label}</span>`;
  b.setAttribute('aria-label', d.label);
  // tap a circle: it slides to the middle and becomes the pill. Tap the pill: do it.
  b.addEventListener('click', () => { if (i === active) d.open(); else setActive(i); });
  dock.appendChild(b);
  return b;
});
function layoutDock() {
  const vw = Math.min(innerWidth, innerHeight * .56) / 100;
  const pillW = 42 * vw, pillH = Math.max(64, 14 * vw), c1 = Math.max(52, 10.5 * vw), c2 = Math.max(36, 6.2 * vw), gap = 4 * vw;
  dockEls.forEach((el, i) => {
    const off = i - active, a = Math.abs(off);
    const w = a === 0 ? pillW : a === 1 ? c1 : c2;
    let x = 0;
    if (a >= 1) x = Math.sign(off) * (pillW / 2 + gap + c1 / 2);
    if (a >= 2) x += Math.sign(off) * (c1 / 2 + gap * .7 + c2 / 2);
    el.style.setProperty('--w', w + 'px');
    el.style.setProperty('--h', (a === 0 ? pillH : w) + 'px');
    el.style.setProperty('--x', x + 'px');
    el.classList.toggle('is-active', a === 0);
    el.classList.toggle('is-far', a >= 2);
    el.style.zIndex = 3 - a;
    el.setAttribute('aria-current', a === 0 ? 'true' : 'false');
  });
}
function setActive(i) { active = Math.max(0, Math.min(DOCK.length - 1, i)); layoutDock(); haptic(); }
layoutDock(); addEventListener('resize', layoutDock);
document.querySelectorAll('.btn-pill, .icon-btn').forEach(b => b.classList.add('press'));

// ---------------------------------------------------------------------
// Phone tilt (gyroscope), same as the main site. iPhone asks permission on the first tap.
// ---------------------------------------------------------------------
let base = null;
function onOrient(e) {
  if (e.beta == null) return;
  if (!base) base = { b: e.beta, g: e.gamma };
  // slowly re-centre, so however the phone is held counts as "level"
  base.b += (e.beta - base.b) * .004; base.g += (e.gamma - base.g) * .004;
  setTilt((e.beta - base.b) / 22, (e.gamma - base.g) / 22);
}
function setTilt(x, y) {
  x = Math.max(-1, Math.min(1, x)); y = Math.max(-1, Math.min(1, y));
  scene.setTilt(x, y);
  root.style.setProperty('--tx', x.toFixed(3));
  root.style.setProperty('--ty', y.toFixed(3));
}
let askedMotion = false, asking = false;
function askMotion(e) {
  if (e?.target?.closest?.('.logo-link')) return; // that tap leaves for the main site, which asks by itself
  if (askedMotion || asking) return;
  const DOE = window.DeviceOrientationEvent;
  if (DOE && typeof DOE.requestPermission === 'function') {
    asking = true;
    DOE.requestPermission()
      .then(s => { askedMotion = true; if (s === 'granted') addEventListener('deviceorientation', onOrient); })
      .catch(() => {})                       // not a real tap: try again next time
      .finally(() => { asking = false; });
  } else { askedMotion = true; if (DOE) addEventListener('deviceorientation', onOrient); }
}
addEventListener('touchend', askMotion, { passive: true });
addEventListener('click', askMotion);
// on a computer, the mouse stands in for the tilt
addEventListener('pointermove', e => {
  if (e.pointerType !== 'mouse') return;
  setTilt((e.clientY / innerHeight - .5) * 1.2, (e.clientX / innerWidth - .5) * 1.2);
});
