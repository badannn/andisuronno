// =====================================================================
//  ANDIȘURONNO: site logic
//  splash · page switching · dock · phone tilt · reviews · buy · hotspots
// =====================================================================
import { createBottle } from './bottle.js';
import { HOTSPOTS } from './hotspots.js';

const $ = s => document.querySelector(s);
const root = document.documentElement;

// ---------------------------------------------------------------------
// Splash: the grey logo fills with white as things load
// ---------------------------------------------------------------------
const splash = $('#splash'), splashLogo = $('.splash-logo');
let progBottle = 0, progOther = 0, shown = 0, splashDone = false;
const target = () => progBottle * .85 + progOther * .15;

function splashTick() {
  // ease the fill toward the real progress so it never jumps
  shown += (target() - shown) * .08;
  if (target() >= 1 && shown > .985) shown = 1;
  splashLogo.style.setProperty('--p', (shown * 100).toFixed(1) + '%');
  splashLogo.style.setProperty('--glow', shown);
  splash.setAttribute('aria-valuenow', Math.round(shown * 100));
  if (shown < 1) requestAnimationFrame(splashTick);
  else setTimeout(finishSplash, 450);
}
requestAnimationFrame(splashTick);

function finishSplash() {
  splashDone = true;
  splash.classList.add('done');
  route();
}

// ---------------------------------------------------------------------
// The 3D bottle
// ---------------------------------------------------------------------
let bottle;
try {
  bottle = createBottle($('#scene'), p => { progBottle = p; });
  bottle.ready.catch(err => { console.error(err); progBottle = 1; });
} catch (err) {
  // no WebGL: the site still works, just without the bottle
  console.error(err); progBottle = 1;
  bottle = new Proxy({}, { get: () => () => false });
}

// once the 3D is ready, the HTML "PRICELESS" turns invisible and the 3D one (behind the bottle) takes over
bottle.ready?.then?.(() => root.classList.add('has-3d'));
function sendTitle() {
  if (current !== 'buy') return;
  const r = $('.price-title').getBoundingClientRect();
  bottle.setTitleRect({ x: r.left, y: r.top, w: r.width, h: r.height });
}
addEventListener('resize', () => setTimeout(sendTitle, 100));

// other things we wait for: fonts + reviews
Promise.allSettled([document.fonts.ready, loadReviews()]).then(() => { progOther = 1; });

// ---------------------------------------------------------------------
// Pages. The address bar hash decides the page: #buy, #bottle, #about…
// ---------------------------------------------------------------------
const views = [...document.querySelectorAll('.view')];
let current = null;

function show(name) {
  if (!splashDone) return;
  const el = views.find(v => v.dataset.view === name) || views[0];
  name = el.dataset.view;
  if (name !== 'bottle') closeInfo(true);
  if (name !== 'home') bottle.closeCap();
  for (const v of views) {
    if (v === el) { v.hidden = false; requestAnimationFrame(() => v.classList.add('active')); }
    else if (!v.hidden) { v.classList.remove('active'); setTimeout(() => { if (!v.classList.contains('active')) v.hidden = true; }, 600); }
  }
  current = name;
  bottle.setPose(name === 'home' && inReviews ? 'reviews' : name);
  if (name === 'buy') { sendTitle(); setTimeout(sendTitle, 750); }
  if (name === 'surprise') startConfetti(); else stopConfetti();
}

function route() {
  const h = location.hash.replace('#', '') || 'home';
  if (h === 'reviews') { show('home'); setTimeout(() => $('#reviews').scrollIntoView({ behavior: 'smooth' }), 400); return; }
  show(h);
}
addEventListener('hashchange', route);
const go = name => { if (location.hash === '#' + name) route(); else location.hash = name; };

// ---------------------------------------------------------------------
// Home: scroll to the reviews, and the bottle drifts up out of the way
// ---------------------------------------------------------------------
const home = $('#view-home');
let inReviews = false;
home.addEventListener('scroll', () => {
  const p = Math.min(1, home.scrollTop / innerHeight);
  bottle.setScroll(p);
  const now = p > .45;
  if (now !== inReviews) { inReviews = now; home.classList.toggle('in-reviews', now); if (current === 'home') bottle.setPose(now ? 'reviews' : 'home'); }
}, { passive: true });
$('#toReviews').addEventListener('click', () => $('#reviews').scrollIntoView({ behavior: 'smooth' }));
$('#backTop').addEventListener('click', () => home.scrollTo({ top: 0, behavior: 'smooth' }));

// ---------------------------------------------------------------------
// Spin the bottle by dragging sideways (vertical drags still scroll)
// Also: tap the cap to open it
// ---------------------------------------------------------------------
function dragToSpin(el, { onTap } = {}) {
  let start = null, last = null, mode = null, touchId = null;
  const begin = (x, y, target) => {
    if (target.closest('button, a, .dock')) return false;
    start = last = { x, y, t: performance.now() }; mode = null;
    return true;
  };
  // returns true while the gesture is a sideways spin
  const move = (x, y, onSpinStart) => {
    if (!start) return false;
    const dx = x - start.x, dy = y - start.y;
    if (!mode && Math.hypot(dx, dy) > 6) {
      mode = Math.abs(dx) > Math.abs(dy) ? 'spin' : 'scroll';
      if (mode === 'spin') { bottle.dragStart(); onSpinStart?.(); }
    }
    if (mode === 'spin') {
      const now = performance.now();
      bottle.dragMove(x - last.x, (now - last.t) / 1000);
      last = { x, y, t: now };
      return true;
    }
    return false;
  };
  const finish = (tap, point) => {
    if (!start) return;
    if (mode === 'spin') bottle.dragEnd();
    else if (!mode && tap) onTap?.(point);
    start = null; mode = null; touchId = null;
  };

  // mouse and pen: pointer events
  el.addEventListener('pointerdown', e => { if (e.pointerType !== 'touch') begin(e.clientX, e.clientY, e.target); });
  el.addEventListener('pointermove', e => { if (e.pointerType !== 'touch') move(e.clientX, e.clientY, () => el.setPointerCapture?.(e.pointerId)); });
  el.addEventListener('pointerup', e => { if (e.pointerType !== 'touch') finish(true, e); });
  el.addEventListener('pointercancel', e => { if (e.pointerType !== 'touch') finish(false); });

  // fingers: touch events. iPhone Safari hands sideways swipes inside a scrolling page to the scroller
  // (and cancels the pointer events), so here the spin claims the swipe itself with preventDefault.
  const ours = list => { for (const t of list) if (t.identifier === touchId) return t; return null; };
  el.addEventListener('touchstart', e => {
    if (e.touches.length !== 1) { finish(false); return; } // a second finger: leave pinches alone
    const t = e.touches[0];
    if (begin(t.clientX, t.clientY, e.target)) touchId = t.identifier;
  }, { passive: true });
  el.addEventListener('touchmove', e => {
    const t = ours(e.changedTouches);
    if (!t || !start) return;
    const dx = t.clientX - start.x, dy = t.clientY - start.y;
    // claim sideways moves from the very first pixels, before Safari decides to scroll
    if (mode === 'spin' || (!mode && Math.abs(dx) > Math.abs(dy))) e.preventDefault();
    move(t.clientX, t.clientY);
  }, { passive: false });
  el.addEventListener('touchend', e => { const t = ours(e.changedTouches); if (t) finish(true, { clientX: t.clientX, clientY: t.clientY }); }, { passive: true });
  el.addEventListener('touchcancel', () => finish(false), { passive: true });
}
dragToSpin($('#hero'), { onTap: e => { if (bottle.hitCap(e.clientX, e.clientY)) bottle.toggleCap(); } });
dragToSpin($('#bottleTouch'), { onTap: () => { if (focused >= 0) closeInfo(); } });

// ---------------------------------------------------------------------
// Dock: iOS-style switcher. Swipe or tap the circles; tap the pill to open.
// ---------------------------------------------------------------------
const ICONS = {
  // outline of the bottle from the logo (assets/bottle-icon.svg)
  bottle: '<svg class="ico ico-bottle" viewBox="-26 -3 97 97"><path d="M10.5,1q0,-1 1,-1h22q1,0 1,1v9q0,1 -1,1h-4.5v9q0,4 4,4.5h7.5q4.5,0 4.5,4.5v59q0,3 -3,3h-39q-3,0 -3,-3v-59q0,-4.5 4.5,-4.5h7.5q4,-0.5 4,-4.5v-9h-4.5q-1,0 -1,-1z"/></svg>',
  buy: '<svg class="ico" viewBox="0 0 24 24"><path d="M5 8h14l-1 11.5a1.5 1.5 0 0 1-1.5 1.5h-9A1.5 1.5 0 0 1 6 19.5z"/><path d="M9 10V7a3 3 0 0 1 6 0v3"/></svg>',
  about: '<svg class="ico" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9.5"/><path d="M12 11v6"/><circle cx="12" cy="7.6" r=".6" fill="#fff"/></svg>'
};
const DOCK = [
  { id: 'bottle', label: 'Bottle' },
  { id: 'buy', label: 'Buy' },
  { id: 'about', label: 'About' }
];
const dock = $('#dock');
let active = 1;
const dockEls = DOCK.map((d, i) => {
  const b = document.createElement('button');
  b.type = 'button'; b.className = 'dock-item glass press';
  b.innerHTML = ICONS[d.id] + `<span class="lbl">${d.label}</span>`;
  b.setAttribute('aria-label', d.label);
  // tap a circle: it slides to the centre and becomes the pill. Tap the pill: open that page.
  b.addEventListener('click', () => { if (i === active) go(d.id); else setActive(i); });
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
    el.style.zIndex = 3 - a; // the pill always sits on top
    el.setAttribute('aria-current', a === 0 ? 'true' : 'false');
  });
}
function setActive(i) { active = Math.max(0, Math.min(DOCK.length - 1, i)); layoutDock(); haptic(); }
layoutDock(); addEventListener('resize', layoutDock);

function haptic() { navigator.vibrate?.(8); } // Android only; iPhones ignore this

// ---------------------------------------------------------------------
// Phone tilt (gyroscope). iPhone asks permission on the first tap.
// ---------------------------------------------------------------------
let base = null;
// what the phone has said so far (shown by the ?debug panel)
const motion = { state: 'not asked yet', tries: 0, error: '', events: 0, empty: 0, last: null };
function onOrient(e) {
  motion.events++; motion.last = e;
  if (e.beta == null) { motion.empty++; return; }
  if (!base) base = { b: e.beta, g: e.gamma };
  // slowly re-centre, so however he holds the phone counts as "level"
  base.b += (e.beta - base.b) * .004; base.g += (e.gamma - base.g) * .004;
  const x = (e.beta - base.b) / 22, y = (e.gamma - base.g) / 22;
  setTilt(x, y);
}
function setTilt(x, y) {
  x = Math.max(-1, Math.min(1, x)); y = Math.max(-1, Math.min(1, y));
  bottle.setTilt(x, y);
  root.style.setProperty('--tx', x.toFixed(3));
  root.style.setProperty('--ty', y.toFixed(3));
}
// Safari only shows the permission prompt from a real tap. If the first touch was a scroll or a swipe
// it refuses (throws), so keep asking on later taps until there is an actual yes or no.
let askedMotion = false, asking = false, listening = false;
const listenOrient = () => { if (!listening) { listening = true; addEventListener('deviceorientation', onOrient); } };
function askMotion(force) {
  if ((askedMotion && force !== true) || asking) return;
  const DOE = window.DeviceOrientationEvent;
  if (DOE && typeof DOE.requestPermission === 'function') {
    asking = true; motion.tries++; motion.state = 'asking…';
    DOE.requestPermission()
      .then(s => { askedMotion = true; motion.state = s; if (s === 'granted') listenOrient(); })
      .catch(err => { motion.state = 'Safari refused to ask (not a tap?)'; motion.error = err ? `${err.name}: ${err.message}` : ''; }) // try again next time
      .finally(() => { asking = false; });
  } else { askedMotion = true; motion.state = DOE ? 'no permission needed' : 'not supported'; if (DOE) listenOrient(); }
}
addEventListener('touchend', askMotion, { once: false, passive: true });
addEventListener('click', askMotion);
// on a computer, the mouse stands in for the tilt
addEventListener('pointermove', e => {
  if (e.pointerType !== 'mouse') return;
  setTilt((e.clientY / innerHeight - .5) * 1.2, (e.clientX / innerWidth - .5) * 1.2);
});

// ---------------------------------------------------------------------
// Test panel for the gyroscope: open the site with ?debug at the end of the address.
// Shows whether Safari asked for motion permission, the answer, and the live sensor values.
// ---------------------------------------------------------------------
if (new URLSearchParams(location.search).has('debug')) {
  const box = document.createElement('div');
  box.style.cssText = 'position:fixed;left:8px;right:8px;top:calc(env(safe-area-inset-top,0px) + 8px);z-index:9999;' +
    'padding:10px 12px;border-radius:14px;background:rgba(0,0,0,.82);color:#fff;font:12px/1.45 ui-monospace,Menlo,monospace;' +
    'white-space:pre-wrap;-webkit-user-select:text;user-select:text;pointer-events:auto';
  const text = document.createElement('div');
  const btn = document.createElement('button');
  btn.textContent = 'Cere permisiunea pentru giroscop';
  btn.style.cssText = 'margin-top:8px;padding:10px 14px;border-radius:10px;background:#e9c27a;color:#2a0c03;font:600 14px system-ui';
  btn.addEventListener('click', e => { e.stopPropagation(); askMotion(true); });
  box.append(text, btn);
  document.body.append(box);
  const ua = navigator.userAgent;
  const inApp = (ua.match(/FBAN|FBAV|Messenger|Instagram|WhatsApp|Snapchat|TikTok|musical_ly|Line\/|GSA\//) || [])[0];
  const DOE = window.DeviceOrientationEvent;
  const f = v => v == null ? '—' : v.toFixed(1);
  setInterval(() => {
    const l = motion.last;
    text.textContent = [
      'GIROSCOP · test',
      `browser: ${inApp ? 'în aplicația ' + inApp + ' (deschide în Safari!)' : 'Safari / browser normal'}`,
      `https: ${isSecureContext ? 'da' : 'NU'}`,
      `senzor în browser: ${DOE ? 'da' : 'NU'} · cere permisiune: ${DOE && typeof DOE.requestPermission === 'function' ? 'da' : 'nu'}`,
      `permisiune: ${motion.state}${motion.tries ? ` (încercări: ${motion.tries})` : ''}`,
      motion.error ? `eroare: ${motion.error}` : '',
      `date primite: ${motion.events}${motion.empty ? ` (goale: ${motion.empty})` : ''}`,
      l ? `beta ${f(l.beta)}° · gamma ${f(l.gamma)}° · alpha ${f(l.alpha)}°` : 'beta/gamma: —',
      `înclinare folosită: x ${getComputedStyle(root).getPropertyValue('--tx').trim()} · y ${getComputedStyle(root).getPropertyValue('--ty').trim()}`
    ].filter(Boolean).join('\n');
  }, 200);
}

// ---------------------------------------------------------------------
// Reviews (from assets/reviews.json)
// ---------------------------------------------------------------------
const STAR = on => `<svg class="star${on ? '' : ' off'}" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="11"/><path d="M12 5.6l1.9 4 4.3.5-3.2 2.9.9 4.3L12 15.1l-3.8 2.2.9-4.3-3.2-2.9 4.3-.5z"/></svg>`;
const stars = n => `<span class="stars" role="img" aria-label="${n} out of 5 stars">${[1, 2, 3, 4, 5].map(i => STAR(i <= Math.round(n))).join('')}</span>`;
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
// no photo: initials, or the bottle silhouette for "Unknown"
const BOTTLE_AVATAR = '<svg viewBox="-50 -27.5 145 145" aria-hidden="true"><path d="M10.5,1q0,-1 1,-1h22q1,0 1,1v9q0,1 -1,1h-4.5v9q0,4 4,4.5h7.5q4.5,0 4.5,4.5v59q0,3 -3,3h-39q-3,0 -3,-3v-59q0,-4.5 4.5,-4.5h7.5q4,-0.5 4,-4.5v-9h-4.5q-1,0 -1,-1z"/></svg>';
const initials = name => name.split(/\s+/).filter(Boolean).map(w => w[0]).join('').slice(0, 2).toUpperCase();
const avatar = r => r.photo ? `<img src="${esc(r.photo)}" alt="" loading="lazy">`
  : /^unknown$/i.test(r.name.trim()) ? BOTTLE_AVATAR : `<span>${esc(initials(r.name))}</span>`;

async function loadReviews() {
  const list = $('#reviewList');
  let data = [];
  try { data = await (await fetch('assets/reviews.json', { cache: 'no-cache' })).json(); }
  catch (e) { console.warn('reviews.json could not be loaded', e); }
  list.innerHTML = data.map(r => `
    <li class="review glass">
      <div class="top">
        <div class="avatar">${avatar(r)}</div>
        <div class="who">
          <div class="name">${esc(r.name)}</div>
          ${r.ago ? `<div class="ago">${esc(r.ago)}</div>` : ''}
        </div>
        ${stars(r.stars)}
      </div>
      <p class="text">${esc(r.text)}</p>
      ${'pic' in r ? `<div class="pic">${r.pic ? `<img src="${esc(r.pic)}" alt="" loading="lazy">` : ''}</div>` : ''}
    </li>`).join('');
  // the shop always shows a perfect 5/5, whatever the reviews say
  const PLAIN_STAR = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.2l2.9 6.1 6.6.8-4.9 4.6 1.3 6.6L12 17l-5.9 3.3 1.3-6.6-4.9-4.6 6.6-.8z"/></svg>';
  $('#headStars').innerHTML = `<span class="row" role="img" aria-label="5 out of 5 stars">${PLAIN_STAR.repeat(5)}</span>
    <span class="score">5.0 out of 5${data.length ? ` · ${data.length} verified ${data.length === 1 ? 'rating' : 'ratings'}` : ''}</span>`;
  // cards float in as they scroll into view
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { root: home, threshold: .2 });
  list.querySelectorAll('.review').forEach((el, i) => { el.style.transitionDelay = (i % 3) * 80 + 'ms'; io.observe(el); });
}

// ---------------------------------------------------------------------
// Buy: size picker + order
// ---------------------------------------------------------------------
const picker = $('#picker'), head = $('#pickerHead');
head.addEventListener('click', () => {
  const open = !picker.classList.contains('open');
  picker.classList.toggle('open', open); head.setAttribute('aria-expanded', open);
});
$('#pickerList').addEventListener('click', e => {
  const li = e.target.closest('li'); if (!li || li.getAttribute('aria-disabled') === 'true') return;
  $('#pickerList').querySelectorAll('li').forEach(x => x.setAttribute('aria-selected', x === li));
  $('#pickerValue').textContent = li.dataset.size;
  document.querySelector('.surprise .receipt').textContent = `Order L.071209 · ${li.dataset.size} · Total $0,00`;
  picker.classList.remove('open'); head.setAttribute('aria-expanded', false); haptic();
});
$('#orderBtn').classList.add('press');
$('#orderBtn').addEventListener('click', () => go('surprise'));
document.querySelectorAll('.btn-pill, .icon-btn').forEach(b => b.classList.add('press'));

// ---------------------------------------------------------------------
// The Bottle: dots that follow the 3D model; tap one to zoom in
// ---------------------------------------------------------------------
const layer = $('#hotspots'), card = $('#infoCard'), bottleView = $('#view-bottle');
let focused = -1;
const seen = new Set();
const dots = HOTSPOTS.map((h, i) => {
  const b = document.createElement('button');
  b.type = 'button'; b.className = 'hotspot'; b.setAttribute('aria-label', h.title || h.label);
  b.style.setProperty('--d', (i * .23).toFixed(2) + 's');
  b.addEventListener('click', () => openInfo(i));
  layer.appendChild(b);
  return b;
});
bottle.onFrame?.(pts => {
  if (current !== 'bottle') return;
  pts.forEach((p, i) => {
    dots[i].style.transform = `translate(${p.x.toFixed(1)}px, ${p.y.toFixed(1)}px)`;
    dots[i].classList.toggle('hide', !p.visible || focused >= 0);
  });
});
function openInfo(i) {
  focused = (i + HOTSPOTS.length) % HOTSPOTS.length;
  seen.add(focused); dots[focused].classList.add('seen');
  const h = HOTSPOTS[focused];
  $('#infoTitle').textContent = h.title;
  $('#infoTitle').hidden = !h.title;
  $('#infoText').textContent = h.text;
  $('#infoCount').textContent = `${focused + 1} / ${HOTSPOTS.length}`;
  card.hidden = false; requestAnimationFrame(() => card.classList.add('show'));
  // tell the 3D camera how much screen is free above the card (offsetTop ignores the slide-in animation)
  bottle.setFocusArea(card.offsetTop / bottleView.clientHeight);
  bottleView.classList.add('focused');
  bottle.focus(focused); haptic();
}
function closeInfo(instant) {
  if (focused < 0 && card.hidden) return;
  focused = -1; bottle.focus(-1);
  card.classList.remove('show'); bottleView.classList.remove('focused');
  if (instant) card.hidden = true; else setTimeout(() => { if (focused < 0) card.hidden = true; }, 400);
}
$('#infoClose').addEventListener('click', () => closeInfo());
$('#infoPrev').addEventListener('click', () => openInfo(focused - 1));
$('#infoNext').addEventListener('click', () => openInfo(focused + 1));

// ---------------------------------------------------------------------
// Surprise: gold confetti
// ---------------------------------------------------------------------
const cv = $('#confetti'); let cx, parts = [], raf = 0;
function startConfetti() {
  cx = cv.getContext('2d');
  const dpr = Math.min(devicePixelRatio, 2);
  cv.width = innerWidth * dpr; cv.height = innerHeight * dpr; cx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const colors = ['#f3d999', '#e3c07a', '#c39a4c', '#ffffff', '#1d5fae', '#ff9a3c'];
  parts = Array.from({ length: 160 }, () => ({
    x: innerWidth / 2 + (Math.random() - .5) * 60, y: innerHeight * .45,
    vx: (Math.random() - .5) * 13, vy: -Math.random() * 15 - 5,
    r: Math.random() * Math.PI, vr: (Math.random() - .5) * .3,
    w: 6 + Math.random() * 6, h: 3 + Math.random() * 5, c: colors[Math.random() * colors.length | 0]
  }));
  cancelAnimationFrame(raf);
  const step = () => {
    cx.clearRect(0, 0, innerWidth, innerHeight);
    let alive = 0;
    for (const p of parts) {
      p.vy += .32; p.vx *= .99; p.vy *= .99; p.x += p.vx; p.y += p.vy; p.r += p.vr;
      if (p.y < innerHeight + 20) alive++;
      cx.save(); cx.translate(p.x, p.y); cx.rotate(p.r); cx.scale(1, Math.cos(p.r * 2));
      cx.fillStyle = p.c; cx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h); cx.restore();
    }
    if (alive) raf = requestAnimationFrame(step);
  };
  setTimeout(() => { raf = requestAnimationFrame(step); haptic(); }, 350);
}
function stopConfetti() { cancelAnimationFrame(raf); cx?.clearRect(0, 0, innerWidth, innerHeight); }
