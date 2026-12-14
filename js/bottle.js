// =====================================================================
//  The 3D Andișuronno bottle (three.js)
//  One canvas sits behind the whole site. Each page asks the bottle to
//  move into a "pose" (position, size, lean) and the bottle glides there.
// =====================================================================
import * as THREE from 'three';
import { HOTSPOTS } from './hotspots.js';

import { GLTFLoader, makeFluid, lightGlass, foil } from './vendor/andisuronno.js';

// Where the bottle sits on each page.
//   x, y : centre, as a fraction of the phone screen width / height (0 = middle)
//   h    : bottle height as a fraction of screen height
//   rx   : lean towards you, rz : lean sideways (radians, negative = top to the right)
//   yaw  : which way it faces when it isn't spinning (0 = label to the front)
//   spin : turns on its own
export const POSES = {
  splash:   { x: 0,    y: -.95, h: .52, rx: .16, rz: -.34, yaw: -.5, spin: true },
  home:     { x: 0,    y: .035, h: .53, rx: .16, rz: -.34, yaw: -.5, spin: true },
  reviews:  { x: 0,    y: .30,  h: .50, rx: .16, rz: -.34, yaw: -.5, spin: true },
  buy:      { x: -.40, y: .02,  h: .70, rx: .12, rz: .38,  yaw: .45, spin: false },
  bottle:   { x: 0,    y: -.03, h: .54, rx: .12, rz: -.30, yaw: -.25, spin: false },
  about:    { x: 0,    y: .02,  h: .50, rx: .16, rz: -.34, yaw: -.5, spin: true },
  surprise: { x: 0,    y: .02,  h: .36, rx: .10, rz: 0,    yaw: 0,   spin: true }
};

export function createBottle(canvas, onProgress = () => {}) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));

  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;

  const scene = new THREE.Scene();
  const FOV = 40, CAM_Z = 26;
  const camera = new THREE.PerspectiveCamera(FOV, 1, 0.05, 200);
  camera.position.set(0, 0, CAM_Z);
  scene.add(camera);

  // ---------- studio lighting: softboxes baked into the reflections ----------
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

  // backdrop glued to the camera: the same amber gradient as the Figma frames
  const backdrop = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ toneMapped: false, depthWrite: false }));
  {
    const c = document.createElement('canvas'); c.width = 64; c.height = 1024;
    const x = c.getContext('2d');
    const gr = x.createLinearGradient(0, 0, 0, 1024);
    // top and bottom edges are exactly --edge (css/style.css): iPhone Safari paints its bars in that one colour,
    // so the page runs into them without a visible line
    gr.addColorStop(0, '#170602'); gr.addColorStop(.04, '#170602'); gr.addColorStop(.28, '#4a1503'); gr.addColorStop(.42, '#6a2606');
    gr.addColorStop(.535, '#94501c'); gr.addColorStop(.62, '#6a2606'); gr.addColorStop(.8, '#3c1103'); gr.addColorStop(.96, '#170602'); gr.addColorStop(1, '#170602');
    x.fillStyle = gr; x.fillRect(0, 0, 64, 1024);
    backdrop.material.map = new THREE.CanvasTexture(c);
    backdrop.material.map.colorSpace = THREE.SRGBColorSpace;
    backdrop.renderOrder = -1; backdrop.position.z = -90;
    camera.add(backdrop);
  }

  const BOTTLE_MID=4.35, BOTTLE_H=8.65, TURNS=3, PITCH=.088;
  const LW=2.74,LH=LW*4/3,LY=3.11,RECESS=.035;
  const faceZ=x=>.95*Math.pow(1-Math.pow(Math.min(1,Math.abs(x)/2.05),6.5),1/6.5);
  const pivot=new THREE.Group(),spinner=new THREE.Group(),bottle=new THREE.Group(),capGroup=new THREE.Group();
  pivot.rotation.order='ZXY';
  scene.add(pivot); pivot.add(spinner); spinner.add(bottle);
  bottle.position.y=-BOTTLE_MID; bottle.add(capGroup);
  let fluid;
  // ---------- white highlight for the dots ----------
  // When a dot is open, the ink inside its boxes (text, drawings) glows white and the rest of the label dims a bit.
  const IMG_W = 1536, IMG_H = 2048;
  const mkHL = () => ({ amt: { value: 0 }, rects: { value: Array.from({ length: 4 }, () => new THREE.Vector4(-1, -1, -1, -1)) } });
  const HL = { front: mkHL(), back: mkHL(), band: mkHL(), cap: mkHL() };
  HL.band.rects.value[0].set(0, 0, 1, 1);
  let medalMat = null, goldMat = null;
  function patchHighlight(mat, hl) {
    mat.onBeforeCompile = sh => {
      sh.uniforms.uHi = hl.amt; sh.uniforms.uHiR = hl.rects;
      sh.fragmentShader = sh.fragmentShader
        .replace('#include <common>', '#include <common>\nuniform float uHi;\nuniform vec4 uHiR[4];')
        .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        if (uHi > 0.001) {
          float inR = 0.0;
          for (int i = 0; i < 4; i++) {
            vec4 r = uHiR[i];
            vec2 q = smoothstep(r.xy - 0.004, r.xy + 0.004, vMapUv) * (1.0 - smoothstep(r.zw - 0.004, r.zw + 0.004, vMapUv));
            inR = max(inR, q.x * q.y);
          }
          // "ink" = anything darker or greyer than the gold paper (letters, lines, the silver katanas)
          vec3 c = diffuseColor.rgb;
          float lum = dot(c, vec3(0.2126, 0.7152, 0.0722));
          float mx = max(c.r, max(c.g, c.b));
          float sat = (mx - min(c.r, min(c.g, c.b))) / max(mx, 1e-3);
          float ink = max(smoothstep(0.30, 0.12, lum), smoothstep(0.45, 0.2, sat));
          float k = inR * ink * uHi;
          diffuseColor.rgb *= 1.0 - 0.45 * uHi * (1.0 - k);
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.0), k);
          totalEmissiveRadiance += vec3(1.0) * k * 1.7;
        }`);
    };
    mat.needsUpdate = true;
  }


  const ready = new GLTFLoader().loadAsync(new URL('../assets/Andisuronno.glb',import.meta.url).href, event => {
    onProgress(event.total ? Math.min(.82,.82*event.loaded/event.total) : .42);
  }).then(async ({scene:asset})=>{
    const mesh=name=>asset.getObjectByName(name);
    const cap=mesh('Cap'), band=mesh('Neck_Seal'), glass=mesh('Glass');
    lightGlass(glass.material);
    for(const obj of [glass,mesh('Liquid'),mesh('Label_Front'),mesh('Label_Back'),band,cap]){
      obj.position.y+=4.32;
      (obj===cap ? capGroup : bottle).add(obj);
      const mat=obj.material;
      if(mat.map)mat.map.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());
    }
    // glTF textures have their origin in the upper left.
    for(const side of ['front','back']){
      const mat=bottle.getObjectByName(side==='front'?'Label_Front':'Label_Back').material;
      foil(mat);patchHighlight(mat,HL[side]);
    }
    goldMat=cap.material=cap.material.clone();
    medalMat=band.material;
    for(const mat of [goldMat,medalMat]){
      mat.emissiveMap=mat.map;mat.emissive.set(0xffffff);mat.emissiveIntensity=0;
    }
    fluid=makeFluid(bottle);
    fluid.step(1/60);
    onProgress(.91);
    if(renderer.compileAsync)await renderer.compileAsync(scene,camera);
    else renderer.compile(scene,camera);
    onProgress(1);
  });
  // ---------- "PRICELESS": drawn inside the 3D scene so it sits BEHIND the bottle ----------
  // app.js tells us where the (invisible) HTML heading is; we put the 3D word exactly there.
  const TITLE_Z = -6;
  // transparent + depth-tested: drawn after the glass, so wherever the bottle is in front, it hides the word
  const titleMat = new THREE.MeshBasicMaterial({ toneMapped: false, transparent: true, depthWrite: false, opacity: 0 });
  const titleMesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), titleMat);
  titleMesh.visible = false; titleMesh.position.z = TITLE_Z;
  scene.add(titleMesh);
  let titleRect = null, titleAspect = 1, titleAlpha = 0;
  function drawTitle(text) {
    const px = 256, font = `800 ${px}px -apple-system, BlinkMacSystemFont, "SF Pro Display", "Segoe UI", Roboto, sans-serif`;
    const c = document.createElement('canvas'), x = c.getContext('2d');
    x.font = font; x.letterSpacing = `${-.02 * px}px`;
    const m = x.measureText(text), pad = 6;
    c.width = Math.ceil(m.width) + pad * 2; c.height = Math.ceil(px * .78) + pad * 2; // cap height of the font
    x.font = font; x.letterSpacing = `${-.02 * px}px`; x.fillStyle = '#fff'; x.textBaseline = 'alphabetic';
    x.fillText(text, pad, pad + px * .74);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    titleMat.map = t; titleMat.needsUpdate = true;
    titleAspect = c.height / c.width;
  }
  drawTitle('PRICELESS');
  function placeTitle(dt) {
    titleAlpha = damp(titleAlpha, pose === POSES.buy && titleRect ? 1 : 0, pose === POSES.buy ? 4 : 10, dt);
    titleMat.opacity = titleAlpha;
    titleMesh.visible = titleAlpha > .01;
    if (!titleRect || !titleMesh.visible) return;
    const k = 2 * (CAM_Z - TITLE_Z) * Math.tan(FOV * Math.PI / 360) / innerHeight; // world units per CSS pixel at that depth
    const w = titleRect.w * k;
    titleMesh.scale.set(w, w * titleAspect, 1);
    titleMesh.position.x = (titleRect.x + titleRect.w / 2 - innerWidth / 2) * k + (1 - titleAlpha) * .8;
    titleMesh.position.y = -(titleRect.y + titleRect.h / 2 - innerHeight / 2) * k;
  }

  // ---------- layout ----------
  let H = 1, W = 1, PW = 1; // visible height / width at the bottle, and the "phone column" width
  function resize() {
    const w = innerWidth, h = innerHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.fov = FOV;
    camera.updateProjectionMatrix();
    H = 2 * CAM_Z * Math.tan(FOV * Math.PI / 360); W = H * camera.aspect; PW = Math.min(W, H * .56);
    const bh = 2 * 90 * Math.tan(FOV * Math.PI / 360);
    backdrop.scale.set(bh * Math.max(camera.aspect, .3), bh, 1);

  }
  addEventListener('resize', resize); resize();

  // ---------- motion state ----------
  let pose = POSES.splash;
  const cur = { x: 0, y: -H, s: 1, rx: pose.rx, rz: pose.rz };
  let yaw = pose.yaw, yawVel = 0, dragging = false, lastDrag = -10;
  let scrollShift = 0;                   // home > reviews scroll parallax (0..1)
  const tilt = { x: 0, y: 0, tx: 0, ty: 0 }; // phone tilt, -1..1
  let focusIdx = -1, focusStart = 0, calm = 0;
  const camPos = new THREE.Vector3(0, 0, CAM_Z), camLook = new THREE.Vector3();
  const goalPos = new THREE.Vector3(), goalLook = new THREE.Vector3();

  const wrapNear = (a, ref) => a + Math.round((ref - a) / (Math.PI * 2)) * Math.PI * 2;

  // ---------- cap: tap to unscrew and lift it ----------
  // home: tap to unscrew and set it aside. Cap dot ('show'): unscrew, lift straight up, drag to spin it 360°.
  let capT = 0, capGoal = 0, capStyle = 'home';
  let capSpin = 0, capSpinVel = 0, capDragging = false;
  const smoother = t => t * t * t * (t * (t * 6 - 15) + 10);
  const LIFT = TURNS * PITCH, SHOW_LIFT = .38;
  function placeCap() {
    if (capStyle === 'show') {
      const u = smoother(Math.min(capT / .7, 1)), q = smoother(Math.max(0, (capT - .7) / .3));
      capGroup.rotation.set(0, u * TURNS * Math.PI * 2 + capSpin, 0);
      capGroup.position.set(0, u * LIFT + q * SHOW_LIFT, 0);
      return;
    }
    const u = smoother(Math.min(capT / .6, 1));
    const q = smoother(Math.max(0, (capT - .6) / .4));
    capGroup.rotation.set(0, u * TURNS * Math.PI * 2, q * .22);
    capGroup.position.set(q * .5, u * LIFT + q * 1.5, 0);
  }
  const capFocused = () => focusIdx >= 0 && HOTSPOTS[focusIdx].id === 'cap';

  // ---------- hotspots: 3D points projected to screen pixels ----------
  const hsLocal = HOTSPOTS.map(h => ({ p: new THREE.Vector3(...h.p), n: new THREE.Vector3(...h.n) }));
  const hsScreen = HOTSPOTS.map(() => ({ x: 0, y: 0, visible: false }));
  // what the camera frames for each dot: the centre and size of its highlight boxes
  const focusInfo = HOTSPOTS.map(h => {
    const hi = h.hi || {};
    if (hi.r) {
      let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
      for (const r of hi.r) { x0 = Math.min(x0, r[0]); y0 = Math.min(y0, r[1]); x1 = Math.max(x1, r[2]); y1 = Math.max(y1, r[3]); }
      const s = hi.part === 'back' ? -1 : 1;           // the back label is turned around
      const x = ((x0 + x1) / 2 / IMG_W - .5) * LW * s, y = LY + (.5 - (y0 + y1) / 2 / IMG_H) * LH;
      return { c: new THREE.Vector3(x, y, faceZ(x) * s), n: new THREE.Vector3(0, 0, s),
        w: Math.max(1.3, (x1 - x0) / IMG_W * LW), h: Math.max(.45, (y1 - y0) / IMG_H * LH) };
    }
    return { c: new THREE.Vector3(...(hi.c || h.p)), n: new THREE.Vector3(...h.n), w: hi.w || 2, h: hi.h || 1 };
  });
  let areaTop = .6; // how much of the screen (from the top) is free above the info card
  const tmpV = new THREE.Vector3(), tmpN = new THREE.Vector3(), nMat = new THREE.Matrix3();
  function toWorld(i, outP, outN) {
    outP.copy(hsLocal[i].p); bottle.localToWorld(outP);
    nMat.getNormalMatrix(bottle.matrixWorld); outN.copy(hsLocal[i].n).applyMatrix3(nMat).normalize();
  }
  function projectHotspots() {
    for (let i = 0; i < hsLocal.length; i++) {
      toWorld(i, tmpV, tmpN);
      const facing = tmpN.dot(tmpN.clone().copy(camera.position).sub(tmpV).normalize());
      tmpV.project(camera);
      hsScreen[i].x = (tmpV.x * .5 + .5) * innerWidth;
      hsScreen[i].y = (-tmpV.y * .5 + .5) * innerHeight;
      hsScreen[i].visible = facing > .15;
    }
  }

  // ---------- main loop ----------
  const clock = new THREE.Clock();
  const damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
  const focusP = new THREE.Vector3(), focusN = new THREE.Vector3(), upW = new THREE.Vector3(), qTmp = new THREE.Quaternion();
  const goalUp = new THREE.Vector3(0, 1, 0), camUp = new THREE.Vector3(0, 1, 0);
  let onFrame = () => {};

  renderer.setAnimationLoop(() => {
    const raw = clock.getDelta(), dt = Math.min(raw, 1 / 30) || 1 / 60, t = clock.elapsedTime;

    // gentle float, plus the phone's tilt
    tilt.x = damp(tilt.x, tilt.tx, 6, dt); tilt.y = damp(tilt.y, tilt.ty, 6, dt);
    // while a dot is open (zoomed in) the bottle holds still: tilt and float drop to 4%
    calm = damp(calm, focusIdx >= 0 ? 1 : 0, 3, dt);
    const live = 1 - .96 * calm, tx = tilt.x * live, ty = tilt.y * live;
    const bob = Math.sin(t * .9) * .012 * H * live;
    const py = pose.y + (pose === POSES.home || pose === POSES.reviews ? scrollShift * .3 : 0);
    const k = 3.2;
    cur.x = damp(cur.x, pose.x * PW, k, dt);
    cur.y = damp(cur.y, py * H, k, dt);
    cur.s = damp(cur.s, pose.h * H / BOTTLE_H, k, dt);
    cur.rx = damp(cur.rx, pose.rx, k, dt);
    cur.rz = damp(cur.rz, pose.rz, k, dt);
    pivot.position.set(cur.x + ty * .02 * H, cur.y + bob - tx * .015 * H, 0);
    pivot.scale.setScalar(cur.s);
    pivot.rotation.set(cur.rx + tx * .22 + Math.sin(t * .7) * .02 * live, ty * .3, cur.rz + Math.sin(t * .5) * .015 * live);

    // turning
    if (!dragging) {
      if (focusIdx >= 0) {
        const goal = wrapNear(HOTSPOTS[focusIdx].n[2] < 0 ? Math.PI : 0, yaw);
        yawVel = 0; yaw = damp(yaw, goal, 3, dt);
      } else if (pose.spin && t - lastDrag > 2.5) {
        yawVel = damp(yawVel, .32, 1.2, dt); yaw += yawVel * dt;
      } else {
        yaw += yawVel * dt; yawVel *= Math.exp(-dt * 2.2);
        if (!pose.spin && Math.abs(yawVel) < .4 && t - lastDrag > 4) yaw = damp(yaw, wrapNear(pose.yaw, yaw), 1.6, dt);
      }
    }
    spinner.rotation.y = yaw;

    // cap: show style is quick (≈1 s off, ≈0.7 s back on); the spin settles square to the bottle before screwing back
    if (capStyle === 'show') {
      if (!capDragging) {
        if (capGoal && capFocused()) { capSpin += capSpinVel * dt; capSpinVel *= Math.exp(-dt * 2.4); }
        else { capSpinVel = 0; capSpin = damp(capSpin, Math.round(capSpin / (Math.PI / 2)) * Math.PI / 2, 9, dt); }
      }
    }
    if (capT !== capGoal || capStyle === 'show') {
      const dur = capStyle !== 'show' ? 2.8 : capGoal ? 1.05 : .7;
      const step = Math.min(raw, .1) / dur;
      capT = capGoal > capT ? Math.min(capGoal, capT + step) : Math.max(capGoal, capT - step);
      placeCap();
      if (capStyle === 'show' && capT === 0 && !capGoal) { capStyle = 'home'; capSpin = 0; placeCap(); }
    }
    scene.updateMatrixWorld();
    if (fluid) fluid.step(dt);

    // camera: normally fixed; when a dot is open it faces that spot straight on,
    // turns with the bottle so the label reads upright, and fits it into the space above the card
    if (focusIdx >= 0) {
      const f = focusInfo[focusIdx];
      focusP.copy(f.c);
      let fh = f.h;
      if (capFocused()) { const py = capGroup.position.y; focusP.y += py * .55; fh += py * 1.1; } // keep the lifted cap + the neck below it in frame
      bottle.localToWorld(focusP);
      nMat.getNormalMatrix(bottle.matrixWorld); focusN.copy(f.n).applyMatrix3(nMat).normalize();
      upW.set(0, 1, 0).applyQuaternion(bottle.getWorldQuaternion(qTmp));
      const tanH = Math.tan(FOV * Math.PI / 360), avail = Math.max(.3, areaTop - .05);
      const d = Math.max(f.w * 1.2 / (2 * tanH * camera.aspect), fh * 1.35 / (2 * tanH * avail)) * cur.s;
      const lift = (.5 - areaTop / 2) * 2 * d * tanH;  // move the spot up, into the middle of the free area
      goalLook.copy(focusP).addScaledVector(upW, -lift);
      goalPos.copy(goalLook).addScaledVector(focusN, d);
      goalUp.copy(upW);
    } else {
      goalPos.set(0, 0, CAM_Z); goalLook.set(0, 0, 0); goalUp.set(0, 1, 0);
    }
    const kc = focusIdx >= 0 ? 2.6 : 3.2;
    camPos.set(damp(camPos.x, goalPos.x, kc, dt), damp(camPos.y, goalPos.y, kc, dt), damp(camPos.z, goalPos.z, kc, dt));
    camLook.set(damp(camLook.x, goalLook.x, kc, dt), damp(camLook.y, goalLook.y, kc, dt), damp(camLook.z, goalLook.z, kc, dt));
    camUp.set(damp(camUp.x, goalUp.x, kc, dt), damp(camUp.y, goalUp.y, kc, dt), damp(camUp.z, goalUp.z, kc, dt)).normalize();
    camera.up.copy(camUp);
    camera.position.copy(camPos); camera.lookAt(camLook);
    camera.updateMatrixWorld();

    // white highlight: fades in on the part this dot is about, holds, then fades out again
    const HOLD = 3; // seconds (from the tap) the white stays before fading out
    const part = focusIdx >= 0 && t - focusStart < HOLD ? HOTSPOTS[focusIdx].hi?.part : null;
    for (const key in HL) HL[key].amt.value = damp(HL[key].amt.value, key === part ? 1 : 0, key === part ? 2.4 : 1.8, dt);
    if (medalMat) medalMat.emissiveIntensity = HL.band.amt.value * .9;
    if (goldMat) goldMat.emissiveIntensity = HL.cap.amt.value * 1.4;

    placeTitle(dt);
    projectHotspots();
    onFrame(hsScreen);
    renderer.render(scene, camera);
  });

  // ---------- public controls used by app.js ----------
  const ray = new THREE.Raycaster(), ptr = new THREE.Vector2();
  return {
    ready,
    setPose(name) { pose = POSES[name] || POSES.home; if (!pose.spin) yawVel *= .3; },
    setScroll(v) { scrollShift = v; },
    setTitleRect(r) { titleRect = r && r.w > 0 ? r : null; },
    setTilt(x, y) { tilt.tx = THREE.MathUtils.clamp(x, -1, 1); tilt.ty = THREE.MathUtils.clamp(y, -1, 1); },
    // on the cap dot, dragging spins the lifted cap instead of the bottle
    // zoomed in on a dot: the bottle can't be dragged (except the cap, on the cap dot)
    dragStart() { if (capFocused()) { capDragging = true; capSpinVel = 0; } else if (focusIdx < 0) { dragging = true; yawVel = 0; } },
    dragMove(dxPixels, dtSec) {
      const d = dxPixels / innerWidth * Math.PI * 1.6;
      if (capDragging) { capSpin += d * 1.4; capSpinVel = dtSec > 0 ? d * 1.4 / dtSec : 0; return; }
      if (!dragging) return;
      yaw += d; yawVel = dtSec > 0 ? d / dtSec : 0; lastDrag = clock.elapsedTime;
    },
    dragEnd() {
      if (capDragging) { capDragging = false; capSpinVel = THREE.MathUtils.clamp(capSpinVel, -12, 12); return; }
      if (!dragging) return;
      dragging = false; yawVel = THREE.MathUtils.clamp(yawVel, -9, 9); lastDrag = clock.elapsedTime;
    },
    hitCap(clientX, clientY) {
      ptr.set(clientX / innerWidth * 2 - 1, -clientY / innerHeight * 2 + 1);
      ray.setFromCamera(ptr, camera);
      return ray.intersectObject(capGroup, true).length > 0;
    },
    toggleCap() { if (capStyle === 'show') return false; capGoal = capGoal ? 0 : 1; return !!capGoal; },
    closeCap() { capGoal = 0; },
    focus(i) {
      focusIdx = i; focusStart = clock.elapsedTime; capDragging = false;
      if (capFocused()) {
        if (capStyle !== 'show') { capStyle = 'show'; capT = Math.min(capT, .7); } // (from home's set-aside pose: drop straight onto the neck)
        capGoal = 1;
      } else if (capStyle === 'show') capGoal = 0; // another dot / closed: screw it back on

      const hi = i >= 0 ? HOTSPOTS[i].hi : null;
      if (hi?.r && HL[hi.part]) HL[hi.part].rects.value.forEach((v, k) => {
        const r = hi.r[k]; // pixels on the label image → 0..1 texture coordinates
        r ? v.set(r[0] / IMG_W, r[1] / IMG_H, r[2] / IMG_W, r[3] / IMG_H) : v.set(-1, -1, -1, -1);
      });
    },
    setFocusArea(fracFromTop) { areaTop = fracFromTop; },
    onFrame(fn) { onFrame = fn; }
  };
}
