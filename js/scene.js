// The 3D stage: Blender-made stations that assemble from tiles as you scroll to them.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshSurfaceSampler } from 'three/addons/math/MeshSurfaceSampler.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const clamp01 = (x) => Math.min(1, Math.max(0, x));
const smooth = (a, b, x) => { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); };

// world layout; each station's centre and size are measured from the model at load (see frameOf)
const ST = {
  hero: { pos: V(0, 0, 0) },
  pitwall: { pos: V(9, -5, -7) },
  flashpet: { pos: V(-9, -10, -12) },
  machine: { pos: V(8, -16, -18) },
  vivara: { pos: V(-5, -21, -9) },
};
const ORDER = ['hero', 'pitwall', 'flashpet', 'machine', 'vivara'];
// in the studio section the stations fly together into the same composition as the Blender still
const HUB = V(0, -12, -4);
const STUDIO_MID_X = 1.8; // middle of the cluster's width, from flashpet's left edge to the machine's right
const CLUSTER = { hero: V(-1.6, 3, -6), pitwall: V(3.4, 2.4, -2), flashpet: V(-3, -2, 1.5), machine: V(5.8, -1.5, -5), vivara: V(1.1, -1, 3) };
const SCREENS = {
  SCR_pitwall: ['media/pitwall-demo.mp4', 'media/pitwall-demo.webp', 3], // third value: seconds of title card to skip
  SCR_flashpet: ['media/flashpet-demo.mp4', 'media/flashpet-demo.webp', 3],
  SCR_machine: [null, 'media/machine-today.webp'], // stills from the tool's demo profile (invented businesses)
  SCR_machine_phone: [null, 'media/machine-phone.webp'],
};
const BLANK = new Set(['SCR_royal', 'SCR_wilstone']);
// tiles each station assembles from, in its chapter's colours; the GG is built from all of them
const TILES = {
  hero: [0xffd23f, 0x8476ff, 0xff4fa0, 0x50c8ff], pitwall: [0x8476ff, 0xb9b0ff, 0xffffff, 0x4540b8],
  flashpet: [0xff4fa0, 0xffa3cf, 0xffffff, 0xad2a78], machine: [0xff6b01, 0xf8edd2, 0xffb37a, 0x2a6c6e],
  vivara: [0x50c8ff, 0xa5e3ff, 0xffffff, 0x167fae],
};
const GREG_SHARE = 0.56, GREG_MIN = 0.6, GREG_MAX = 1.05; // his height as a share of the object beside him; the figure is 2 units tall in the file

export async function start({ tier }) {
  const phone = tier === 'phone';
  const forced = /[?&]tier=/.test(location.search);
  const canvas = document.getElementById('gl');
  // transparent: the page's chapter colour is the ground, the objects are drawn over it
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: !phone, alpha: true, powerPreference: 'high-performance' });
  renderer.setClearColor(0x000000, 0);
  let dpr = Math.min(devicePixelRatio, phone ? 1.5 : 1.75);
  renderer.setPixelRatio(dpr);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.1;

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.55;
  const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 120);
  scene.add(camera);
  const key = new THREE.DirectionalLight(0xfff1e6, 2.4); key.position.set(4, 6, 8); camera.add(key);
  const rim = new THREE.PointLight(0xdfe6ff, 40, 30, 2); rim.position.set(-6, 3, -4); camera.add(rim);
  const ember = new THREE.PointLight(0xff4fa0, 22, 26, 2); ember.position.set(3, -3, -2); camera.add(ember);

  // load the Blender scene
  const gltf = await new GLTFLoader().loadAsync('assets/scene.glb', (e) => {
    if (e.total && window.__progress) window.__progress(e.loaded / e.total * 0.85);
  });
  if (window.__abort3d) return;

  const stations = {};
  const posterLoader = new THREE.TextureLoader();
  for (const id of ORDER) {
    const root = gltf.scene.getObjectByName('ST_' + id);
    if (!root) throw new Error('missing station ' + id);
    scene.add(root);
    root.position.copy(ST[id].pos);
    const st = { id, root, a: -1, mats: [], videos: [], meshes: [] };
    root.traverse((o) => {
      if (!o.isMesh) return;
      if (BLANK.has(o.name)) { // Vivara tours are off: a dark screen, nothing to download
        o.material = new THREE.MeshBasicMaterial({ color: 0x0b1a24, toneMapped: false });
      } else if (SCREENS[o.name]) {
        const [src, poster, skip = 0] = SCREENS[o.name];
        const tex = posterLoader.load(poster); tex.colorSpace = THREE.SRGBColorSpace; tex.flipY = false;
        tex.anisotropy = 8;
        o.material = new THREE.MeshBasicMaterial({ map: tex, color: 0xd8d8d8, toneMapped: false });
        if (src) st.videos.push(makeVideo(src, o.material, skip));
      } else {
        o.material = o.material.clone(); // per-station opacity during assembly
        if (o.material.name === 'ACC_gg') { o.material.color.set(0xffbe0b); o.material.emissive.set(0xff9500); o.material.emissiveIntensity = 0.22; } // sun yellow that survives the tone mapping
      }
      st.mats.push(o.material); st.meshes.push(o);
    });
    frameOf(id, root);
    st.tiles = makeTiles(root, st.meshes, phone ? 380 : 1100, TILES[id]);
    stations[id] = st;
  }
  const ring = stations.hero.root.getObjectByName('GG_ring'); // stations were moved out of gltf.scene above
  const ring0 = ring ? ring.rotation.clone() : null;

  // no bloom: on a coloured page it greys the ground, and it costs phones the most
  const composer = null;

  // scroll bookkeeping (rects cached; recomputed on scroll/resize only)
  const sections = [...document.querySelectorAll('[data-station]')];
  const firstOf = {};
  sections.forEach((s) => { const id = s.dataset.station; if (stations[id] && !firstOf[id] && id !== 'hero') firstOf[id] = s; });
  const TOP_CHROME = 56; // phone: the corner links scroll away, so only a little air above the object, px
  let vh = innerHeight, centers = [], tops = {}, panelH = {}, contactTop = null;
  const contactEl = document.querySelector('.contact');
  const heroPanel = document.querySelector('.hero .panel');
  const measure = () => {
    vh = innerHeight;
    for (const id in firstOf) panelH[id] = firstOf[id].querySelector('.panel').offsetHeight;
    if (heroPanel) panelH.hero = heroPanel.offsetHeight; // phones fit the GG above the request card, as they fit each object above its card
    centers = sections.map((s) => { const r = s.getBoundingClientRect(); return r.top + r.height / 2 - vh / 2; });
    for (const id in firstOf) tops[id] = firstOf[id].getBoundingClientRect().top;
    if (contactEl) contactTop = contactEl.getBoundingClientRect().top;
  };
  addEventListener('scroll', measure, { passive: true });

  let lastW = 0, lastH = 0;
  function resize() {
    const w = innerWidth, h = innerHeight;
    // phone toolbars show/hide on scroll and fire resize: ignore small height-only changes
    if (phone && w === lastW && Math.abs(h - lastH) < lastH * 0.2) { measure(); return; }
    lastW = w; lastH = h;
    renderer.setSize(w, h, false);
    camera.aspect = w / h; camera.fov = camera.aspect < 1 ? 50 : 38; camera.updateProjectionMatrix();
    if (composer) { composer.setPixelRatio(dpr); composer.setSize(w, h); }
    measure();
  }
  addEventListener('resize', resize); resize();

  function pose(name) {
    if (name === 'studio') {
      // the cluster takes the half the text leaves free: the right half on wide screens,
      // the stage at the top of the section on phones (the text sheet then slides over it)
      // keyed on the tier, like the CSS: only the phone tier has a stage band above the text
      const hh = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)), hw = hh * camera.aspect, wide = !phone;
      // wide screens: a centred stage in the top part of the screen, above the full-width sheets that slide over it (as phones do)
      const d = Math.max(13, wide ? Math.max(7.4 / (hw * 0.9), 3.6 / (hh * 0.4)) : Math.max(7.5 / (hw * 1.05), 4.5 / (hh * 0.4)));
      const look = wide ? V(0, -hh * d * 0.5, 0) : V(0, -hh * d * 0.48, 0);
      // the cluster leans right (the machine's wide screen at x 5.8): centre on its middle, not on HUB, so nothing is cut at the edge
      const mid = V(STUDIO_MID_X, 0, 0);
      return { cam: HUB.clone().add(mid).add(V(0, 1, d)), look: HUB.clone().add(mid).add(look) };
    }
    const s = ST[name === 'contact' ? 'hero' : name], c = s.pos.clone().add(s.c);
    // desktop tier always lays text and object side by side (as its CSS does); phones only in landscape
    const hh = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)), hw = hh * camera.aspect, wide = !phone || camera.aspect > 1.1;
    if (!wide && panelH[name]) {
      // phone: fit the object into the gap between the top chrome and its docked text card
      const free = Math.max(140, vh - panelH[name] - 16 - TOP_CHROME);
      const dp = Math.max((s.h * vh) / (2 * hh * free * 0.86), s.w / (2 * hw * 0.88));
      const upPx = vh / 2 - (TOP_CHROME + free / 2);
      return { cam: c.clone().add(V(0, dp * 0.08, dp)), look: c.clone().add(V(0, -(upPx / (vh / 2)) * hh * dp, 0)) };
    }
    let d = Math.max((s.h * 0.6) / hh, (s.w * 0.62) / (wide ? hw * 0.55 : hw));
    if (name === 'hero') d *= wide ? 1.3 : 1.15;
    if (name === 'contact') d *= wide ? 2.4 : 2.1; // small and high: the headline owns this screen
    // push the object clear of the text: right half on wide screens, top half on tall ones
    let up = name === 'hero' ? (wide ? -0.06 : -0.3) // the GG sits right of the headline on wide screens, between it and Allow on phones
       : name === 'contact' ? (wide ? 0.66 : 0.68) : wide ? 0 : 0.36;
    // phone: the GG rides in the middle of the contact stage (42svh, see site.css), so it scrolls away with it
    if (name === 'contact' && !wide && contactTop !== null) up = (vh / 2 - (contactTop + vh * 0.21)) / (vh / 2);
    const look = c.clone().add(V(wide ? -hw * d * (name === 'hero' ? 0.46 : name === 'contact' ? -0.55 : 0.45) : 0, -hh * d * up, 0));
    return { cam: c.clone().add(V(0, d * 0.08, d)), look };
  }

  const ptr = { x: 0, y: 0, tx: 0, ty: 0 };
  addEventListener('pointermove', (e) => { ptr.tx = e.clientX / innerWidth * 2 - 1; ptr.ty = e.clientY / innerHeight * 2 - 1; }, { passive: true });

  const clock = new THREE.Clock();
  let t = 0, heroT = 0, run = !document.hidden, dead = false, raf = 0, slowFrames = 0, frames = 0, last = performance.now();
  const kick = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(loop); }; // one loop chain, ever
  function shutdown(reason) {
    if (dead) return;
    dead = true; run = false; cancelAnimationFrame(raf); pauseAll();
    renderer.dispose();
    if (reason) window.__toStatic(reason);
  }
  document.addEventListener('visibilitychange', () => { if (dead) return; run = !document.hidden; if (run) { clock.getDelta(); kick(); } else pauseAll(); });
  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); shutdown('WebGL context lost'); });
  const camPos = V(0, 0, 20), camLook = V(0, 0, 0);

  function frame(dt) {
    t += dt;
    heroT = document.documentElement.classList.contains('intro') ? 0 : heroT + dt; // the GG re-forms as the intro film lifts, so the two never show at once
    // where are we between sections?
    let i = 0;
    while (i < centers.length - 1 && centers[i + 1] <= 0) i++;
    const span = i < centers.length - 1 ? centers[i + 1] - centers[i] : 1;
    const f = i < centers.length - 1 ? smooth(phone ? 0.2 : 0.2, phone ? 0.42 : 0.8, -centers[i] / span) : 0; // phones: a short flight that lands as the next card docks, so the stage is never left empty for long
    const A = pose(sections[i].dataset.station), B = pose(sections[Math.min(i + 1, sections.length - 1)].dataset.station);
    const arc = Math.sin(Math.PI * f);
    const targetPos = A.cam.lerp(B.cam, f).add(V(ptr.x * 0.5, -ptr.y * 0.3 + arc * 1.6, arc * 3));
    const targetLook = A.look.lerp(B.look, f);
    const k = window.__snap ? 1 : 1 - Math.pow(0.0015, dt); // frame-rate independent ease; __snap is for screenshot tests
    camPos.lerp(targetPos, k); camLook.lerp(targetLook, k);
    camera.position.copy(camPos); camera.lookAt(camLook);
    ptr.x += (ptr.tx - ptr.x) * 0.05; ptr.y += (ptr.ty - ptr.y) * 0.05;
    const isStudio = (k) => sections[Math.min(k, sections.length - 1)].dataset.station === 'studio';
    const gather = THREE.MathUtils.lerp(isStudio(i) ? 1 : 0, isStudio(i + 1) ? 1 : 0, f);
    const current = f < 0.5 ? sections[i].dataset.station : sections[Math.min(i + 1, sections.length - 1)].dataset.station;

    // assembly per station
    for (const id of ORDER) {
      const st = stations[id];
      const a = id === 'hero' ? (window.__snap ? 1 : smooth(0, 1, (heroT - 0.1) / 2.2)) : clamp01((vh * (phone ? 1.15 : 1) - tops[id]) / (vh * (phone ? 0.5 : 0.85))); // done just before its section lands, so no tiles cover the work
      assemble(st, a);
      // the GG owns the first screen, joins the studio and is alone on the contact screen
      st.root.visible = st.a > 0 && (id === 'hero' ? gather > 0.05 || current === 'contact' || current === 'hero' : current !== 'contact' && current !== 'hero');
      if (id === 'vivara' && current !== 'studio') st.root.visible = false; // the Production section is a reel deck in the page, not a 3D object
      const lively = id === 'hero' ? 3.2 : 1; // the GG turns to follow the pointer or finger
      st.root.rotation.y = Math.sin(t * 0.35 + ORDER.indexOf(id)) * 0.07 * lively + ptr.x * 0.1 * lively;
      st.root.rotation.x = id === 'hero' ? ptr.y * 0.16 : 0;
      st.root.position.lerpVectors(ST[id].pos, _hub.copy(HUB).add(CLUSTER[id]).sub(ST[id].c), gather);
      st.root.position.y += Math.sin(t * 0.8 + ORDER.indexOf(id)) * 0.06;
      for (const v of st.videos) v.want(id === current || (current === 'studio' && !phone));
    }
    if (ring) ring.rotation.set(ring0.x + Math.sin(t * 0.4) * 0.22, ring0.y + Math.sin(t * 0.27) * 0.45, ring0.z); // a slow wobble around its own tilt

    if (composer) composer.render(); else renderer.render(scene, camera);
  }

  function loop() {
    if (!run || dead) return;
    if (window.__abort3d) { shutdown(); return; }
    const dt = Math.min(clock.getDelta(), 0.2);
    frame(dt);
    adapt();
    if (!dead) raf = requestAnimationFrame(loop);
  }

  // drop quality when frames run long; a phone that still struggles gets the static page
  function adapt() {
    const now = performance.now(), ft = now - last; last = now; frames++;
    if (frames < 40) return;
    slowFrames = ft > 34 ? slowFrames + 1 : Math.max(0, slowFrames - 1);
    if (slowFrames < 45) return;
    slowFrames = 0;
    if (dpr > 1) { dpr = Math.max(1, dpr * 0.7); renderer.setPixelRatio(dpr); resize(); return; }
    if (phone && !forced) shutdown('too slow on this device');
  }

  function pauseAll() { for (const id of ORDER) for (const v of stations[id].videos) v.want(false); }

  if (window.__abort3d) { renderer.dispose(); return; } // the load timeout fired while we were still starting
  renderer.compile(scene, camera);
  if (window.__progress) window.__progress(1);
  window.__scene = { renderer, stations, tier };
  kick();

  // ----- helpers -----
  function makeVideo(src, mat, skip = 0) {
    const v = document.createElement('video');
    v.muted = true; v.loop = true; v.playsInline = true; v.setAttribute('playsinline', ''); v.preload = 'none';
    let swapped = false, wanted = false;
    // the poster stays up until the film is past its title card, and each loop skips the card too
    v.addEventListener('timeupdate', () => {
      if (v.currentTime < skip) { v.currentTime = skip; return; }
      if (swapped) return; swapped = true;
      const vt = new THREE.VideoTexture(v); vt.colorSpace = THREE.SRGBColorSpace; vt.flipY = false;
      mat.map = vt; mat.needsUpdate = true;
    });
    return {
      want(on) {
        if (on === wanted) return; wanted = on;
        if (on) { if (!v.src) v.src = src; v.play().catch(() => {}); } else v.pause();
      },
    };
  }
}

// centre offset and size of a station, measured before its tiles are added
function frameOf(id, root) {
  root.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(root), size = box.getSize(new THREE.Vector3());
  ST[id].c = box.getCenter(new THREE.Vector3()).sub(root.position);
  ST[id].w = size.x; ST[id].h = size.y;
}

function glowTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const g = c.getContext('2d'), r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  r.addColorStop(0, 'rgba(255,255,255,.9)'); r.addColorStop(0.45, 'rgba(255,255,255,.25)'); r.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = r; g.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
}

const _hub = new THREE.Vector3();

const tileGeo = new THREE.BoxGeometry(1, 1, 1);
const tileMat = new THREE.MeshStandardMaterial({ metalness: 0.3, roughness: 0.35, emissive: 0x111118 });

// Sample points on the station's surfaces; each tile flies from a scattered start to its point.
function makeTiles(root, meshes, count, colors) {
  root.updateMatrixWorld(true);
  const inv = root.matrixWorld.clone().invert();
  const parts = meshes.map((m) => { const s = new MeshSurfaceSampler(m).build(); return { m, s, area: s.distribution[s.distribution.length - 1] }; });
  const total = parts.reduce((n, p) => n + p.area, 0);
  const tgt = [], src = [], delay = [], spin = [];
  const p = new THREE.Vector3(), rel = new THREE.Matrix4();
  for (const part of parts) {
    rel.multiplyMatrices(inv, part.m.matrixWorld);
    const n = Math.round(count * part.area / total);
    for (let j = 0; j < n; j++) {
      part.s.sample(p); p.applyMatrix4(rel);
      tgt.push(p.clone());
      src.push(p.clone().add(new THREE.Vector3().randomDirection().multiplyScalar(1.5 + Math.random() * 3.5)).add(new THREE.Vector3(0, -1, 1.5)));
      delay.push(Math.random() * 0.35);
      spin.push(new THREE.Euler(Math.random() * 6, Math.random() * 6, Math.random() * 6));
    }
  }
  const im = new THREE.InstancedMesh(tileGeo, tileMat, tgt.length);
  const col = new THREE.Color();
  for (let i = 0; i < tgt.length; i++) im.setColorAt(i, col.setHex(colors[i % colors.length]));
  im.frustumCulled = false; im.visible = false;
  root.add(im);
  return { im, tgt, src, delay, spin, size: 0.075 };
}

const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _p = new THREE.Vector3(), _s = new THREE.Vector3(), _e = new THREE.Euler();
function assemble(st, a) {
  if (Math.abs(a - st.a) < 0.0005) return;
  st.a = a;
  st.root.visible = a > 0;
  const T = st.tiles;
  T.im.visible = a > 0 && a < 1;
  if (T.im.visible) {
    const fade = a > 0.82 ? 1 - (a - 0.82) / 0.18 : 1;
    for (let i = 0; i < T.tgt.length; i++) {
      const k = clamp01((a - T.delay[i]) / 0.55), e = 1 - Math.pow(1 - k, 3);
      _p.lerpVectors(T.src[i], T.tgt[i], e);
      _e.set(T.spin[i].x * (1 - e), T.spin[i].y * (1 - e), T.spin[i].z * (1 - e));
      _q.setFromEuler(_e);
      _s.setScalar(T.size * fade * (0.35 + 0.65 * e));
      T.im.setMatrixAt(i, _m.compose(_p, _q, _s));
    }
    T.im.instanceMatrix.needsUpdate = true;
  }
  const r = smooth(0.7, 0.96, a);
  for (const mat of st.mats) {
    const tr = r < 1;
    if (mat.transparent !== tr) { mat.transparent = tr; mat.needsUpdate = true; }
    mat.opacity = r;
  }
  for (const m of st.meshes) m.visible = r > 0;
}
