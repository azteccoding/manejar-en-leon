'use strict';
// ============================================================
//  LEÓN AL VOLANTE — base: utilidades, render, texturas, arte
// ============================================================
const ARTE = window.ARTE || {};
const $ = s => document.querySelector(s);
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
function rng(seed) { return function () { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
let R = rng(20261209);
const elige = a => a[Math.floor(R() * a.length)];
const entre = (a, b) => a + R() * (b - a);

// ---------- Calidad (ligera = Raspberry Pi 4 / laptops modestas) ----------
const CAL = localStorage.getItem('leon-calidad') ||
  ((/aarch64|armv|raspberry/i.test(navigator.userAgent) || (navigator.hardwareConcurrency || 4) <= 4) ? 'ligera' : 'normal');
const LIG = CAL === 'ligera';
const VISTA = LIG ? 1300 : 2400;          // distancia de dibujo (m)

// ---------- Render ----------
const renderer = new THREE.WebGLRenderer({ antialias: !LIG, powerPreference: 'high-performance' });
renderer.setPixelRatio(LIG ? Math.min(devicePixelRatio, .75) : Math.min(devicePixelRatio, 1.5));
renderer.setSize(innerWidth, innerHeight);
document.body.appendChild(renderer.domElement);
const scene = new THREE.Scene();
const COLOR_CIELO = 0xc9dcea;
scene.background = new THREE.Color(COLOR_CIELO);
scene.fog = new THREE.Fog(COLOR_CIELO, VISTA * .3, VISTA);
const camera = new THREE.PerspectiveCamera(64, innerWidth / innerHeight, .3, VISTA * 1.35);
addEventListener('resize', () => { renderer.setSize(innerWidth, innerHeight); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); });

scene.add(new THREE.HemisphereLight(0xe8f2ff, 0x9a8462, .78));
const sol = new THREE.DirectionalLight(0xfff0d8, .78);
sol.position.set(-.55, 1, .35); scene.add(sol);

// ---------- Cielo (domo con degradado) y Sierra de Lobos al norte ----------
(function cielo() {
  const g = new THREE.SphereGeometry(VISTA * 1.2, 24, 12);
  const col = [], p = g.attributes.position;
  const arriba = new THREE.Color(0x3f7fc4), horiz = new THREE.Color(COLOR_CIELO), c = new THREE.Color();
  for (let i = 0; i < p.count; i++) { const y = p.getY(i) / (VISTA * 1.2); c.copy(horiz).lerp(arriba, clamp(y * 2.2, 0, 1)); col.push(c.r, c.g, c.b); }
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: false, depthWrite: false }));
  m.renderOrder = -10; m.name = 'cielo'; scene.add(m);
  // cerros: franja continua de lomas suaves, más altas hacia el norte (Sierra de Lobos)
  const pos = [], cols = [], N = 160, rad = VISTA * 1.08;
  const cA = new THREE.Color(0x8fa3b0), cB = new THREE.Color(0xb3c2cb);
  const alto = a => { const norte = Math.max(0, -Math.cos(a)); return (18 + 14 * Math.sin(a * 7 + 1) + 9 * Math.sin(a * 17 + 2) + 5 * Math.sin(a * 31) + norte * (110 + 45 * Math.sin(a * 5 + .7) + 25 * Math.sin(a * 13))) * (VISTA / 2400); };
  for (let i = 0; i < N; i++) {
    const a0 = i / N * Math.PI * 2, a1 = (i + 1) / N * Math.PI * 2, h0 = alto(a0), h1 = alto(a1);
    const b0 = [Math.sin(a0) * rad, -30, Math.cos(a0) * rad], b1 = [Math.sin(a1) * rad, -30, Math.cos(a1) * rad];
    const t0 = [Math.sin(a0) * rad, h0, Math.cos(a0) * rad], t1 = [Math.sin(a1) * rad, h1, Math.cos(a1) * rad];
    pos.push(...b0, ...t0, ...t1, ...b0, ...t1, ...b1);
    for (const y of [-30, h0, h1, -30, h1, -30]) { const cc = cA.clone().lerp(cB, clamp(1 - y / 120, 0, 1)); cols.push(cc.r, cc.g, cc.b); }
  }
  const gg = new THREE.BufferGeometry();
  gg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  gg.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
  const cerros = new THREE.Mesh(gg, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, fog: false }));
  cerros.renderOrder = -9; cerros.name = 'cerros'; scene.add(cerros);
  window.__cieloObjs = [m, cerros];
})();

// ============================================================
//  ARTE: cada textura tiene una CLAVE. Si arte.js trae una imagen
//  con esa clave, se usa la imagen; si no, se dibuja con código.
//  (Lista completa de claves en ARTE-MANEJO-LEON.md)
// ============================================================
const hayArte = k => !!ARTE[k];
const texCache = {};
function lienzo(w, h, fn) { const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), w, h); return c; }
function texImg(key) {
  if (texCache['img:' + key]) return texCache['img:' + key];
  const im = new Image(); const t = new THREE.Texture(im);
  im.onload = () => { t.needsUpdate = true; };
  im.src = ARTE[key];
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = LIG ? 1 : 4;
  return texCache['img:' + key] = t;
}
// Imagen recortada: quita el fondo blanco (si no trae transparencia) y recorta al contenido.
// Así un PNG de 1536x1024 con el objeto al centro encaja exacto en su lugar.
function texRecorte(key) {
  if (texCache['rec:' + key]) return texCache['rec:' + key];
  const t = new THREE.Texture(); t.userData = { cb: [] }; t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; t.anisotropy = LIG ? 1 : 4;
  const im = new Image();
  im.onload = () => {
    const s = Math.min(1, 1024 / Math.max(im.width, im.height)), W = Math.round(im.width * s), H = Math.round(im.height * s);
    const c = lienzo(W, H, x => x.drawImage(im, 0, 0, W, H)), x = c.getContext('2d'), d = x.getImageData(0, 0, W, H), p = d.data;
    let alfa = key.startsWith('foto-');   // fotos reales (Jorge): no se les quita el fondo blanco, se pegan tal cual
    if (!alfa) for (let i = 3; i < p.length; i += 4 * 61) if (p[i] < 250) { alfa = true; break; }
    if (!alfa) { // relleno desde las orillas sobre el blanco del fondo
      const vis = new Uint8Array(W * H), pila = [];
      const blanco = k => p[k * 4] > 232 && p[k * 4 + 1] > 232 && p[k * 4 + 2] > 232;
      for (let i = 0; i < W; i++) pila.push(i, (H - 1) * W + i); for (let j = 0; j < H; j++) pila.push(j * W, j * W + W - 1);
      while (pila.length) { const k = pila.pop(); if (vis[k] || !blanco(k)) continue; vis[k] = 1; p[k * 4 + 3] = 0; const i = k % W, j = (k / W) | 0; if (i > 0) pila.push(k - 1); if (i < W - 1) pila.push(k + 1); if (j > 0) pila.push(k - W); if (j < H - 1) pila.push(k + W); }
      x.putImageData(d, 0, 0);
    }
    let x0 = W, y0 = H, x1 = 0, y1 = 0;
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) if (p[(j * W + i) * 4 + 3] > 20) { if (i < x0) x0 = i; if (i > x1) x1 = i; if (j < y0) y0 = j; if (j > y1) y1 = j; }
    if (x1 > x0 && y1 > y0) { t.repeat.set((x1 - x0 + 1) / W, (y1 - y0 + 1) / H); t.offset.set(x0 / W, 1 - (y1 + 1) / H); }
    t.userData.asp = (x1 > x0 && y1 > y0) ? (x1 - x0 + 1) / (y1 - y0 + 1) : W / H;
    t.image = c; t.needsUpdate = true;
    (t.userData.cb || []).forEach(f => f(t)); t.userData.cb = [];
  };
  im.src = ARTE[key];
  return texCache['rec:' + key] = t;
}
function tex(key, gen) {
  if (texCache[key]) return texCache[key];
  let t;
  if (hayArte(key)) t = texImg(key);
  else { t = new THREE.CanvasTexture(gen()); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = LIG ? 1 : 4; }
  return texCache[key] = t;
}
function ruido(ctx, w, h, n, colores, tamMin = 1, tamMax = 3) {
  const r = rng(n);
  for (let i = 0; i < n; i++) { ctx.fillStyle = colores[Math.floor(r() * colores.length)]; const s = tamMin + r() * (tamMax - tamMin); ctx.fillRect(r() * w, r() * h, s, s); }
}
// texto en lienzo (letreros)
function texLetrero(txt, o = {}) {
  const key = 'letrero:' + txt + JSON.stringify(o);
  if (texCache[key]) return texCache[key];
  const w = o.w || 1024, h = o.h || 256;
  const c = lienzo(w, h, (x) => {
    x.fillStyle = o.fondo || '#0b6b3a'; x.fillRect(0, 0, w, h);
    if (o.borde !== false) { x.strokeStyle = o.bordeCol || '#fff'; x.lineWidth = h * .05; x.strokeRect(h * .06, h * .06, w - h * .12, h - h * .12); }
    x.fillStyle = o.color || '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle';
    const lineas = String(txt).split('\n');
    let fs = o.fs || h * (lineas.length > 1 ? .34 : .52);
    x.font = `${o.peso || 800} ${fs}px ${o.fuente || 'Segoe UI, Arial, sans-serif'}`;
    while (Math.max(...lineas.map(l => x.measureText(l).width)) > w * .9 && fs > 8) { fs *= .92; x.font = `${o.peso || 800} ${fs}px ${o.fuente || 'Segoe UI, Arial, sans-serif'}`; }
    lineas.forEach((l, i) => x.fillText(l, w / 2, h / 2 + (i - (lineas.length - 1) / 2) * fs * 1.12));
  });
  const t = new THREE.CanvasTexture(c); t.anisotropy = LIG ? 1 : 4;
  return texCache[key] = t;
}

// ---------- Texturas de piso ----------
const TX = {
  asf: () => tex('piso-asfalto', () => lienzo(512, 512, (x, w, h) => { x.fillStyle = '#45474b'; x.fillRect(0, 0, w, h); ruido(x, w, h, 9000, ['#3b3d40', '#505257', '#5a5b5e', '#36383a'], 1, 3); ruido(x, w, h, 40, ['rgba(30,30,30,.25)'], 20, 60); })),
  conc: () => tex('piso-concreto-hidraulico', () => lienzo(512, 512, (x, w, h) => { x.fillStyle = '#a9a8a2'; x.fillRect(0, 0, w, h); ruido(x, w, h, 7000, ['#9d9c96', '#b5b4ae', '#a3a29b'], 1, 3); x.strokeStyle = 'rgba(60,60,60,.55)'; x.lineWidth = 3; x.beginPath(); x.moveTo(0, 2); x.lineTo(w, 2); x.stroke(); })),
  bus: () => tex('piso-carril-optibus', () => lienzo(512, 512, (x, w, h) => { x.fillStyle = '#7d4a43'; x.fillRect(0, 0, w, h); ruido(x, w, h, 8000, ['#714039', '#8a564e', '#6a3c36'], 1, 3); })),
  banq: () => tex('piso-banqueta', () => lienzo(256, 256, (x, w, h) => { x.fillStyle = '#b9b3a8'; x.fillRect(0, 0, w, h); ruido(x, w, h, 2500, ['#aea89c', '#c4beb3'], 1, 2); x.strokeStyle = '#8f897e'; x.lineWidth = 2; for (let i = 0; i <= 2; i++) { x.beginPath(); x.moveTo(0, i * h / 2); x.lineTo(w, i * h / 2); x.stroke(); x.beginPath(); x.moveTo(i * w / 2, 0); x.lineTo(i * w / 2, h); x.stroke(); } })),
  cantera: () => tex('piso-cantera-rosa', () => lienzo(256, 256, (x, w, h) => { x.fillStyle = '#c99d88'; x.fillRect(0, 0, w, h); const r = rng(3); for (let j = 0; j < 8; j++) for (let i = 0; i < 4; i++) { x.fillStyle = `hsl(${14 + r() * 8},${30 + r() * 12}%,${62 + r() * 10}%)`; x.fillRect(i * 64 + (j % 2) * 32 + 1, j * 32 + 1, 62, 30); } x.fillStyle = 'rgba(0,0,0,0)'; })),
  tierra: () => tex('piso-terraceria', () => lienzo(256, 256, (x, w, h) => { x.fillStyle = '#9b7f5c'; x.fillRect(0, 0, w, h); ruido(x, w, h, 7000, ['#8a6f4e', '#a88c67', '#7d6446', '#b39874', '#6f5a40'], 1, 3); ruido(x, w, h, 60, ['rgba(70,55,38,.35)'], 6, 22); })),
  camellon: () => tex('piso-camellon-pasto', () => lienzo(256, 256, (x, w, h) => { x.fillStyle = '#5f8a3e'; x.fillRect(0, 0, w, h); ruido(x, w, h, 6000, ['#557d36', '#6c9a47', '#7a8f45', '#4d7131'], 1, 3); })),
  bordo: () => tex('piso-guarnicion', () => lienzo(128, 128, (x, w, h) => { x.fillStyle = '#c8c6bf'; x.fillRect(0, 0, w, h); ruido(x, w, h, 800, ['#b9b7b0', '#d6d4cd'], 1, 2); for (let i = 0; i < 2; i++) { x.fillStyle = '#d9b400'; x.fillRect(i * 64, 0, 32, h); } })),
  cicl: () => tex('piso-ciclovia', () => lienzo(256, 256, (x, w, h) => { x.fillStyle = '#2f8a4f'; x.fillRect(0, 0, w, h); ruido(x, w, h, 3000, ['#2a7d47', '#369457'], 1, 2); })),
  parapeto: () => tex('piso-parapeto', () => lienzo(128, 128, (x, w, h) => { x.fillStyle = '#bdbab2'; x.fillRect(0, 0, w, h); ruido(x, w, h, 900, ['#aeaba3', '#cac7bf'], 1, 2); })),
  pasto: () => tex('suelo-terreno', () => lienzo(512, 512, (x, w, h) => { x.fillStyle = '#9a9068'; x.fillRect(0, 0, w, h); ruido(x, w, h, 16000, ['#8c845d', '#a69c72', '#7f8a52', '#968a5f', '#6f7c48'], 1, 4); })),
  agua: () => tex('agua-canal', () => lienzo(256, 256, (x, w, h) => { x.fillStyle = '#3f6e6a'; x.fillRect(0, 0, w, h); ruido(x, w, h, 1500, ['#4b7d78', '#365f5b', '#5a8c86'], 2, 8); })),
};

// ============================================================
//  Constructor de geometría (junta muchas piezas en una sola malla)
// ============================================================
// ============================================================
//  MARCO LOCAL: un bloque del mapa (una plaza, un templo con su atrio…) se dibuja en sus propias coordenadas y
//  conMarco(x, z, ang, fn) lo coloca girado en el mundo. Así cada monumento se orienta según el mapa real sin reescribirlo.
//  Local → mundo: el origen local (ox, oz) cae en (x, z); el eje +z local apunta hacia el ángulo 'ang'
//  (0 = sur/+z, PI/2 = oriente/+x) y el +x local queda a su izquierda visto desde arriba (igual que marco() en hitos.js).
//  Dentro de fn todo lo que se emite (geometría, colisiones, reservas, árboles, letreros, luces, hitos) pasa por el marco.
// ============================================================
const MARCO = { on: false, x: 0, z: 0, ang: 0, c: 1, s: 0, ox: 0, oz: 0, m4: new THREE.Matrix4() };
function mwSiempre(x, z) { const lx = x - MARCO.ox, lz = z - MARCO.oz; return [MARCO.x + lx * MARCO.c + lz * MARCO.s, MARCO.z - lx * MARCO.s + lz * MARCO.c]; }
function mW(x, z) { return MARCO.on ? mwSiempre(x, z) : [x, z]; }
function mP(p) { const q = mwSiempre(p[0], p[2]); return [q[0], p[1], q[1]]; }
function conMarco(x, z, ang, fn, ox = 0, oz = 0) {
  if (MARCO.on) throw new Error('conMarco no se puede anidar');
  Object.assign(MARCO, { on: true, x, z, ang, c: Math.cos(ang), s: Math.sin(ang), ox, oz });
  MARCO.m4.makeRotationY(ang).setPosition(x, 0, z).multiply(new THREE.Matrix4().makeTranslation(-ox, 0, -oz));
  const listas = [ARBOLES, POSTES, LUCES_HITO, HITOS, IMPOSTORES, ZONAS], n0 = listas.map(l => l.length), h0 = scene.children.length;
  let r; try { r = fn(); } finally { MARCO.on = false; }
  // objetos sueltos que fn agregó a la escena con su posición local (letreros, planos de arte, agua, banderas…)
  const q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), ang);
  for (let i = h0; i < scene.children.length; i++) { const o = scene.children[i]; if (o.userData.mundo) continue; o.position.applyMatrix4(MARCO.m4); o.quaternion.premultiply(q); }
  listas.forEach((l, k) => { for (let i = n0[k]; i < l.length; i++) { const e = l[i];
    if (Array.isArray(e)) { if (l === LUCES_HITO) { const w = mwSiempre(e[0], e[2]); e[0] = w[0]; e[2] = w[1]; } else { const w = mwSiempre(e[0], e[1]); e[0] = w[0]; e[1] = w[1]; if (l === POSTES) e[2] += ang; } }
    else { const w = mwSiempre(e.x, e.z); e.x = w[0]; e.z = w[1]; if (e.ang !== undefined) e.ang += ang; } } });
  return r;
}

class Geo {
  constructor() { this.p = []; this.n = []; this.uv = []; this.c = []; this.i = []; }
  get nv() { return this.p.length / 3; }
  // cuadro con 4 vértices (orden antihorario visto desde el frente)
  quad(a, b, c, d, uv = [0, 0, 1, 0, 1, 1, 0, 1], col = [1, 1, 1]) {
    if (MARCO.on) { a = mP(a); b = mP(b); c = mP(c); d = mP(d); }
    const v0 = this.nv;
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = d[0] - a[0], vy = d[1] - a[1], vz = d[2] - a[2];
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
    for (const q of [a, b, c, d]) { this.p.push(q[0], q[1], q[2]); this.n.push(nx, ny, nz); this.c.push(col[0], col[1], col[2]); }
    this.uv.push(...uv);
    this.i.push(v0, v0 + 1, v0 + 2, v0, v0 + 2, v0 + 3);
  }
  // caja orientada: centro (x,y0 base,z), medidas, ángulo; uvEsc = metros por repetición (u,v); caras opcionales
  caja(x, y0, z, w, h, d, ang = 0, col = [1, 1, 1], uvEsc = null, sinTapa = false, sinPiso = true) {
    const c = Math.cos(ang), s = Math.sin(ang);
    const P = (lx, ly, lz) => [x + lx * c + lz * s, y0 + ly, z - lx * s + lz * c];
    const hw = w / 2, hd = d / 2;
    const A = P(-hw, 0, hd), B = P(hw, 0, hd), C = P(hw, 0, -hd), D = P(-hw, 0, -hd);
    const A2 = P(-hw, h, hd), B2 = P(hw, h, hd), C2 = P(hw, h, -hd), D2 = P(-hw, h, -hd);
    const U = (len, hh) => uvEsc ? [0, 0, len / uvEsc[0], 0, len / uvEsc[0], hh / uvEsc[1], 0, hh / uvEsc[1]] : undefined;
    this.quad(A, B, B2, A2, U(w, h), col);   // +z
    this.quad(B, C, C2, B2, U(d, h), col);   // +x
    this.quad(C, D, D2, C2, U(w, h), col);   // -z
    this.quad(D, A, A2, D2, U(d, h), col);   // -x
    if (!sinTapa) this.quad(A2, B2, C2, D2, uvEsc ? [0, 0, w / uvEsc[0], 0, w / uvEsc[0], d / uvEsc[0], 0, d / uvEsc[0]] : undefined, col);
    if (!sinPiso) this.quad(D, C, B, A, undefined, col);
  }
  agregaGeom(g, m4, col) { // agrega un BufferGeometry de three (con transform y color)
    if (MARCO.on) m4 = MARCO.m4.clone().multiply(m4);
    const gg = g.index ? g.toNonIndexed() : g.clone(); gg.applyMatrix4(m4); if (!gg.attributes.normal) gg.computeVertexNormals();
    const p = gg.attributes.position, n = gg.attributes.normal, uv = gg.attributes.uv, v0 = this.nv;
    for (let k = 0; k < p.count; k++) { this.p.push(p.getX(k), p.getY(k), p.getZ(k)); this.n.push(n.getX(k), n.getY(k), n.getZ(k)); this.uv.push(uv ? uv.getX(k) : 0, uv ? uv.getY(k) : 0); this.c.push(col[0], col[1], col[2]); this.i.push(v0 + k); }
  }
  malla(mat, nombre) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3));
    g.setIndex(this.i); g.computeBoundingSphere();
    const m = new THREE.Mesh(g, mat); if (nombre) m.name = nombre; m.userData.mundo = true; return m;   // 'mundo': sus vértices ya están en coordenadas del mundo
  }
}
// Geometría por "losas" de terreno: cada losa es una malla aparte, así la cámara
// sólo dibuja lo que tiene cerca (clave para la Raspberry Pi 4).
const LOSAS = [];
const LOSA0 = { x: -1250, z: -50 };   // origen de la cuadrícula de losas: acomodado para que cada zona (Plaza Principal, Arco-Calzada, Forum-Estadio) caiga en pocas losas
const LETREROS = [];   // letreros sueltos (ver letrero() en mundo.js)
class GeoT {
  constructor(t = 700) { this.t = t; this.m = new Map(); }
  g(x, z) { const k = Math.floor((x - LOSA0.x) / this.t) + ',' + Math.floor((z - LOSA0.z) / this.t); let g = this.m.get(k); if (!g) this.m.set(k, g = new Geo()); return g; }
  quad(a, b, c, d, uv, col) { this.g(...mW(a[0], a[2])).quad(a, b, c, d, uv, col); }
  caja(x, y0, z, ...r) { this.g(...mW(x, z)).caja(x, y0, z, ...r); }
  agregaGeom(geo, m4, col) { this.g(...mW(m4.elements[12], m4.elements[14])).agregaGeom(geo, m4, col); }
  mallas(mat, nombre) { const grp = new THREE.Group(); grp.name = nombre; grp.userData.mundo = true; for (const g of this.m.values()) { if (!g.i.length) continue; const me = g.malla(mat, nombre); grp.add(me); LOSAS.push(me); } return grp; }
}
function cullLosas() {
  const cx = camera.position.x, cz = camera.position.z, lim = VISTA * 1.02;
  for (const m of LOSAS) { const s = m.geometry.boundingSphere; m.visible = Math.hypot(s.center.x - cx, s.center.z - cz) - s.radius < (m.userData.cerca || lim); }   // userData.cerca: detalle fino que sólo se dibuja de cerca
  _frus.setFromProjectionMatrix(_pm.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
  for (const m of LETREROS) m.visible = Math.hypot(m.position.x - cx, m.position.z - cz) < m.userData.cerca;   // los letreros chicos sólo se dibujan de cerca (cada uno es una llamada de dibujo)
  for (const m of LOSAS_I) { const s = m.userData.bs; m.visible = Math.hypot(s.center.x - cx, s.center.z - cz) - s.radius < lim && _frus.intersectsSphere(s); }
}
const _frus = new THREE.Frustum(), _pm = new THREE.Matrix4();
const col3 = h => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; };
const M4 = new THREE.Matrix4();
function mat4(x, y, z, ry = 0, sx = 1, sy = 1, sz = 1, rx = 0, rz = 0) {
  const m = new THREE.Matrix4(); m.compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')), new THREE.Vector3(sx, sy, sz)); return m;
}

// ============================================================
//  Colisiones estáticas (rejilla): círculos y cajas orientadas
// ============================================================
const COL = { cel: 32, mapa: new Map() };
function colKey(ix, iz) { return ix * 73856 + iz; }
let FANTASMA = false;   // edificio que se calcula pero no se pone (ver QUITA en mundo.js)
const SUELTOS = [];   // autos estacionados del resto de la ciudad (cocheras, estacionamientos): se vuelven autos del tráfico
const FISCALIA = { c: null, s: 0, lado: 1, x: 0, z: 0 };   // la llena mundo.js; ahí apareces si te arrestan
const LOTE = { m: null, filas: [], autos: [] };   // estacionamiento de Altacia: marco local y autos anotados por mundo.js
function colAgrega(o) { // o: {x,z,r} círculo  |  {x,z,hx,hz,a} caja
  if (FANTASMA) return;
  if (MARCO.on) { const w = mwSiempre(o.x, o.z); o.x = w[0]; o.z = w[1]; if (o.a !== undefined) o.a += MARCO.ang; }
  const r = o.r || Math.hypot(o.hx, o.hz);
  const x0 = Math.floor((o.x - r) / COL.cel), x1 = Math.floor((o.x + r) / COL.cel), z0 = Math.floor((o.z - r) / COL.cel), z1 = Math.floor((o.z + r) / COL.cel);
  if (o.a !== undefined) { o.c = Math.cos(o.a); o.s = Math.sin(o.a); }
  for (let i = x0; i <= x1; i++) for (let j = z0; j <= z1; j++) { const k = colKey(i, j); let a = COL.mapa.get(k); if (!a) COL.mapa.set(k, a = []); a.push(o); }
}
// empuja un círculo fuera de los obstáculos; devuelve la normal del choque más fuerte o null
function colResuelve(p, r, yMin = -1) {
  const k = colKey(Math.floor(p.x / COL.cel), Math.floor(p.z / COL.cel));
  const a = COL.mapa.get(k); if (!a) return null;
  let mejor = null;
  for (const o of a) {
    if (o.off) continue;
    if (o.yMax !== undefined && yMin > o.yMax) continue;
    if (o.yMin !== undefined && yMin + 1.5 < o.yMin) continue;
    if (o.r) {
      const dx = p.x - o.x, dz = p.z - o.z, d = Math.hypot(dx, dz), m = o.r + r;
      if (d < m && d > 1e-4) { const nx = dx / d, nz = dz / d, pen = m - d; p.x += nx * pen; p.z += nz * pen; if (!mejor || pen > mejor.pen) mejor = { nx, nz, pen, o }; }
    } else {
      const dx = p.x - o.x, dz = p.z - o.z;
      const lx = dx * o.c - dz * o.s, lz = dx * o.s + dz * o.c; // a coordenadas de la caja
      const cx = clamp(lx, -o.hx, o.hx), cz = clamp(lz, -o.hz, o.hz);
      let ex = lx - cx, ez = lz - cz, d = Math.hypot(ex, ez);
      let nlx, nlz, pen;
      if (d > 1e-4) { if (d >= r) continue; nlx = ex / d; nlz = ez / d; pen = r - d; }
      else { // centro dentro de la caja: sacar por el lado más cercano
        const px = o.hx - Math.abs(lx), pz = o.hz - Math.abs(lz);
        if (px < pz) { nlx = Math.sign(lx) || 1; nlz = 0; pen = px + r; } else { nlx = 0; nlz = Math.sign(lz) || 1; pen = pz + r; }
      }
      const nx = nlx * o.c + nlz * o.s, nz = -nlx * o.s + nlz * o.c;
      p.x += nx * pen; p.z += nz * pen; if (!mejor || pen > mejor.pen) mejor = { nx, nz, pen, o };
    }
  }
  return mejor;
}

// ---------- Ocupación de terreno (para no encimar edificios) ----------
const OCU = { cel: 4, s: new Set() };
function ocupaLibre(x0, z0, x1, z1) { for (let i = Math.floor(x0 / 4); i <= Math.floor(x1 / 4); i++) for (let j = Math.floor(z0 / 4); j <= Math.floor(z1 / 4); j++) if (OCU.s.has(i * 100003 + j)) return false; return true; }
function ocupaMarca(x0, z0, x1, z1) {
  if (MARCO.on) {   // rectángulo girado: se marcan las celdas que pisa (muestreo cada 2 m)
    for (let x = x0; x < x1 + 2; x += 2) for (let z = z0; z < z1 + 2; z += 2) { const w = mwSiempre(Math.min(x, x1), Math.min(z, z1)); OCU.s.add(Math.floor(w[0] / 4) * 100003 + Math.floor(w[1] / 4)); }
    return;
  }
  for (let i = Math.floor(x0 / 4); i <= Math.floor(x1 / 4); i++) for (let j = Math.floor(z0 / 4); j <= Math.floor(z1 / 4); j++) OCU.s.add(i * 100003 + j); }
// zonas reservadas para monumentos (no se ponen edificios genéricos)
const RESERVA = [];
function reserva(x0, z0, x1, z1) {
  ocupaMarca(x0, z0, x1, z1);
  if (MARCO.on) { const q = [mwSiempre(x0, z0), mwSiempre(x1, z0), mwSiempre(x1, z1), mwSiempre(x0, z1)]; x0 = Math.min(...q.map(v => v[0])); z0 = Math.min(...q.map(v => v[1])); x1 = Math.max(...q.map(v => v[0])); z1 = Math.max(...q.map(v => v[1])); }
  RESERVA.push([x0, z0, x1, z1]);
}
