'use strict';
// ============================================================
//  CAMINOS: perfiles (corte transversal), trazos, consultas
//  Ejes: x = oriente, z = sur (norte = -z). Metros.
// ============================================================
const sym = (t, a, b) => [[t, a, b], [t, -b, -a]];
const ALTO = { tierra: 0, asf: 0, conc: 0, bus: 0, banq: .15, camellon: .2, cantera: .2, bordo: .25, cicl: .03, parapeto: 1.05 };
const RODABLE = { tierra: 1, asf: 1, conc: 1, bus: 1 };
const ESC_UV = { tierra: 7, asf: 8, conc: 6, bus: 8, banq: 3, camellon: 6, cantera: 4, bordo: 2, cicl: 6, parapeto: 3 };
const PERFILES = {
  calle: { tiras: [['asf', -4.5, 4.5], ...sym('banq', 4.5, 7.5)], marcas: [[0, 'amd']], carriles: [[2.25, 1], [-2.25, -1]], vmax: 11, prio: 1 },
  colonia: { tiras: [['asf', -4, 4], ...sym('banq', 4, 6.5)], marcas: [[0, 'amd']], carriles: [[2, 1], [-2, -1]], vmax: 9, prio: 1 },
  calzada: { tiras: [['cantera', -10, 10], ...sym('asf', 10, 18), ...sym('banq', 18, 22)], marcas: [[14, 'dis'], [-14, 'dis'], [10.3, 'con'], [-10.3, 'con'], [17.7, 'con'], [-17.7, 'con']], carriles: [[12, 1], [16, 1], [-12, -1], [-16, -1]], vmax: 14, prio: 3 },
  lm: {
    tiras: [['camellon', -1.5, 1.5], ...sym('bus', 1.5, 5), ...sym('bordo', 5, 5.5), ...sym('asf', 5.5, 16), ...sym('banq', 16, 20)],
    marcas: [[9, 'dis'], [-9, 'dis'], [12.5, 'dis'], [-12.5, 'dis'], [5.8, 'con'], [-5.8, 'con'], [15.7, 'con'], [-15.7, 'con'], [1.8, 'ama'], [-1.8, 'ama']],
    carriles: [[7.25, 1], [10.75, 1], [14.25, 1], [-7.25, -1], [-10.75, -1], [-14.25, -1], [3.25, 1, 'bus'], [-3.25, -1, 'bus']], vmax: 19, prio: 5
  },
  blvd: { tiras: [['camellon', -3, 3], ...sym('asf', 3, 13.5), ...sym('banq', 13.5, 17.5)], marcas: [[6.5, 'dis'], [-6.5, 'dis'], [10, 'dis'], [-10, 'dis'], [3.3, 'con'], [-3.3, 'con'], [13.2, 'con'], [-13.2, 'con']], carriles: [[4.75, 1], [8.25, 1], [11.75, 1], [-4.75, -1], [-8.25, -1], [-11.75, -1]], vmax: 17, prio: 4 },
  avenida: { tiras: [['camellon', -1.5, 1.5], ...sym('asf', 1.5, 8.5), ...sym('banq', 8.5, 11.5)], marcas: [[5, 'dis'], [-5, 'dis'], [1.8, 'con'], [-1.8, 'con'], [8.2, 'con'], [-8.2, 'con']], carriles: [[3.25, 1], [6.75, 1], [-3.25, -1], [-6.75, -1]], vmax: 14, prio: 3 },
  glorieta: { tiras: [['asf', -7.5, 7.5], ['banq', 7.5, 11]], marcas: [[0, 'dis'], [-7.2, 'con'], [7.2, 'con']], carriles: [[-3.6, 1], [3.6, 1]], vmax: 11, prio: 6 },
  canaveral: {
    tiras: [['camellon', -2, 2], ...sym('conc', 2, 12.5), ['bordo', -13, -12.5], ['cicl', -16, -13], ['banq', -19.5, -16], ['banq', 12.5, 16.5]],
    marcas: [[5.5, 'dis'], [-5.5, 'dis'], [9, 'dis'], [-9, 'dis'], [2.3, 'con'], [-2.3, 'con'], [12.2, 'con'], [-12.2, 'con'], [-14.5, 'cic']],
    carriles: [[3.75, 1], [7.25, 1], [10.75, 1], [-3.75, -1], [-7.25, -1], [-10.75, -1]], vmax: 17, prio: 4
  },
  // Cañaveral tramo sur (de la glorieta del ovni hacia el Milenio): camellón ancho con andador de concreto al centro para correr (foto de Jorge)
  canaveralSur: {
    tiras: [['camellon', -7, -1.6], ['banq', -1.6, 1.6], ['camellon', 1.6, 7], ...sym('conc', 7, 17.5), ['bordo', -18, -17.5], ['cicl', -21, -18], ['banq', -24.5, -21], ['banq', 17.5, 21.5]],
    marcas: [[10.5, 'dis'], [-10.5, 'dis'], [14, 'dis'], [-14, 'dis'], [7.3, 'con'], [-7.3, 'con'], [17.2, 'con'], [-17.2, 'con'], [-19.5, 'cic']],
    carriles: [[8.75, 1], [12.25, 1], [15.75, 1], [-8.75, -1], [-12.25, -1], [-15.75, -1]], vmax: 17, prio: 4
  },
  // terracería (Camino a Pirules): tierra apisonada, sin banquetas ni rayas
  terraceria: { tiras: [['tierra', -4.5, 4.5]], marcas: [], carriles: [[2.25, 1], [-2.25, -1]], vmax: 8, prio: 0 },
  rampa: { tiras: [['asf', -4.2, 4.2], ['parapeto', -4.8, -4.2], ['parapeto', 4.2, 4.8]], marcas: [[0, 'dis'], [3.9, 'con'], [-3.9, 'con']], carriles: [[-2, 1], [2, 1]], vmax: 16, prio: 2 },
};
const CAMINOS = [];
class Camino {
  constructor(nombre, perfil, pts, o = {}) {
    this.nombre = nombre; this.tipo = perfil; this.pf = PERFILES[perfil]; this.id = CAMINOS.length;
    this.prio = o.prio ?? this.pf.prio; this.vmax = o.vmax || this.pf.vmax; this.sinTrafico = !!o.sinTrafico;
    const v = pts.map(p => new THREE.Vector3(p[0], p[2] || 0, p[1]));
    this.cerrado = !!o.cerrado; // glorieta: el camino da la vuelta completa
    const curva = v.length > 2 ? new THREE.CatmullRomCurve3(v, this.cerrado, 'centripetal') : new THREE.LineCurve3(v[0], v[1]);
    const N = Math.max(2, Math.ceil(curva.getLength() / (o.paso || (v.length > 2 ? 5 : 8))));
    const sp = curva.getSpacedPoints(N);
    const n = sp.length; this.n = n;
    this.X = new Float32Array(n); this.Z = new Float32Array(n); this.Y = new Float32Array(n);
    this.TX = new Float32Array(n); this.TZ = new Float32Array(n); this.S = new Float32Array(n);
    for (let i = 0; i < n; i++) { this.X[i] = sp[i].x; this.Z[i] = sp[i].z; this.Y[i] = Math.max(0, sp[i].y); }
    for (let i = 0; i < n; i++) {
      let a = Math.max(0, i - 1), b = Math.min(n - 1, i + 1);
      if (this.cerrado) { if (i === 0) a = n - 2; if (i === n - 1) b = 1; }
      let tx = this.X[b] - this.X[a], tz = this.Z[b] - this.Z[a]; const l = Math.hypot(tx, tz) || 1; this.TX[i] = tx / l; this.TZ[i] = tz / l;
      if (i) this.S[i] = this.S[i - 1] + Math.hypot(this.X[i] - this.X[i - 1], this.Z[i] - this.Z[i - 1]);
    }
    this.L = this.S[n - 1];
    let mA = 0, mT = 0; for (const [t, a, b] of this.pf.tiras) { const m = Math.max(Math.abs(a), Math.abs(b)); mT = Math.max(mT, m); if (RODABLE[t]) mA = Math.max(mA, m); }
    this.medioAsf = mA; this.medioTot = mT; this.elevada = this.Y.some(y => y > .5);
    CAMINOS.push(this);
  }
  idx(s) { // índice del tramo que contiene s
    let lo = 0, hi = this.n - 1; if (s <= 0) return 0; if (s >= this.L) return this.n - 2;
    while (hi - lo > 1) { const m = (lo + hi) >> 1; if (this.S[m] <= s) lo = m; else hi = m; } return lo;
  }
  en(s, lat = 0, out = {}) {
    s = clamp(s, 0, this.L); const i = this.idx(s), j = Math.min(i + 1, this.n - 1);
    const t = this.S[j] > this.S[i] ? (s - this.S[i]) / (this.S[j] - this.S[i]) : 0;
    let tx = lerp(this.TX[i], this.TX[j], t), tz = lerp(this.TZ[i], this.TZ[j], t); const l = Math.hypot(tx, tz) || 1; tx /= l; tz /= l;
    out.x = lerp(this.X[i], this.X[j], t) - tz * lat; out.z = lerp(this.Z[i], this.Z[j], t) + tx * lat;
    out.y = lerp(this.Y[i], this.Y[j], t); out.tx = tx; out.tz = tz; return out;
  }
}

// ---------- Rejilla de tramos para consultas rápidas ----------
const RG = { cel: 24, mapa: new Map() };
function rgIndexa() {
  RG.mapa.clear();
  for (const c of CAMINOS) for (let i = 0; i < c.n - 1; i++) {
    const m = c.medioTot + 2;
    const x0 = Math.floor((Math.min(c.X[i], c.X[i + 1]) - m) / RG.cel), x1 = Math.floor((Math.max(c.X[i], c.X[i + 1]) + m) / RG.cel);
    const z0 = Math.floor((Math.min(c.Z[i], c.Z[i + 1]) - m) / RG.cel), z1 = Math.floor((Math.max(c.Z[i], c.Z[i + 1]) + m) / RG.cel);
    for (let a = x0; a <= x1; a++) for (let b = z0; b <= z1; b++) { const k = a * 92821 + b; let l = RG.mapa.get(k); if (!l) RG.mapa.set(k, l = []); l.push(c, i); }
  }
}
const _pr = {};
function proySeg(c, i, x, z, out = _pr) {
  const x0 = c.X[i], z0 = c.Z[i], sx = c.X[i + 1] - x0, sz = c.Z[i + 1] - z0, l2 = sx * sx + sz * sz || 1, ln = Math.sqrt(l2);
  const t = clamp(((x - x0) * sx + (z - z0) * sz) / l2, 0, 1);
  const px = x0 + sx * t, pz = z0 + sz * t, d = Math.hypot(x - px, z - pz);
  const lado = (x - px) * (-sz / ln) + (z - pz) * (sx / ln);
  out.c = c; out.i = i; out.t = t; out.d = d; out.lat = lado >= 0 ? d : -d; out.s = c.S[i] + t * (c.S[i + 1] - c.S[i]); out.y = lerp(c.Y[i], c.Y[i + 1], t);
  return out;
}
// Mejor proyección por camino cerca de (x,z). Devuelve lista [{c,s,lat,d,y}]
function caminosCerca(x, z) {
  if (MARCO.on) [x, z] = mwSiempre(x, z);   // dentro de un marco local las consultas llegan en coordenadas locales
  const l = RG.mapa.get(Math.floor(x / RG.cel) * 92821 + Math.floor(z / RG.cel)); if (!l) return [];
  const mejor = new Map(); const tmp = {};
  for (let k = 0; k < l.length; k += 2) {
    const c = l[k], i = l[k + 1]; proySeg(c, i, x, z, tmp);
    const m = mejor.get(c); if (!m || tmp.d < m.d) mejor.set(c, { c, s: tmp.s, lat: tmp.lat, d: tmp.d, y: tmp.y, i });
  }
  return [...mejor.values()];
}
// ¿El punto cae sobre el arroyo vehicular de otro camino? (para recortar banquetas/marcas/asfalto encimado)
function sobreAsf(x, z, y, excl, soloMayor = false) {
  for (const r of caminosCerca(x, z)) {
    if (r.c === excl) continue;
    if (soloMayor && !(r.c.prio > excl.prio || (r.c.prio === excl.prio && r.c.id < excl.id))) continue;
    if (y != null && Math.abs(r.y - y) > 2) continue;
    if (r.d <= r.c.medioAsf) return r;
  }
  return null;
}
// ¿El punto cae sobre cualquier camino (con banquetas)? (para no poner edificios encima)
function sobreCamino(x, z, margen = 1) {
  for (const r of caminosCerca(x, z)) if (r.d <= r.c.medioTot + margen) return r;
  return null;
}
// Superficie para el auto: camino cuyo nivel está más cerca de la altura actual
function superficie(x, z, y) {
  let mejor = null;
  for (const r of caminosCerca(x, z)) {
    if (r.d > r.c.medioTot + .3) continue;
    const dy = Math.abs(r.y - y); if (dy > 3.2) continue;
    if (!mejor || dy < mejor.dy - .01 || (Math.abs(dy - mejor.dy) < .01 && r.c.prio > mejor.c.prio)) mejor = { ...r, dy };
  }
  return mejor;
}

// ============================================================
//  Geometría de los caminos
// ============================================================
const MATS_PISO = {};
function matPiso(t) {
  if (MATS_PISO[t]) return MATS_PISO[t];
  const f = { tierra: TX.tierra, asf: TX.asf, conc: TX.conc, bus: TX.bus, banq: TX.banq, camellon: TX.camellon, cantera: TX.cantera, bordo: TX.bordo, cicl: TX.cicl, parapeto: TX.parapeto }[t];
  return MATS_PISO[t] = new THREE.MeshLambertMaterial({ map: f() });
}
function construyeCaminos() {
  const geos = {}; const G = t => geos[t] || (geos[t] = new GeoT());
  const marcas = new GeoT(); const bajo = new GeoT(); const pilares = new GeoT();
  const BL = col3('#f2f2ee'), AM = col3('#e8b923');
  const tmp = {};
  for (const c of CAMINOS) {
    const yoff = c.prio * .012;
    const P = (i, lat, dy) => [c.X[i] - c.TZ[i] * lat, c.Y[i] + dy + yoff, c.Z[i] + c.TX[i] * lat];
    for (const [t, a, b] of c.pf.tiras) {
      const g = G(t), dy = ALTO[t], e = ESC_UV[t];
      for (let i = 0; i < c.n - 1; i++) {
        const sm = (c.S[i] + c.S[i + 1]) / 2; c.en(sm, (a + b) / 2, tmp);
        // recorte en cruces
        if (RODABLE[t]) { if (sobreAsf(tmp.x, tmp.z, tmp.y, c, true)) continue; }
        else if (sobreAsf(tmp.x, tmp.z, tmp.y, c)) continue;
        const A0 = P(i, a, dy), B0 = P(i, b, dy), A1 = P(i + 1, a, dy), B1 = P(i + 1, b, dy);
        g.quad(A0, B0, B1, A1, [a / e, c.S[i] / e, b / e, c.S[i] / e, b / e, c.S[i + 1] / e, a / e, c.S[i + 1] / e]);
        if (dy > 0) {
          const a0 = P(i, a, 0), a1 = P(i + 1, a, 0), b0 = P(i, b, 0), b1 = P(i + 1, b, 0);
          const vv = dy / e, u0 = c.S[i] / e, u1 = c.S[i + 1] / e;
          g.quad(b0, b1, B1, B0, [u0, 0, u1, 0, u1, vv, u0, vv]);
          g.quad(a1, a0, A0, A1, [u1, 0, u0, 0, u0, vv, u1, vv]);
        }
      }
    }
    // marcas pintadas
    for (const [off, tipo] of c.pf.marcas) {
      const col = (tipo === 'ama' || tipo === 'amd') ? AM : BL, w = tipo === 'cic' ? .12 : .15;
      const pinta = (s0, s1) => {
        const p0 = c.en(s0, off, {}), p1 = c.en(s1, off, {});
        if (sobreAsf((p0.x + p1.x) / 2, (p0.z + p1.z) / 2, p0.y, c)) return;
        const y0 = p0.y + yoff + .03 + (tipo === 'cic' ? .03 : 0), y1 = p1.y + yoff + .03 + (tipo === 'cic' ? .03 : 0);
        marcas.quad([p0.x + p0.tz * w, y0, p0.z - p0.tx * w], [p0.x - p0.tz * w, y0, p0.z + p0.tx * w], [p1.x - p1.tz * w, y1, p1.z + p1.tx * w], [p1.x + p1.tz * w, y1, p1.z - p1.tx * w], undefined, col);
      };
      if (tipo === 'dis' || tipo === 'amd' || tipo === 'cic') { for (let s = 2; s < c.L - 3; s += 9) pinta(s, s + 3); }
      else for (let i = 0; i < c.n - 1; i++) pinta(c.S[i], c.S[i + 1]);
    }
    // puentes: losa por debajo y pilares
    if (c.elevada) {
      const m = c.medioTot, gris = col3('#9c9890');
      for (let i = 0; i < c.n - 1; i++) {
        if (c.Y[i] < .6 && c.Y[i + 1] < .6) continue;
        const d0 = Math.min(1.2, c.Y[i]), d1 = Math.min(1.2, c.Y[i + 1]);
        const L0 = [c.X[i] + c.TZ[i] * m, c.Y[i] - d0, c.Z[i] - c.TX[i] * m], R0 = [c.X[i] - c.TZ[i] * m, c.Y[i] - d0, c.Z[i] + c.TX[i] * m];
        const L1 = [c.X[i + 1] + c.TZ[i + 1] * m, c.Y[i + 1] - d1, c.Z[i + 1] - c.TX[i + 1] * m], R1 = [c.X[i + 1] - c.TZ[i + 1] * m, c.Y[i + 1] - d1, c.Z[i + 1] + c.TX[i + 1] * m];
        bajo.quad(L0, L1, R1, R0, undefined, gris);
        const up = q => [q[0], q[1] + (q === L0 || q === R0 ? d0 : d1), q[2]];
        bajo.quad(R0, R1, up(R1), up(R0), undefined, gris); bajo.quad(L1, L0, up(L0), up(L1), undefined, gris);
      }
      for (let s = 15; s < c.L; s += 28) {
        c.en(s, 0, tmp); if (tmp.y < 3) continue;
        if (sobreCamino(tmp.x, tmp.z, 0.5) && sobreAsf(tmp.x, tmp.z, 0, c)) continue;
        pilares.caja(tmp.x, 0, tmp.z, 2.4, tmp.y - 1.1, 2.4, Math.atan2(tmp.tx, tmp.tz), col3('#a8a49b'));
        pilares.caja(tmp.x, tmp.y - 1.9, tmp.z, c.medioTot * 1.6, .8, 1.6, Math.atan2(tmp.tx, tmp.tz), col3('#a8a49b'));
        colAgrega({ x: tmp.x, z: tmp.z, r: 1.4, yMax: tmp.y - 2 });
      }
    }
  }
  for (const t in geos) scene.add(geos[t].mallas(matPiso(t), 'piso-' + t));
  scene.add(marcas.mallas(new THREE.MeshLambertMaterial({ vertexColors: true, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), 'marcas'));
  scene.add(bajo.mallas(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), 'puentes'));
  scene.add(pilares.mallas(new THREE.MeshLambertMaterial({ vertexColors: true }), 'pilares'));
}

// ============================================================
//  Cruces, semáforos y carriles
// ============================================================
const CRUCES = [], CARRILES = [];
const LUCES_EN = [];   // puntos con semáforo: se llenan en defineMapa (nodos reales de OpenStreetMap + entronques del mapa de Jorge)
function detectaCruces() {
  for (const c of CAMINOS) {
    for (let i = 0; i < c.n; i++) {
      const x = c.X[i], z = c.Z[i], y = c.Y[i];
      for (const r of caminosCerca(x, z)) {
        if (r.c === c || r.d > 2.6 || Math.abs(r.y - y) > 2) continue;   // muestras cada 5 m: hasta 2.5 m del centro
        let cr = CRUCES.find(q => Math.hypot(q.x - x, q.z - z) < 26);
        if (!cr) { cr = { x, z, y, cam: [] }; CRUCES.push(cr); }
        for (const [cc, s, d] of [[c, c.S[i], r.d], [r.c, r.s, 0]]) {
          const e = cr.cam.find(q => q.c === cc);
          if (!e) cr.cam.push({ c: cc, s, d }); else if (d < e.d) { e.s = s; e.d = d; }
        }
      }
    }
  }
  for (const cr of CRUCES) {
    cr.semaforo = LUCES_EN.some(([x, z]) => Math.hypot(x - cr.x, z - cr.z) < 34);
    cr.desfase = (cr.x * .37 + cr.z * .11) % 26;
    cr.radio = Math.max(...cr.cam.map(e => e.c.medioAsf)) + 2;
  }
}
function luz(cr, grupo, t) {
  const ph = ((t + cr.desfase) % 26 + 26) % 26;
  if (grupo === 0) return ph < 11 ? 'v' : ph < 13.5 ? 'a' : 'r';
  return ph < 13 ? 'r' : ph < 23.5 ? 'v' : 'a';
}
function creaCarriles() {
  for (const c of CAMINOS) {
    for (const [off, dir, bus] of c.pf.carriles) {
      const cl = { c, off, dir, bus: !!bus, paradas: [], coches: [] };
      for (const cr of CRUCES) {
        const k = cr.cam.findIndex(e => e.c === c); if (k < 0) continue;
        const s = cr.cam[k].s, otros = Math.max(4, ...cr.cam.filter(e => e.c !== c).map(e => e.c.medioTot));
        const sStop = s - dir * (otros + 1.5);
        if (c.cerrado) { cl.paradas.push({ s: (sStop % c.L + c.L) % c.L, sc: s, cr, grupo: Math.min(k, 1) }); continue; }
        if (sStop < 2 || sStop > c.L - 2) continue;
        cl.paradas.push({ s: sStop, sc: s, cr, grupo: Math.min(k, 1) });
      }
      cl.paradas.sort((a, b) => (a.s - b.s) * dir);
      CARRILES.push(cl);
    }
  }
}
// postes de semáforo (focos de colores que se actualizan cada cuadro)
const FOCOS = [];
function construyeSemaforos() {
  const g = new GeoT(), negro = col3('#222'), poste = col3('#4a4f55');
  const focos = []; // todos los focos en UNA sola malla instanciada (antes: una malla y una llamada de dibujo por foco)
  for (const cr of CRUCES) {
    if (!cr.semaforo) continue;
    cr.cam.forEach((e, k) => {
      const c = e.c, grupo = Math.min(k, 1);
      for (const dir of [1, -1]) {
        const otros = Math.max(4, ...cr.cam.filter(q => q.c !== c).map(q => q.c.medioTot));
        let s = e.s - dir * (otros + 1); if (!c.cerrado && (s < 1 || s > c.L - 1)) continue;
        const lat = dir * (c.medioAsf + .8); let sm, p;
        for (let k = 0; k < 10; k++) {   // en cruces en diagonal el poste caería sobre el arroyo de la otra calle: se recorre hacia atrás hasta la banqueta
          sm = c.cerrado ? (s % c.L + c.L) % c.L : clamp(s, 1, c.L - 1); p = c.en(sm, lat, {});
          if (!sobreAsf(p.x, p.z, p.y, c)) break; s -= dir * 4;
        }
        const ang = Math.atan2(p.tx * dir, p.tz * dir) + Math.PI;
        g.caja(p.x, p.y, p.z, .22, 6.2, .22, ang, poste);
        // brazo sobre el arroyo
        const brazo = Math.min(c.medioAsf * .7, 7.5);
        const q = c.en(sm, lat - dir * brazo / 2, {});
        g.caja(q.x, p.y + 5.9, q.z, brazo, .18, .18, Math.atan2(-p.tx, -p.tz), poste);
        const h = c.en(sm, lat - dir * brazo, {});
        g.caja(h.x, p.y + 4.6, h.z, .45, 1.35, .35, ang, negro);
        colAgrega({ x: p.x, z: p.z, r: .3 });
        ['r', 'a', 'v'].forEach((cl, n) => {
          FOCOS.push({ i: focos.length, cr, grupo, cl, on: null });
          focos.push([h.x + Math.sin(ang) * .2, p.y + 5.5 - n * .42, h.z + Math.cos(ang) * .2, ang]);
        });
      }
    });
  }
  const im = new THREE.InstancedMesh(new THREE.CircleGeometry(.19, 8), new THREE.MeshBasicMaterial({ color: 0xffffff }), Math.max(1, focos.length));
  focos.forEach((f, i) => { im.setMatrixAt(i, mat4(f[0], f[1], f[2], f[3])); im.setColorAt(i, _cFoco.setHex(0x333333)); });
  im.frustumCulled = false; im.name = 'focos'; FOCOS.im = im; scene.add(im);
  scene.add(g.mallas(new THREE.MeshLambertMaterial({ vertexColors: true }), 'semaforos'));
}
const _cFoco = new THREE.Color();
const COLOR_FOCO = { r: [0xff2a1a, 0x401010], a: [0xffc21a, 0x403010], v: [0x2aff5a, 0x0f3a18] };
function actualizaFocos(t) {
  let cambio = false;
  for (const f of FOCOS) { const on = luz(f.cr, f.grupo, t) === f.cl; if (on !== f.on) { f.on = on; FOCOS.im.setColorAt(f.i, _cFoco.setHex(COLOR_FOCO[f.cl][on ? 0 : 1])); cambio = true; } }
  if (cambio && FOCOS.im.instanceColor) FOCOS.im.instanceColor.needsUpdate = true;
}
