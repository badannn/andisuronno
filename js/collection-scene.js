// =====================================================================
//  The Collection: several 3D Andișuronno bottles in a row (three.js)
//  Same studio light, backdrop and glass as the main site (js/bottle.js).
//  The middle bottle is big, its neighbours peek in from the sides.
//  Modes:  browse  · sheet (Buy / Info card open, bottle moves up)
//          inspect (one bottle, drag to rotate, pinch to zoom)
// =====================================================================
import * as THREE from 'three';
import { GLTFLoader, makeFluid, lightGlass, foil } from './vendor/andisuronno.js';

const BOTTLE_MID = 4.35, BOTTLE_H = 8.65;
const FOV = 40, CAM_Z = 26;
const PARTS = ['Glass', 'Liquid', 'Label_Front', 'Label_Back', 'Neck_Seal', 'Cap'];

export function createCollection(canvas, variants, onProgress = () => {}) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(FOV, 1, 0.05, 200);
  camera.position.set(0, 0, CAM_Z);
  scene.add(camera);

  // ---------- studio lighting (same as the main site) ----------
  const pmrem = new THREE.PMREMGenerator(renderer);
  {
    const s = new THREE.Scene();
    s.add(new THREE.Mesh(new THREE.SphereGeometry(30, 32, 16), new THREE.MeshBasicMaterial({ color: 0x0a0503, side: THREE.BackSide })));
    const box = (w, h, hex, k, x, y, z) => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(hex).multiplyScalar(k), side: THREE.DoubleSide }));
      m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m);
    };
    box(12, 5, 0xffffff, 5, 0, 14, 3);
    box(2.2, 16, 0xfff3e6, 7, -10, 1, 5);
    box(2.2, 16, 0xfff3e6, 5, 10, 1, 4);
    box(18, 9, 0xff8a2e, 3.2, 0, -1, -12);
    box(10, 3, 0xffb27a, 1.2, 0, -6, 10);
    scene.environment = pmrem.fromScene(s, 0.02).texture;
  }
  scene.add(new THREE.HemisphereLight(0xffe2c0, 0x1a0800, 0.35));
  const key = new THREE.DirectionalLight(0xfff1dc, 1.8); key.position.set(-5, 10, 9); scene.add(key);
  const rimL = new THREE.DirectionalLight(0xffa050, 2.4); rimL.position.set(-8, 3, -7); scene.add(rimL);
  const rimR = new THREE.DirectionalLight(0xff8a35, 2.4); rimR.position.set(8, 3, -7); scene.add(rimR);

  // ---------- backdrops glued to the camera, one per theme (js/variants.js) ----------
  // Sliding between bottles of different themes fades one backdrop into the next.
  // Their top and bottom edges are the theme's --edge colour, which Safari also paints its bars in.
  function paintBackdrop(theme) {
    const w = theme.smoke ? 512 : 64, h = 1024;
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const x = c.getContext('2d');
    const gr = x.createLinearGradient(0, 0, 0, h);
    for (const [at, col] of theme.stops) gr.addColorStop(at, col);
    x.fillStyle = gr; x.fillRect(0, 0, w, h);
    if (theme.smoke) {
      // soft smoke: lots of faint glowing puffs, thickest around the green band, always the same pattern
      let seed = 7;
      const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
      // light puffs and dark puffs, so the smoke has some shape instead of one flat glow
      const puff = (op, rgb, n, a0, a1) => {
        x.globalCompositeOperation = op;
        for (let i = 0; i < n; i++) {
          const py = h * (.5 + (rnd() + rnd() + rnd() - 1.5) * .5), px = w * rnd();
          const r = w * (.06 + rnd() * .26), a = a0 + rnd() * (a1 - a0);
          const g = x.createRadialGradient(px, py, 0, px, py, r);
          g.addColorStop(0, `rgba(${rgb}, ${a})`); g.addColorStop(1, `rgba(${rgb}, 0)`);
          x.save(); x.translate(px, py); x.scale(2, .6); x.translate(-px, -py);   // stretched sideways, like drifting smoke
          x.fillStyle = g; x.fillRect(px - r, py - r, r * 2, r * 2); x.restore();
        }
      };
      puff('source-over', '0, 8, 2', 90, .12, .3);
      puff('screen', theme.smoke, 110, .02, .07);
      // darker sides, so the light sits in the middle behind the bottle
      x.globalCompositeOperation = 'multiply';
      const v = x.createRadialGradient(w / 2, h * .52, w * .15, w / 2, h * .52, w * .95);
      v.addColorStop(0, '#fff'); v.addColorStop(1, '#3a3a3a');
      x.fillStyle = v; x.fillRect(0, 0, w, h);
      // and back to exactly the edge colour at the very top and bottom
      x.globalCompositeOperation = 'source-over';
      for (const [y0, y1] of [[0, .07], [1, .93]]) {
        const e = x.createLinearGradient(0, y0 * h, 0, y1 * h);
        e.addColorStop(0, theme.edge); e.addColorStop(.55, theme.edge); e.addColorStop(1, theme.edge + '00');
        x.fillStyle = e; x.fillRect(0, Math.min(y0, y1) * h, w, Math.abs(y1 - y0) * h);
      }
    }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }
  const themes = [...new Set(variants.map(v => v.theme))];
  const themeTex = themes.map(paintBackdrop);
  // ONE solid backdrop that mixes two themes' pictures (a → b by k). It has to stay solid:
  // the glass only refracts solid things, so a see-through layer would not show through the bottle.
  const backdrop = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({
    uniforms: { a: { value: themeTex[0] }, b: { value: themeTex[0] }, k: { value: 0 } },
    vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform sampler2D a, b; uniform float k; varying vec2 vUv;
      void main() { gl_FragColor = mix(texture2D(a, vUv), texture2D(b, vUv), k);
      #include <colorspace_fragment>
      }`,
    toneMapped: false, depthWrite: false
  }));
  backdrop.renderOrder = -1; backdrop.position.z = -90;
  camera.add(backdrop);
  const rimCols = themes.map(t => t.rim.map(hex => new THREE.Color(hex))), tmpC = new THREE.Color();

  // ---------- layout ----------
  let H = 1, W = 1, PW = 1; // visible height / width at the bottles, and the "phone column" width
  function resize() {
    renderer.setSize(innerWidth, innerHeight, false);
    camera.aspect = innerWidth / innerHeight;
    camera.updateProjectionMatrix();
    H = 2 * CAM_Z * Math.tan(FOV * Math.PI / 360); W = H * camera.aspect; PW = Math.min(W, H * .56);
    const bh = 2 * 90 * Math.tan(FOV * Math.PI / 360);
    backdrop.scale.set(bh * Math.max(camera.aspect, .3), bh, 1);
  }
  addEventListener('resize', resize); resize();

  // ---------- one bottle per variant ----------
  // Every bottle gets its own groups (pivot > spinner > bottle) so each can move and turn on its own.
  const items = variants.map((v, i) => {
    const pivot = new THREE.Group(), spinner = new THREE.Group(), bottle = new THREE.Group();
    pivot.rotation.order = 'ZXY';
    pivot.add(spinner); spinner.add(bottle);
    bottle.position.y = -BOTTLE_MID;
    pivot.visible = false;
    scene.add(pivot);
    return { pivot, spinner, bottle, fluid: null, yaw: -.5 + i * 2.1, yawVel: 0,
      cur: { x: (i) * 8, y: -H, z: 0, s: .01, rx: .14, rz: 0 } };
  });

  // each .glb file is downloaded once, even if several bottles use it
  const loader = new GLTFLoader();
  const files = new Map();
  const patched = new WeakSet();
  const urls = [...new Set(variants.map(v => v.model))];
  const progress = new Map(urls.map(u => [u, 0]));
  const report = () => onProgress(.9 * [...progress.values()].reduce((a, b) => a + b, 0) / urls.length);
  const load = url => {
    if (!files.has(url)) files.set(url, loader.loadAsync(new URL('../' + url, import.meta.url).href, e => {
      progress.set(url, e.total ? e.loaded / e.total : .5); report();
    }).then(g => { progress.set(url, 1); report(); return g.scene; }));
    return files.get(url);
  };

  const ready = Promise.all(items.map(async (it, i) => {
    const asset = await load(variants[i].model);
    for (const name of PARTS) {
      const src = asset.getObjectByName(name);
      if (!src) continue;
      const m = src.clone();
      m.position.y += 4.32;
      it.bottle.add(m);
      const mat = m.material;
      if (patched.has(mat)) continue;           // copies share materials: set them up only once
      patched.add(mat);
      if (mat.map) mat.map.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
      if (name === 'Glass') lightGlass(mat);
      if (name === 'Label_Front' || name === 'Label_Back') foil(mat);
    }
    it.fluid = makeFluid(it.bottle);
    it.fluid.step(1 / 60);
    it.pivot.visible = true;
  })).then(async () => {
    if (renderer.compileAsync) await renderer.compileAsync(scene, camera);
    else renderer.compile(scene, camera);
    onProgress(1);
  });

  // ---------- state ----------
  let index = 0, pos = 0, drag = null;  // drag: live finger offset, in "bottles" (1 = one whole slot)
  let mode = 'browse';
  const tilt = { x: 0, y: 0, tx: 0, ty: 0 };
  // inspect controls (always for the bottle in the middle)
  const view = { zoom: 1, panX: 0, panY: 0, pitch: 0, pitchVel: 0, rotating: false, lastRotate: -10 };

  const clock = new THREE.Clock();
  const damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
  const clamp = THREE.MathUtils.clamp;

  function clampPan() {
    // zoomed in, you may slide the bottle around, but never fully off screen
    // (you can slide until the bottle's edge reaches the middle of the screen)
    const s = .6 * view.zoom * (view.zoom > 1.05 ? 1 : 0);
    const maxY = s * H / 2, maxX = s * .47 * H / 2;
    view.panY = clamp(view.panY, -maxY, maxY);
    view.panX = clamp(view.panX, -maxX, maxX);
  }

  renderer.setAnimationLoop(() => {
    const raw = clock.getDelta(), dt = Math.min(raw, 1 / 30) || 1 / 60, t = clock.elapsedTime;
    tilt.x = damp(tilt.x, tilt.tx, 6, dt); tilt.y = damp(tilt.y, tilt.ty, 6, dt);

    // the row slides: follows the finger while dragging, glides into place after
    const goalPos = drag === null ? index : index - drag;
    pos = drag === null ? damp(pos, goalPos, 7, dt) : damp(pos, goalPos, 30, dt);

    // how much of each theme is showing: follows the row as it slides (the two bottles nearest the middle)
    const weight = themes.map(() => 0);
    variants.forEach((v, i) => { weight[themes.indexOf(v.theme)] += Math.max(0, 1 - Math.abs(i - pos)); });
    {
      const i0 = clamp(Math.floor(pos), 0, variants.length - 1), i1 = Math.min(variants.length - 1, i0 + 1), u = backdrop.material.uniforms;
      u.a.value = themeTex[themes.indexOf(variants[i0].theme)];
      u.b.value = themeTex[themes.indexOf(variants[i1].theme)];
      u.k.value = clamp(pos - i0, 0, 1);
    }
    rimL.color.setRGB(0, 0, 0); rimR.color.setRGB(0, 0, 0);
    rimCols.forEach(([l, r], k) => { rimL.color.add(tmpC.copy(l).multiplyScalar(weight[k])); rimR.color.add(tmpC.copy(r).multiplyScalar(weight[k])); });

    const inspect = mode === 'inspect', sheet = mode === 'sheet';
    // how big the bottles are and where the middle one sits (as parts of the screen height)
    const centerH = sheet ? .3 : .45, sideH = sheet ? .19 : .29, baseY = sheet ? .245 : .045;
    const SP = PW * (sheet ? .5 : .64);

    if (!view.rotating && inspect) {
      view.pitch += view.pitchVel * dt; view.pitchVel *= Math.exp(-dt * 3);
      view.pitch = clamp(view.pitch, -1.15, 1.15);
    }
    if (!inspect) {
      view.zoom = damp(view.zoom, 1, 5, dt); view.panX = damp(view.panX, 0, 5, dt); view.panY = damp(view.panY, 0, 5, dt);
      view.pitch = damp(view.pitch, 0, 4, dt); view.pitchVel = 0;
    }

    items.forEach((it, i) => {
      const off = i - pos, a = Math.abs(off), c = Math.max(0, 1 - a);
      const me = inspect && i === index;
      const g = {};
      if (me) {
        g.x = view.panX; g.y = .015 * H + view.panY; g.z = 0;
        g.s = .6 * view.zoom * H / BOTTLE_H;
        g.rx = view.pitch; g.rz = 0;
      } else {
        g.x = off * SP * (inspect ? 2.2 : 1);       // inspecting: the neighbours step out of the way
        g.y = baseY * H; g.z = -(1 - c) * 5;
        g.s = (sideH + (centerH - sideH) * c) * H / BOTTLE_H;
        g.rx = .14; g.rz = -.16 * c - Math.sign(off) * .14 * (1 - c); // the side bottles lean outwards
      }
      const k = drag !== null ? 20 : 8, cu = it.cur;
      for (const key in g) cu[key] = damp(cu[key], g[key], k, dt);

      // bottles far off screen aren't drawn (and their liquid doesn't move)
      const onScreen = Math.abs(cu.x) - cu.s * 2.2 < W / 2 + 1;
      it.pivot.visible = !!it.fluid && onScreen;
      if (!it.pivot.visible) return;

      const live = me ? .25 : 1, tx = tilt.x * live, ty = tilt.y * live;
      const bob = Math.sin(t * .9 + i * 1.7) * .012 * H * (me ? 0 : 1);
      it.pivot.position.set(cu.x + ty * .02 * H, cu.y + bob - tx * .015 * H, cu.z);
      it.pivot.scale.setScalar(cu.s);
      it.pivot.rotation.set(cu.rx + tx * .22 + Math.sin(t * .7 + i) * .02 * live, ty * .3, cu.rz + Math.sin(t * .5 + i) * .015 * live);

      // turning: slow spin on its own, except the bottle you're inspecting
      if (me) {
        if (!view.rotating) { it.yaw += it.yawVel * dt; it.yawVel *= Math.exp(-dt * 2.2); }
      } else {
        it.yawVel = damp(it.yawVel, .32, 1.2, dt); it.yaw += it.yawVel * dt;
      }
      it.spinner.rotation.y = it.yaw;
    });

    scene.updateMatrixWorld();
    for (const it of items) if (it.fluid && it.pivot.visible) it.fluid.step(dt);
    renderer.render(scene, camera);
  });

  // ---------- controls used by collection.js ----------
  const ray = new THREE.Raycaster(), ptr = new THREE.Vector2();
  const centre = () => items[index];
  return {
    ready,
    get index() { return index; },
    setIndex(i) { index = clamp(i, 0, items.length - 1); },
    // finger offset while sliding the row, in pixels → slots
    dragRow(px) { drag = px === null ? null : px / this.slotPixels(); },
    slotPixels() { return PW * (mode === 'sheet' ? .5 : .64) / W * innerWidth; },
    setMode(m) {
      if (m === 'inspect' && mode !== 'inspect') { const it = centre(); it.yawVel = 0; }
      mode = m;
    },
    // inspect: one finger turns the bottle (sideways = spin, up/down = tip it towards you)
    rotateStart() { view.rotating = true; centre().yawVel = 0; view.pitchVel = 0; },
    rotate(dx, dy, dtSec) {
      const it = centre();
      const dyaw = dx / innerWidth * Math.PI * 1.6, dpitch = dy / innerHeight * Math.PI * 1.1;
      it.yaw += dyaw; view.pitch = clamp(view.pitch + dpitch, -1.15, 1.15);
      if (dtSec > 0) { it.yawVel = dyaw / dtSec; view.pitchVel = dpitch / dtSec; }
    },
    rotateEnd() {
      view.rotating = false;
      const it = centre(); it.yawVel = clamp(it.yawVel, -9, 9); view.pitchVel = clamp(view.pitchVel, -4, 4);
    },
    // inspect: two fingers zoom and slide; the mouse wheel zooms
    zoomBy(f) { view.zoom = clamp(view.zoom * f, 1, 3.4); clampPan(); },
    get zoom() { return view.zoom; },
    setZoom(z) { view.zoom = clamp(z, 1, 3.4); if (view.zoom === 1) { view.panX = view.panY = 0; } clampPan(); },
    pan(dxPx, dyPx) {
      const k = H / innerHeight;  // world units per pixel at the bottle
      view.panX += dxPx * k; view.panY -= dyPx * k; clampPan();
    },
    setTilt(x, y) { tilt.tx = clamp(x, -1, 1); tilt.ty = clamp(y, -1, 1); },
    // which bottle is under the finger (-1 = none)
    hit(clientX, clientY) {
      ptr.set(clientX / innerWidth * 2 - 1, -clientY / innerHeight * 2 + 1);
      ray.setFromCamera(ptr, camera);
      let best = -1, bestD = Infinity;
      items.forEach((it, i) => {
        if (!it.pivot.visible) return;
        const h = ray.intersectObject(it.pivot, true)[0];
        if (h && h.distance < bestD) { bestD = h.distance; best = i; }
      });
      return best;
    }
  };
}
