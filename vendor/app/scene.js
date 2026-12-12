// A 3D tér: egy fehér, lekerekített sarkú rácsszoba (three.js), benne a munkák
// lebegő kártyái és egy procedurális űrhajós. A fizika matter-js (2D merev testek,
// három mélységi rétegben), a megjelenítés 3D: a testek a saját rétegük z síkjában
// mozognak, a kártyák hajlanak és pörögnek, a figura csuklós ragdoll.
// Gravitáció: minden leesik és a padlón megáll. Nulla gravitáció: minden lebeg.

import * as THREE from '../three/three.subset.min.js';
import { drawCard, SHAPES, ACCENT } from './textures.js';

const M = window.Matter;
const { Engine, Bodies, Body, Composite, Constraint, Events, Sleeping } = M;

const S = 100;                       // matter egység / világ egység
const LAYERS = [-1.6, 0, 1.25];      // hátsó, középső, első réteg z-je
const CAT_WALL = 1, CAT_HERO = 16, CAT_L = [2, 4, 8];
const FOV = 30, TAN = Math.tan(THREE.MathUtils.degToRad(FOV / 2));
const STEP = 1000 / 60;
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;
const rnd = (a, b) => a + Math.random() * (b - a);
const ease = t => 1 - Math.pow(1 - clamp(t, 0, 1), 3);

// ------------------------------------------------------------ shaderek
const CARD_VS = `
uniform float uBend; uniform float uHalfW;
varying vec2 vUv; varying vec3 vN;
void main(){
  vUv = uv;
  vec3 p = position;
  float xn = p.x / uHalfW;
  p.z += uBend * xn * xn * uHalfW;
  vN = normalize(normalMatrix * normalize(vec3(-2.0 * uBend * xn, 0.0, 1.0)));
  gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
}`;
const CARD_FS = `
uniform sampler2D map; uniform float uReveal; uniform vec2 uSize; uniform float uRadius;
uniform vec3 uAccent; uniform float uSeed; uniform float uHover;
varying vec2 vUv; varying vec3 vN;
float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7)) + uSeed * 17.31) * 43758.5453); }
void main(){
  vec2 q = (vUv - 0.5) * uSize;
  vec2 d = abs(q) - (uSize * 0.5 - uRadius);
  if (length(max(d, 0.0)) + min(max(d.x, d.y), 0.0) - uRadius > 0.0) discard;
  vec2 grid = vec2(16.0, floor(16.0 * uSize.y / uSize.x + 0.5));
  vec2 cell = floor(vUv * grid);
  float h = hash(cell);
  float front = uReveal * 1.5 - (1.0 - (cell.y + 0.5) / grid.y) * 0.5;
  float vis = front - h;
  if (vis < 0.0) discard;
  float edge = uReveal < 0.999 ? 1.0 - smoothstep(0.0, 0.28, vis) : 0.0;
  vec2 uv = edge > 0.001 ? (cell + 0.5) / grid : vUv;
  vec3 col = texture2D(map, uv).rgb;
  col = mix(col, uAccent, edge * step(0.45, hash(cell + 3.7)));
  vec3 n = normalize(vN);
  if (!gl_FrontFacing) { col = vec3(0.905); n = -n; }
  float l = clamp(dot(n, normalize(vec3(-0.35, 0.45, 0.82))), 0.0, 1.0);
  col *= 0.88 + 0.12 * l;
  col = mix(col, col * 0.92, uHover * 0.0);
  gl_FragColor = vec4(col, 1.0);
}`;

function hexToLinear(hex) { const c = new THREE.Color(hex); return new THREE.Vector3(c.r, c.g, c.b); }

// a figura anyagaiba fűzött pixeles "materializálódás"
function dissolve(mat, U) {
  mat.onBeforeCompile = sh => {
    sh.uniforms.uReveal = U.reveal; sh.uniforms.uTopY = U.top; sh.uniforms.uSpan = U.span; sh.uniforms.uAcc = U.acc;
    sh.vertexShader = 'varying vec3 vWP;\n' + sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n vWP = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    sh.fragmentShader = 'varying vec3 vWP; uniform float uReveal; uniform float uTopY; uniform float uSpan; uniform vec3 uAcc; float xdEdge = 0.0;\nfloat xdHash(vec3 p){ return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }\n' +
      sh.fragmentShader
        .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
  if (uReveal < 0.999) {
    vec3 cell = floor(vWP * 9.0);
    float hh = xdHash(cell);
    float t = clamp((uTopY - vWP.y) / uSpan, 0.0, 1.0);
    float vis = uReveal * 1.5 - t * 0.5 - hh;
    if (vis < 0.0) discard;
    xdEdge = (1.0 - smoothstep(0.0, 0.25, vis)) * step(0.4, xdHash(cell + 2.3));
  }`)
        .replace('#include <dithering_fragment>', '#include <dithering_fragment>\n gl_FragColor.rgb = mix(gl_FragColor.rgb, uAcc, xdEdge);');
  };
}

// ------------------------------------------------------------ a szoba
function roomLines(R) {
  const { wallX: W, floorY: F, ceilY: C, back: zb, front: zf } = R;
  const r = 1.05, seg = 10, pts = [];
  const push = (a, b) => pts.push(a.x, a.y, a.z, b.x, b.y, b.z);
  const poly = arr => { for (let i = 0; i < arr.length - 1; i++) push(arr[i], arr[i + 1]); };
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  // keresztmetszet (lekerekített téglalap) a z mélységben
  const profile = z => {
    const o = [], cy = (F + C) / 2, hy = (C - F) / 2;
    const corners = [[W - r, hy - r, 0], [-(W - r), hy - r, Math.PI / 2], [-(W - r), -(hy - r), Math.PI], [W - r, -(hy - r), Math.PI * 1.5]];
    for (const [cx, cyy, a0] of corners) for (let i = 0; i <= seg; i++) { const a = a0 + (i / seg) * Math.PI / 2; o.push(V(cx + Math.cos(a) * r, cy + cyy + Math.sin(a) * r, z)); }
    o.push(o[0]);
    return o;
  };
  const depthStep = 2.2;
  for (let z = zb + r; z < zf; z += depthStep) poly(profile(z));
  // U alakú vonalak: padló -> hátfal -> mennyezet, x szerint
  const arc = (p0, axis, sign, zStart) => { // a hátsó él lekerekítése
    const o = [];
    for (let i = 0; i <= seg; i++) { const a = (i / seg) * Math.PI / 2; o.push(V(p0.x + (axis === 'x' ? sign * (1 - Math.cos(a)) * r : 0), p0.y + (axis === 'y' ? sign * (1 - Math.cos(a)) * r : 0), zStart - Math.sin(a) * r)); }
    return o;
  };
  const gx = 1.5;
  for (let x = -Math.floor((W - r) / gx) * gx; x <= W - r + 1e-6; x += gx) {
    const path = [V(x, F, zf), V(x, F, zb + r), ...arc(V(x, F, zb + r), 'y', 1, zb + r).slice(1), V(x, C - r, zb), ...arc(V(x, C, zb + r), 'y', -1, zb + r).reverse().slice(0, -1), V(x, C, zb + r), V(x, C, zf)];
    poly(path);
  }
  const gy = 1.5, cy = (F + C) / 2;
  for (let y = cy - Math.floor(((C - F) / 2 - r) / gy) * gy; y <= C - r + 1e-6; y += gy) {
    if (y < F + r - 1e-6) continue;
    const path = [V(-W, y, zf), V(-W, y, zb + r), ...arc(V(-W, y, zb + r), 'x', 1, zb + r).slice(1), V(W - r, y, zb), ...arc(V(W, y, zb + r), 'x', -1, zb + r).reverse().slice(0, -1), V(W, y, zb + r), V(W, y, zf)];
    poly(path);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
  return g;
}

// ------------------------------------------------------------ a figura
function buildHero(HS, U) {
  const mats = {
    suit: new THREE.MeshStandardMaterial({ color: '#1f1f1f', roughness: 0.64, metalness: 0.0 }),
    trim: new THREE.MeshStandardMaterial({ color: '#343434', roughness: 0.5 }),
    soft: new THREE.MeshStandardMaterial({ color: '#2a2a2a', roughness: 0.85 }),
    visor: new THREE.MeshStandardMaterial({ color: '#050505', roughness: 0.12, metalness: 0.3 }),
    acc: new THREE.MeshStandardMaterial({ color: ACCENT, roughness: 0.45, emissive: ACCENT, emissiveIntensity: 0.12 }),
    light: new THREE.MeshStandardMaterial({ color: '#d9d9d9', roughness: 0.55 }),
  };
  Object.values(mats).forEach(m => dissolve(m, U));
  const cap = (r, len, m) => new THREE.Mesh(new THREE.CapsuleGeometry(r * HS, len * HS, 6, 16), m);
  const parts = {};
  const mk = (name, build) => { const g = new THREE.Group(); build(g); parts[name] = g; return g; };

  mk('torso', g => {
    const t = cap(0.31, 0.24, mats.suit); t.scale.z = 0.82; g.add(t);
    const chest = new THREE.Mesh(new THREE.BoxGeometry(0.3 * HS, 0.17 * HS, 0.06 * HS), mats.light); chest.position.set(0, 0.12 * HS, 0.25 * HS); g.add(chest);
    const ledm = new THREE.Mesh(new THREE.BoxGeometry(0.07 * HS, 0.035 * HS, 0.02 * HS), mats.acc); ledm.position.set(-0.07 * HS, 0.12 * HS, 0.285 * HS); g.add(ledm);
    const pack = new THREE.Mesh(new THREE.BoxGeometry(0.5 * HS, 0.62 * HS, 0.26 * HS), mats.trim); pack.position.set(0, 0.04 * HS, -0.3 * HS); g.add(pack);
    const strip = new THREE.Mesh(new THREE.BoxGeometry(0.04 * HS, 0.4 * HS, 0.02 * HS), mats.acc); strip.position.set(0.17 * HS, 0.04 * HS, -0.165 * HS); g.add(strip);
    const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.315 * HS, 0.315 * HS, 0.07 * HS, 24), mats.trim); belt.scale.z = 0.84; belt.position.y = -0.26 * HS; g.add(belt);
    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.17 * HS, 0.05 * HS, 8, 24), mats.trim); collar.rotation.x = Math.PI / 2; collar.position.y = 0.44 * HS; g.add(collar);
  });
  mk('head', g => {
    const h = new THREE.Mesh(new THREE.SphereGeometry(0.33 * HS, 32, 24), mats.suit); g.add(h);
    const v = new THREE.Mesh(new THREE.SphereGeometry(0.338 * HS, 32, 16, Math.PI / 2 - 0.95, 1.9, 1.02, 0.9), mats.visor); g.add(v);
    const glint = new THREE.Mesh(new THREE.SphereGeometry(0.341 * HS, 16, 6, Math.PI / 2 + 0.25, 0.35, 1.12, 0.12), mats.acc); g.add(glint);
    for (const s of [-1, 1]) { const e = new THREE.Mesh(new THREE.CylinderGeometry(0.09 * HS, 0.09 * HS, 0.06 * HS, 20), mats.trim); e.rotation.z = Math.PI / 2; e.position.x = s * 0.33 * HS; g.add(e); }
    const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.012 * HS, 0.012 * HS, 0.22 * HS, 6), mats.trim); ant.position.set(0.2 * HS, 0.32 * HS, -0.05 * HS); ant.rotation.z = -0.5; g.add(ant);
    const tip = new THREE.Mesh(new THREE.SphereGeometry(0.03 * HS, 10, 8), mats.acc); tip.position.set(0.255 * HS, 0.42 * HS, -0.05 * HS); g.add(tip);
  });
  for (const s of ['L', 'R']) {
    mk('ua' + s, g => { g.add(cap(0.1, 0.29, mats.suit)); const p = new THREE.Mesh(new THREE.SphereGeometry(0.13 * HS, 16, 12), mats.trim); p.position.y = 0.2 * HS; g.add(p); });
    mk('fa' + s, g => { g.add(cap(0.09, 0.3, mats.suit)); const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.105 * HS, 0.105 * HS, 0.06 * HS, 16), mats.trim); cuff.position.y = -0.18 * HS; g.add(cuff); const gl = new THREE.Mesh(new THREE.SphereGeometry(0.115 * HS, 16, 12), mats.soft); gl.position.y = -0.27 * HS; gl.scale.set(1, 1.15, 0.9); g.add(gl); });
    mk('th' + s, g => { g.add(cap(0.13, 0.3, mats.suit)); });
    mk('sh' + s, g => {
      g.add(cap(0.11, 0.33, mats.suit));
      const knee = new THREE.Mesh(new THREE.SphereGeometry(0.125 * HS, 14, 10), mats.trim); knee.position.y = 0.24 * HS; g.add(knee);
      const boot = new THREE.Mesh(new THREE.CapsuleGeometry(0.12 * HS, 0.16 * HS, 6, 14), mats.acc); boot.rotation.x = Math.PI / 2; boot.position.set(0, -0.31 * HS, 0.07 * HS); boot.scale.set(1.05, 1, 0.9); g.add(boot);
      const sole = new THREE.Mesh(new THREE.BoxGeometry(0.24 * HS, 0.05 * HS, 0.4 * HS), mats.light); sole.position.set(0, -0.415 * HS, 0.07 * HS); g.add(sole);
    });
  }
  return { parts, mats };
}

// ------------------------------------------------------------ a jelenet
export function createScene(canvas, opts) {
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: 'high-performance' });
  } catch (e) { return null; }
  if (!renderer.getContext()) return null;
  const reduce = !!opts.reduce;
  renderer.setClearColor(0xffffff, 1);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 80);
  scene.add(new THREE.HemisphereLight(0xffffff, 0xcfcfcf, 1.7));
  const key = new THREE.DirectionalLight(0xffffff, 2.3); key.position.set(-3, 5, 7); scene.add(key);
  const rim = new THREE.DirectionalLight(0xffffff, 1.4); rim.position.set(4, 3, -5); scene.add(rim);

  const engine = Engine.create({ enableSleeping: true, positionIterations: 8, velocityIterations: 6, constraintIterations: 4 });
  engine.gravity.y = 0; engine.gravity.scale = 0.00085;
  const world = engine.world;

  const R = { wallX: 6, floorY: -3.3, ceilY: 3.9, back: -5, front: 16, camZ: 14, size: 1, halfH: 3.75 };
  const lineMat = new THREE.LineBasicMaterial({ color: 0xdcdcdc });
  let room = null;
  const walls = [];
  const shadowTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'); const g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); const t = new THREE.CanvasTexture(c); return t; })();
  const shadowGeo = new THREE.PlaneGeometry(1, 1); shadowGeo.rotateX(-Math.PI / 2);
  const mkShadow = () => { const m = new THREE.Mesh(shadowGeo, new THREE.MeshBasicMaterial({ map: shadowTex, color: 0x000000, transparent: true, opacity: 0, depthWrite: false })); m.renderOrder = -1; scene.add(m); return m; };

  const halfHAt = z => (R.camZ - z) * TAN;
  const halfWAt = z => halfHAt(z) * camera.aspect;

  function layout() {
    const w = innerWidth, h = innerHeight, aspect = w / h;
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
    renderer.setSize(w, h, false);
    camera.aspect = aspect;
    const halfH0 = Math.max(3.75, 3.05 / aspect);
    R.halfH = halfH0;
    R.camZ = halfH0 / TAN;
    camera.position.set(0, 0, R.camZ); camera.lookAt(0, 0, 0); camera.updateProjectionMatrix();
    R.wallX = halfWAt(0) * 0.995;
    R.floorY = -halfHAt(LAYERS[2]) * 0.955;
    R.ceilY = halfHAt(0) * 1.03;
    R.front = R.camZ + 2;
    R.back = LAYERS[0] - 3.2;
    R.size = clamp(R.wallX / 6, 0.62, 1.12);
    R.portrait = aspect < 0.9;
    if (room) { scene.remove(room); room.geometry.dispose(); }
    room = new THREE.LineSegments(roomLines(R), lineMat); scene.add(room);
    // falak
    walls.forEach(b => Composite.remove(world, b)); walls.length = 0;
    const T = 2000, W = R.wallX * S, F = -R.floorY * S, C = -R.ceilY * S;
    const o = { isStatic: true, restitution: 0.3, friction: 0.6, collisionFilter: { category: CAT_WALL, mask: 0xffff } };
    walls.push(Bodies.rectangle(0, F + T / 2, W * 4, T, o), Bodies.rectangle(0, C - T / 2, W * 4, T, o), Bodies.rectangle(-W - T / 2, (F + C) / 2, T, (F - C) * 4, o), Bodies.rectangle(W + T / 2, (F + C) / 2, T, (F - C) * 4, o));
    Composite.add(world, walls);
    // ami kívül rekedt, visszakerül
    for (const b of Composite.allBodies(world)) {
      if (b.isStatic) continue;
      const x = clamp(b.position.x, -W + 40, W - 40), y = clamp(b.position.y, C + 40, F - 40);
      if (x !== b.position.x || y !== b.position.y) Body.setPosition(b, { x, y });
    }
    setWallBounce(zeroG);
  }
  function setWallBounce(z) { walls.forEach(w => { w.restitution = z ? 0.85 : 0.25; }); }

  // ---------------- kártyák
  const cards = new Map(); // slug -> card
  const texCache = new Map();
  const ACC = hexToLinear(ACCENT);
  let seedN = 0;
  function texFor(it) {
    let t = texCache.get(it.slug);
    if (!t) {
      const cv = drawCard(it, 1);
      t = new THREE.CanvasTexture(cv);
      t.colorSpace = THREE.NoColorSpace; t.anisotropy = 4; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter;
      t.userData = { cv };
      texCache.set(it.slug, t);
    }
    return t;
  }
  function cardDims(it) {
    const [pw, ph] = SHAPES[it.shape];
    const base = it.shape === 'l' ? 1.78 : it.shape === 'p' ? 1.08 : 1.22;
    const w = base * R.size, h = w * ph / pw;
    return [w, h];
  }
  let layerTurn = 0;
  function makeCard(it) {
    const [w, h] = cardDims(it);
    const layer = [1, 0, 2, 1, 0, 1, 2, 0][layerTurn++ % 8];
    const mat = new THREE.ShaderMaterial({
      vertexShader: CARD_VS, fragmentShader: CARD_FS, side: THREE.DoubleSide,
      uniforms: { map: { value: texFor(it) }, uReveal: { value: 0 }, uSize: { value: new THREE.Vector2(w, h) }, uRadius: { value: 0.035 }, uAccent: { value: ACC }, uSeed: { value: (seedN++ * 0.137) % 1 }, uHover: { value: 0 }, uBend: { value: 0 }, uHalfW: { value: w / 2 } },
    });
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h, 14, 1), mat);
    scene.add(mesh);
    const body = Bodies.rectangle(0, 0, w * S, h * S, {
      chamfer: { radius: 4 }, restitution: 0.22, friction: 0.55, frictionStatic: 0.9, frictionAir: 0.014, density: 0.0018,
      collisionFilter: { category: CAT_L[layer], mask: CAT_WALL | CAT_L[layer] | (layer === 1 ? CAT_HERO : 0) },
    });
    const card = { it, w, h, layer, z: LAYERS[layer] + rnd(-0.15, 0.15), body, mesh, shadow: mkShadow(), reveal: 0, revealTo: 1, revealSpeed: 1.4, delay: 0, leaving: false,
      yaw: rnd(-0.32, 0.32), pitch: rnd(-0.14, 0.14), rx: 0, ry: 0, wx: 0, wy: 0, bend: rnd(0.02, 0.07), bendNow: 0, scale: 1, hi: 0 };
    card.rx = card.pitch; card.ry = card.yaw;
    mesh.userData.card = card; body.plugin.card = card;
    cards.set(it.slug, card);
    return card;
  }
  function removeCard(card) {
    Composite.remove(world, card.body);
    scene.remove(card.mesh); card.mesh.geometry.dispose(); card.mesh.material.dispose();
    scene.remove(card.shadow); card.shadow.material.dispose();
    cards.delete(card.it.slug);
    if (grab && grab.card === card) dropGrab();
  }

  // kompozíció: a 6G-szerű elrendezés a figura körül (ezt látni lebegve és reduced motionnél)
  const SLOTS = [[-0.66, 0.6], [0.6, 0.62], [-0.5, 0.0], [0.72, 0.05], [-0.78, -0.5], [0.5, -0.56], [-0.22, 0.8], [0.3, -0.84], [-0.4, -0.78], [0.86, -0.7], [-0.9, 0.18], [0.24, 0.86], [0.9, 0.6], [-0.86, 0.86], [0.0, -0.62], [-0.62, -0.9], [0.66, 0.9], [-0.1, 0.55]];
  function slotPos(i, card) {
    const [sx, sy] = SLOTS[i % SLOTS.length];
    const hw = Math.min(halfWAt(card.z), R.wallX) - card.w * 0.25, hh = halfHAt(card.z);
    const x = clamp(sx * hw + rnd(-0.15, 0.15), -R.wallX + card.w * 0.45, R.wallX - card.w * 0.45);
    const y = clamp(sy * hh * 0.86 + rnd(-0.12, 0.12), R.floorY + card.h * 0.6, R.ceilY - card.h * 0.6);
    return { x: x * S, y: -y * S };
  }

  // ---------------- figura
  const HU = { reveal: { value: 0 }, top: { value: 2 }, span: { value: 3.4 }, acc: { value: new THREE.Color(ACCENT) } };
  let hero = null;
  function makeHero() {
    const HS = 1.22 * clamp(R.size, 0.7, 1.05);
    const { parts, mats } = buildHero(HS, HU);
    const k = HS * S; // méretarány matter egységben
    const grp = -7;
    const baseOpt = (cat = CAT_HERO) => ({ collisionFilter: { group: grp, category: cat, mask: CAT_WALL | CAT_L[1] }, friction: 0.5, frictionAir: 0.02, restitution: 0.3, density: 0.0016 });
    const x0 = 0, y0 = -R.halfH * 0.16 * S;
    const B = {
      torso: Bodies.rectangle(x0, y0, 0.62 * k, 0.86 * k, { ...baseOpt(), chamfer: { radius: 0.26 * k } }),
      head: Bodies.circle(x0, y0 - 0.74 * k, 0.32 * k, baseOpt()),
    };
    const limb = (x, y, w, h) => Bodies.rectangle(x, y, w * k, h * k, { ...baseOpt(), chamfer: { radius: w * k * 0.48 } });
    for (const [s, sx] of [['L', -1], ['R', 1]]) {
      B['ua' + s] = limb(x0 + sx * 0.27 * k, y0 - 0.13 * k, 0.2, 0.5);
      B['fa' + s] = limb(x0 + sx * 0.27 * k, y0 + 0.31 * k, 0.18, 0.48);
      B['th' + s] = limb(x0 + sx * 0.15 * k, y0 + 0.62 * k, 0.26, 0.56);
      B['sh' + s] = limb(x0 + sx * 0.15 * k, y0 + 1.1 * k, 0.22, 0.6);
    }
    const P = (x, y) => ({ x: x * k, y: y * k });
    const joint = (a, pa, b, pb) => Constraint.create({ bodyA: a, pointA: pa, bodyB: b, pointB: pb, length: 0, stiffness: 0.95, damping: 0.08 });
    const J = [];
    J.push(joint(B.torso, P(0, -0.44), B.head, P(0, 0.29)));
    const springs = [];
    // póz-rugók: a végtag disztális végét egy szülőhöz rögzített, animált pont felé húzzák
    const spring = (parent, joinLocal, L, child, distal, side, pose, stiff) => {
      const c = Constraint.create({ bodyA: parent, pointA: { x: 0, y: 0 }, bodyB: child, pointB: distal, length: 0, stiffness: stiff, damping: 0.12 });
      springs.push({ c, J: joinLocal, L, side, pose });
      return c;
    };
    // pózok fokban: [gravitációs lebegés, súlytalanság]; 0 = lefelé lóg, + = kifelé
    const POSE = {
      uaL: [[138, 14, 0.7], [104, 10, 0.5]], faL: [[-22, 10, 0.9], [18, 12, 0.6]],
      uaR: [[72, 12, 0.6], [112, 10, 0.45]], faR: [[62, 14, 0.8], [26, 12, 0.55]],
      thL: [[16, 7, 0.5], [26, 9, 0.4]], shL: [[-58, 10, 0.7], [-24, 10, 0.5]],
      thR: [[-30, 8, 0.55], [24, 9, 0.35]], shR: [[76, 10, 0.6], [30, 10, 0.45]],
    };
    for (const [s, sx] of [['L', -1], ['R', 1]]) {
      J.push(joint(B.torso, P(sx * 0.27, -0.34), B['ua' + s], P(0, -0.21)));
      J.push(joint(B['ua' + s], P(0, 0.22), B['fa' + s], P(0, -0.21)));
      J.push(joint(B.torso, P(sx * 0.15, 0.36), B['th' + s], P(0, -0.24)));
      J.push(joint(B['th' + s], P(0, 0.24), B['sh' + s], P(0, -0.25)));
      J.push(spring(B.torso, P(sx * 0.27, -0.34), 0.42 * k, B['ua' + s], P(0, 0.21), sx, POSE['ua' + s], 0.05));
      J.push(spring(B['ua' + s], P(0, 0.22), 0.42 * k, B['fa' + s], P(0, 0.22), sx, POSE['fa' + s], 0.05));
      J.push(spring(B.torso, P(sx * 0.15, 0.36), 0.48 * k, B['th' + s], P(0, 0.24), sx, POSE['th' + s], 0.06));
      J.push(spring(B['th' + s], P(0, 0.24), 0.5 * k, B['sh' + s], P(0, 0.25), sx, POSE['sh' + s], 0.06));
    }
    // a fej egyenesen marad a törzshöz képest
    J.push(Constraint.create({ bodyA: B.torso, pointA: P(0, -0.74), bodyB: B.head, pointB: { x: 0, y: 0 }, length: 0, stiffness: 0.25, damping: 0.1 }));
    const bodies = Object.values(B);
    bodies.forEach(b => { b.plugin.hero = true; b.sleepThreshold = Infinity; });
    Composite.add(world, [...bodies, ...J]);
    const Z = { torso: 0, head: 0.03, uaL: -0.2, faL: -0.22, thL: -0.12, shL: -0.14, uaR: 0.2, faR: 0.22, thR: 0.12, shR: 0.14 };
    for (const n in parts) { scene.add(parts[n]); parts[n].traverse(o => { if (o.isMesh) o.userData.hero = true; }); }
    hero = { B, J, springs, parts, mats, Z, HS, k, bodies, state: 'intro', t0: 0, antiG: 1, shadow: mkShadow(), zeroBlend: 1, mass: bodies.reduce((a, b) => a + b.mass, 0) };
  }

  // ---------------- állapot
  let zeroG = true;           // a bevezető lebegéssel indul
  let introDone = false;
  let paused = false, running = false, raf = 0, last = 0, acc = 0, clock = 0;
  let revealT = -1;
  let hovered = null, highlighted = null;
  const pointer = { x: 0, y: 0, nx: 0, ny: 0, vx: 0, vy: 0, inside: false, lastT: 0 };
  let grab = null;
  let impactCool = 0;

  // ---------------- fizika lépés előtt
  function preStep(dt) {
    const t = clock;
    if (hero) {
      const H = hero, B = H.B;
      const zb = H.zeroBlend = lerp(H.zeroBlend, zeroG ? 1 : 0, 0.03);
      // póz-rugók
      for (const s of H.springs) {
        const [g, z] = s.pose;
        const ph = (s.side + 3) * 1.3 + s.L * 0.01;
        const deg = lerp(g[0], z[0], zb) + Math.sin(t * lerp(g[2], z[2], zb) + ph) * lerp(g[1], z[1], zb);
        const a = THREE.MathUtils.degToRad(deg);
        const lx = s.J.x + s.side * Math.sin(a) * s.L, ly = s.J.y + Math.cos(a) * s.L;
        const pa = s.c.bodyA.angle, cs = Math.cos(pa), sn = Math.sin(pa);
        s.c.pointA = { x: lx * cs - ly * sn, y: lx * sn + ly * cs };
        s.c.angleA = pa;
      }
      const g = engine.gravity.y * engine.gravity.scale;
      const now = performance.now();
      if (H.state === 'tumble' && now - H.t0 > 2300) { H.state = 'recover'; H.t0 = now; opts.onHero && opts.onHero('recover'); }
      if (H.state === 'recover' && now - H.t0 > 1400) H.state = 'hover';
      const active = !grab || !grab.hero;
      if (active && (H.state === 'hover' || H.state === 'recover' || H.state === 'intro')) {
        const ramp = H.state === 'recover' ? ease((now - H.t0) / 1100) : 1;
        H.antiG = ramp;
        for (const b of H.bodies) b.force.y -= b.mass * g * ramp;
        const T = B.torso, tx = Math.sin(t * 0.21) * 0.5 * S, ty = -(R.halfH * (R.portrait ? 0.1 : 0.16) + Math.sin(t * 0.7) * 0.09) * S;
        const k = (zeroG ? 0.0004 : 0.0022) * ramp, c = (zeroG ? 0.01 : 0.05) * ramp;
        Body.setVelocity(T, { x: T.velocity.x * (1 - c) + (tx - T.position.x) * k, y: T.velocity.y * (1 - c) + (ty - T.position.y) * k });
        if (!zeroG) Body.setAngularVelocity(T, T.angularVelocity * (1 - 0.08 * ramp) - wrap(T.angle - Math.sin(t * 0.37) * 0.12) * 0.014 * ramp);
        else Body.setAngularVelocity(T, T.angularVelocity * 0.995 + (Math.abs(T.angularVelocity) < 0.002 ? 0.00004 : 0));
      }
    }
    // a kártyák a súlytalanságban sem állnak meg teljesen
    if (zeroG && !reduce) {
      for (const c of cards.values()) {
        const b = c.body, v = b.velocity, sp = Math.hypot(v.x, v.y);
        if (sp < 0.35 && !(grab && grab.body === b)) Body.setVelocity(b, { x: v.x + rnd(-0.03, 0.03), y: v.y + rnd(-0.03, 0.03) });
      }
    }
    // húzás közben a cél követi a kurzort
    if (grab) {
      const p = planePoint(grab.z);
      if (p) grab.c.pointA = { x: p.x * S, y: -p.y * S };
    }
  }
  function postStep() {
    // sebességkorlát, hogy semmi ne repüljön át a falon
    for (const b of Composite.allBodies(world)) {
      if (b.isStatic) continue;
      const v = b.velocity, sp = Math.hypot(v.x, v.y), max = 55;
      if (sp > max) Body.setVelocity(b, { x: v.x / sp * max, y: v.y / sp * max });
    }
  }

  // ---------------- egér, érintés
  const ray = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  const tmpPlane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
  const tmpV = new THREE.Vector3();
  function setNdc(cx, cy) { ndc.set((cx / innerWidth) * 2 - 1, -(cy / innerHeight) * 2 + 1); ray.setFromCamera(ndc, camera); }
  function planePoint(z) { tmpPlane.constant = -z; return ray.ray.intersectPlane(tmpPlane, tmpV) ? tmpV.clone() : null; }
  function pick(cx, cy) {
    setNdc(cx, cy);
    const objs = [];
    for (const c of cards.values()) if (!c.leaving && c.reveal > 0.5) objs.push(c.mesh);
    if (hero && HU.reveal.value > 0.6) for (const n in hero.parts) objs.push(hero.parts[n]);
    const hit = ray.intersectObjects(objs, true)[0];
    if (!hit) return null;
    if (hit.object.userData.card) return { card: hit.object.userData.card, point: hit.point };
    let o = hit.object; while (o && !o.userData.part) o = o.parent;
    return { hero: true, part: o ? o.userData.part : 'torso', point: hit.point };
  }
  function startGrab(h, cx, cy) {
    let body, z;
    if (h.card) { body = h.card.body; z = h.card.z; }
    else { body = hero.B[h.part] || hero.B.torso; z = hero.Z[h.part] || 0; }
    setNdc(cx, cy);
    const p = planePoint(z) || h.point;
    const mx = p.x * S, my = -p.y * S;
    const off = { x: mx - body.position.x, y: my - body.position.y };
    const c = Constraint.create({ pointA: { x: mx, y: my }, bodyB: body, pointB: off, length: 0, stiffness: h.hero ? 0.12 : 0.18, damping: 0.1 });
    Composite.add(world, c);
    Sleeping.set(body, false);
    grab = { c, body, z, card: h.card || null, hero: !!h.hero };
    if (h.hero) { hero.state = 'grabbed'; }
    if (h.card && zeroG) { /* a pörgés megáll, amíg fogod */ h.card.wx *= 0.2; h.card.wy *= 0.2; }
    opts.onGrab && opts.onGrab(true, h.card ? h.card.it : 'hero');
  }
  function dropGrab() {
    if (!grab) return;
    Composite.remove(world, grab.c);
    const b = grab.body, v = b.velocity, sp = Math.hypot(v.x, v.y);
    if (sp > 42) Body.setVelocity(b, { x: v.x / sp * 42, y: v.y / sp * 42 });
    if (grab.hero && hero) { hero.state = zeroG ? 'float' : 'tumble'; hero.t0 = performance.now(); }
    if (grab.card && zeroG) { grab.card.wx = rnd(-0.6, 0.6); grab.card.wy = rnd(-0.6, 0.6); }
    grab = null;
    opts.onGrab && opts.onGrab(false);
  }
  let down = null;
  canvas.addEventListener('pointerdown', e => {
    if (e.button !== 0 || !running) return;
    const h = pick(e.clientX, e.clientY);
    down = { x: e.clientX, y: e.clientY, t: performance.now(), h };
    if (h && !reduce) { startGrab(h, e.clientX, e.clientY); try { canvas.setPointerCapture(e.pointerId); } catch (_) {} }
  });
  const onMove = e => {
    const now = performance.now(), dt = Math.max(8, now - pointer.lastT);
    pointer.vx = (e.clientX - pointer.x) / dt; pointer.vy = (e.clientY - pointer.y) / dt;
    pointer.x = e.clientX; pointer.y = e.clientY; pointer.lastT = now;
    pointer.nx = (e.clientX / innerWidth) * 2 - 1; pointer.ny = -(e.clientY / innerHeight) * 2 + 1;
    if (grab) { setNdc(e.clientX, e.clientY); return; }
    if (e.target !== canvas) { if (hovered) { hovered = null; opts.onHover && opts.onHover(null); } return; }
    const h = pick(e.clientX, e.clientY);
    const key = h ? (h.card ? h.card.it.slug : 'hero') : null;
    if (key !== (hovered && hovered.key)) { hovered = h ? { key, h } : null; }
    opts.onHover && opts.onHover(h ? (h.card ? h.card.it : 'hero') : null, e.clientX, e.clientY);
    // "szél": a gyorsan mozgó kurzor meglöki, amin átsöpör
    if (!reduce && Math.hypot(pointer.vx, pointer.vy) > 0.6) wind(e.clientX, e.clientY);
  };
  addEventListener('pointermove', onMove, { passive: true });
  const onUp = e => {
    if (!down) return;
    const d = down; down = null;
    const moved = Math.hypot(e.clientX - d.x, e.clientY - d.y), quick = performance.now() - d.t < 380;
    dropGrab();
    if (d.h && moved < 7 && quick) opts.onClick && opts.onClick(d.h.card ? d.h.card.it : 'hero');
  };
  addEventListener('pointerup', onUp);
  addEventListener('pointercancel', () => { down = null; dropGrab(); });
  canvas.addEventListener('pointerleave', e => { if (!grab && e.pointerType === 'mouse') { hovered = null; opts.onHover && opts.onHover(null); } });
  function wind(cx, cy) {
    setNdc(cx, cy);
    const vx = pointer.vx * 0.9, vy = -pointer.vy * 0.9;
    const near = (b, z, r) => { const p = planePoint(z); if (!p) return; const dx = b.position.x / S - p.x, dy = -b.position.y / S - p.y; if (dx * dx + dy * dy < r * r) { Sleeping.set(b, false); Body.setVelocity(b, { x: b.velocity.x + vx * 0.5, y: b.velocity.y - vy * 0.5 }); Body.setAngularVelocity(b, b.angularVelocity + (vx * dy - vy * dx) * 0.002); } };
    for (const c of cards.values()) near(c.body, c.z, Math.max(c.w, c.h) * 0.55);
  }
  canvas.addEventListener('wheel', e => {
    if (reduce) return;
    e.preventDefault();
    const amt = clamp(e.deltaY, -120, 120) / 120;
    for (const b of Composite.allBodies(world)) {
      if (b.isStatic || b.plugin.hero) continue;
      Sleeping.set(b, false);
      Body.setVelocity(b, { x: b.velocity.x + rnd(-0.6, 0.6) * Math.abs(amt), y: b.velocity.y - amt * (zeroG ? 2.2 : 7.5) * rnd(0.6, 1.1) });
      Body.setAngularVelocity(b, b.angularVelocity + rnd(-0.02, 0.02) * Math.abs(amt));
    }
  }, { passive: false });

  // ütközések: hang
  Events.on(engine, 'collisionStart', e => {
    if (!opts.onImpact || impactCool > clock) return;
    let best = 0;
    for (const p of e.pairs) {
      const a = p.bodyA, b = p.bodyB;
      const s = Math.hypot(a.velocity.x - b.velocity.x, a.velocity.y - b.velocity.y);
      if (s > best) best = s;
    }
    if (best > 3.5) { impactCool = clock + 0.05; opts.onImpact(clamp(best / 30, 0.05, 1)); }
  });

  // ---------------- szinkron: test -> háló
  function sync(dt) {
    const now = performance.now();
    for (const c of cards.values()) {
      if (c.delay > 0) { c.delay -= dt; continue; }
      c.reveal = clamp(c.reveal + (c.revealTo > c.reveal ? dt * c.revealSpeed : -dt * 2.2), 0, 1);
      if (c.leaving && c.reveal <= 0) { removeCard(c); continue; }
      const b = c.body, m = c.mesh;
      m.position.set(b.position.x / S, -b.position.y / S, c.z);
      // 3D billegés: súlytalanságban pörög, gravitációban visszaáll a nyugalmi szögre
      if (zeroG && !reduce) { c.rx += c.wx * dt; c.ry += c.wy * dt; }
      else { c.rx = lerp(c.rx, c.pitch + Math.round((c.rx - c.pitch) / (Math.PI * 2)) * Math.PI * 2, 0.06); c.ry = lerp(c.ry, c.yaw + Math.round((c.ry - c.yaw) / (Math.PI * 2)) * Math.PI * 2, 0.06); }
      const v = b.velocity;
      m.rotation.set(c.rx + clamp(v.y * 0.01, -0.25, 0.25), c.ry - clamp(v.x * 0.01, -0.25, 0.25), -b.angle, 'ZYX');
      const flutter = clamp(Math.hypot(v.x, v.y) * 0.006, 0, 0.16) * Math.sign(v.y || 1);
      c.bendNow = lerp(c.bendNow, c.bend + flutter, 0.12);
      m.material.uniforms.uBend.value = c.bendNow;
      m.material.uniforms.uReveal.value = ease(c.reveal);
      const hi = (highlighted === c.it.slug ? 1 : 0) + (hovered && hovered.key === c.it.slug && !grab ? 0.5 : 0);
      c.hi = lerp(c.hi, hi, 0.15);
      const sc = 1 + c.hi * 0.05;
      m.scale.set(sc, sc, sc);
      // árnyék a padlón
      const above = -b.position.y / S - c.h * 0.5 - R.floorY;
      const sh = c.shadow; sh.position.set(m.position.x, R.floorY + 0.004, c.z); sh.scale.set(c.w * 1.25, 1, 0.55 + above * 0.1);
      sh.material.opacity = (zeroG ? 0.07 : 0.2) * (1 - clamp(above / 3.2, 0, 1)) * c.reveal;
    }
    if (hero) {
      const H = hero;
      for (const n in H.parts) {
        const b = H.B[n], g = H.parts[n];
        g.position.set(b.position.x / S, -b.position.y / S, H.Z[n]);
        g.rotation.z = -b.angle;
        g.userData.part = n;
      }
      H.parts.torso.rotation.y = Math.sin(clock * 0.31) * 0.32 + (zeroG ? clock * 0.0 : 0);
      H.parts.head.rotation.y = lerp(H.parts.head.rotation.y, clamp(pointer.nx * 0.7, -0.7, 0.7), 0.05);
      H.parts.head.rotation.x = lerp(H.parts.head.rotation.x, clamp(-pointer.ny * 0.35, -0.35, 0.35), 0.05);
      const T = H.B.torso, top = -H.B.head.position.y / S + 0.45 * H.HS;
      HU.top.value = top; HU.span.value = 3.3 * H.HS;
      const above = -T.position.y / S - R.floorY - 1.2 * H.HS;
      H.shadow.position.set(T.position.x / S, R.floorY + 0.004, 0); H.shadow.scale.set(1.5 * H.HS, 1, 0.6 + above * 0.1);
      H.shadow.material.opacity = (zeroG ? 0.06 : 0.2) * (1 - clamp(above / 3.5, 0, 1)) * HU.reveal.value;
      // a hátizsák csíkja felvillan, amikor visszakapcsol a "lebegés"
      H.mats.acc.emissiveIntensity = H.state === 'recover' ? 0.5 + Math.sin(now * 0.03) * 0.4 : 0.12;
    }
    if (revealT >= 0) HU.reveal.value = clamp((now - revealT) / 1700, 0, 1);
    // kamera: finom parallaxis
    const tx = pointer.nx * 0.32, ty = pointer.ny * 0.2;
    camera.position.x = lerp(camera.position.x, tx, 0.04);
    camera.position.y = lerp(camera.position.y, ty, 0.04);
    camera.lookAt(0, 0, 0);
  }

  function frame(now) {
    raf = requestAnimationFrame(frame);
    const dt = Math.min(0.05, (now - (last || now)) / 1000); last = now;
    if (paused) return;
    clock += dt;
    if (!reduce) {
      acc += dt; let n = 0;
      while (acc >= STEP / 1000 && n < 3) { preStep(STEP / 1000); Engine.update(engine, STEP); postStep(); acc -= STEP / 1000; n++; }
      if (n === 3) acc = 0;
    }
    sync(dt);
    renderer.render(scene, camera);
    opts.onRendered && opts.onRendered(canvas);
  }
  function start() { if (running) return; running = true; last = 0; raf = requestAnimationFrame(frame); }
  function stop() { running = false; cancelAnimationFrame(raf); }
  document.addEventListener('visibilitychange', () => { if (document.hidden) stop(); else if (started) start(); });
  let started = false;
  addEventListener('resize', () => { layout(); if (reduce) arrangeStatic(); });

  // ---------------- szűrők
  let currentList = [];
  function arrangeStatic() {
    let i = 0;
    for (const c of cards.values()) { if (c.leaving) continue; Body.setPosition(c.body, slotPos(i++, c)); Body.setAngle(c.body, rnd(-0.2, 0.2)); }
  }
  function setItems(list, { intro = false } = {}) {
    currentList = list;
    const want = new Set(list.map(i => i.slug));
    for (const c of cards.values()) if (!want.has(c.it.slug) && !c.leaving) { c.leaving = true; c.revealTo = 0; Composite.remove(world, c.body); }
    let k = 0, slot = 0;
    for (const it of list) {
      let c = cards.get(it.slug);
      if (c && c.leaving) { removeCard(c); c = null; }
      if (c) { slot++; continue; }
      c = makeCard(it);
      if (intro || zeroG || reduce) {
        Body.setPosition(c.body, slotPos(slot, c));
        Body.setAngle(c.body, rnd(-0.35, 0.35));
        if (!reduce) { Body.setVelocity(c.body, { x: rnd(-0.6, 0.6), y: rnd(-0.6, 0.6) }); Body.setAngularVelocity(c.body, rnd(-0.004, 0.004)); }
        c.wx = rnd(-0.35, 0.35); c.wy = rnd(-0.45, 0.45);
        c.delay = intro ? 0 : k * 0.06;
      } else {
        // felülről hullik be, egymás után
        const x = rnd(-R.wallX + c.w * 0.6, R.wallX - c.w * 0.6);
        Body.setPosition(c.body, { x: x * S, y: -(R.ceilY - c.h * 0.6 - rnd(0, 0.5)) * S });
        Body.setAngle(c.body, rnd(-0.3, 0.3));
        Body.setVelocity(c.body, { x: rnd(-1, 1), y: 0 });
        c.delay = k * 0.11;
      }
      if (zeroG) { c.body.frictionAir = 0.004; c.body.restitution = 0.7; }
      if (!intro) Composite.add(world, c.body); else c.pendingAdd = true;
      c.revealTo = intro ? 0 : 1;
      k++; slot++;
    }
  }
  function addPending() { for (const c of cards.values()) if (c.pendingAdd) { c.pendingAdd = false; Composite.add(world, c.body); } }

  function setZeroG(on, { quiet = false } = {}) {
    zeroG = on;
    engine.gravity.y = on ? 0 : 1;
    setWallBounce(on);
    for (const c of cards.values()) {
      const b = c.body; Sleeping.set(b, false);
      b.frictionAir = on ? 0.004 : 0.014; b.restitution = on ? 0.7 : 0.22;
      if (on && !reduce && !quiet) {
        Body.setVelocity(b, { x: b.velocity.x + rnd(-1.6, 1.6), y: b.velocity.y - rnd(1.2, 3.2) });
        Body.setAngularVelocity(b, rnd(-0.012, 0.012));
        c.wx = rnd(-0.5, 0.5); c.wy = rnd(-0.6, 0.6);
      }
    }
    if (hero) {
      hero.bodies.forEach(b => { b.frictionAir = on ? 0.006 : 0.02; });
      if (on) { hero.state = 'float'; if (!reduce && !quiet) { Body.setVelocity(hero.B.torso, { x: rnd(-1, 1), y: -2.2 }); Body.setAngularVelocity(hero.B.torso, rnd(-0.01, 0.01)); } }
      else if (hero.state !== 'grabbed') { hero.state = 'recover'; hero.t0 = performance.now(); }
    }
  }

  // ---------------- nyilvános felület
  layout();
  makeHero();
  hero.state = 'intro';
  return {
    canvas, renderer,
    async prepare(list) {
      setItems(list, { intro: true });
      // a kártyák rajzai a betöltő alatt készülnek, a shaderek lefordulnak
      renderer.compile(scene, camera);
      started = true; start();
      await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
    },
    reveal() {
      revealT = performance.now();
      addPending();
      let i = 0;
      const order = [...cards.values()].sort((a, b) => a.layer - b.layer);
      for (const c of order) { c.revealTo = 1; c.revealSpeed = 1.1; c.delay = 0.35 + (i++) * 0.07; }
      if (reduce) return;
      // a 6G-féle lebegő kép egy pillanatig áll, aztán bekapcsol a gravitáció
      setTimeout(() => { if (!introDone) { introDone = true; if (opts.wantZeroG && opts.wantZeroG()) { hero.state = 'float'; return; } setZeroG(false); hero.state = 'recover'; hero.t0 = performance.now(); opts.onGravity && opts.onGravity(); } }, 2700);
    },
    setItems(list) { setItems(list); if (reduce) arrangeStatic(); },
    setZeroG(on) { introDone = true; setZeroG(on); },
    isZeroG: () => zeroG,
    setPaused(p) { paused = p; if (!p) last = 0; },
    highlight(slug) {
      highlighted = slug;
      const c = slug && cards.get(slug);
      if (c && !reduce) { Sleeping.set(c.body, false); Body.setVelocity(c.body, { x: c.body.velocity.x, y: c.body.velocity.y - (zeroG ? 1.5 : 6) }); }
    },
    refreshTexture(slug) {
      const t = texCache.get(slug); if (!t) return;
      const it = (cards.get(slug) || {}).it; if (!it) return;
      drawCard(it, 1, t.userData.cv); t.needsUpdate = true;
    },
    hasCard: slug => cards.has(slug),
  };
}
