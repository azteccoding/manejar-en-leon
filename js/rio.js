'use strict';
// ============================================================
//  RÍO DE LOS GÓMEZ Y SU MALECÓN
//  Canal hundido (agua, taludes de pasto y concreto, pretil) con una calle en cada orilla.
//  Trazo real (js/trazo.js): baja del norte, cruza el Boulevard López Mateos, corre entre el boulevard y la Calzada y cruza la
//  Calzada de los Héroes (Puente del Amor) rumbo al sureste. Lo cruzan en puente López Mateos y la Calzada.
//  El hueco del canal se abre con una máscara de esténcil sobre el suelo (no se recorta la malla del terreno).
//  El eje (RIO.ctrl, puntos [x, z] de noroeste a sureste) es el punto medio entre los dos cuerpos del Malecón en OpenStreetMap.
// ============================================================
const RIO = {
  ctrl: TRAZO.ejes.rio,
  M: 12,        // medio ancho del canal arriba (m)
  AGUA: 7.2,    // medio ancho del espejo de agua
  VIA: 23,      // distancia del eje del río al eje de cada malecón
  S: [], cam: null, hondo: true,
  sCalz: 0, pc: null, crucesCalz: [],   // cruce con la Calzada: s sobre la Calzada, punto {x, z, tx, tz (rumbo de la Calzada), sen} y s de los dos malecones
};
function rioTraza() {
  const curva = new THREE.CatmullRomCurve3(RIO.ctrl.map(p => new THREE.Vector3(p[0], 0, p[1])), false, 'centripetal');
  const N = Math.ceil(curva.getLength() / 6), sp = curva.getSpacedPoints(N);
  RIO.S = sp.map((p, i) => { const a = sp[Math.max(0, i - 1)], b = sp[Math.min(N, i + 1)], l = Math.hypot(b.x - a.x, b.z - a.z) || 1; return { x: p.x, z: p.z, tx: (b.x - a.x) / l, tz: (b.z - a.z) / l }; });
  RIO.caja = [Math.min(...RIO.S.map(s => s.x)) - 60, Math.min(...RIO.S.map(s => s.z)) - 60, Math.max(...RIO.S.map(s => s.x)) + 60, Math.max(...RIO.S.map(s => s.z)) + 60];
}
function rioP(i, lat, y) { const s = RIO.S[i]; return y === undefined ? [s.x - s.tz * lat, s.z + s.tx * lat] : [s.x - s.tz * lat, y, s.z + s.tx * lat]; }
// distancia de un punto al eje del río: {d, lat (con signo), i, fuera (más allá de las puntas)}
function rioLat(x, z) {
  if (MARCO.on) [x, z] = mwSiempre(x, z);
  const S = RIO.S; let b = null;
  if (x < RIO.caja[0] || x > RIO.caja[2] || z < RIO.caja[1] || z > RIO.caja[3]) return { d: 1e9, lat: 1e9, i: 0, fuera: true };
  for (let i = 0; i < S.length - 1; i++) {
    const p = S[i], q = S[i + 1], sx = q.x - p.x, sz = q.z - p.z, l2 = sx * sx + sz * sz, t = ((x - p.x) * sx + (z - p.z) * sz) / l2, tc = clamp(t, 0, 1);
    const px = p.x + sx * tc, pz = p.z + sz * tc, d = Math.hypot(x - px, z - pz);
    if (!b || d < b.d) { const ln = Math.sqrt(l2); b = { d, lat: ((x - px) * (-sz / ln) + (z - pz) * (sx / ln)) >= 0 ? d : -d, i, fuera: (t < 0 && i === 0) || (t > 1 && i === S.length - 2) }; }
  }
  return b;
}
// Los dos malecones son UN camino cerrado que rodea el canal (los autos dan la vuelta en las puntas, donde el río se entuba)
function rioDefineCaminos(CZ, LM) {
  rioTraza();
  const S = RIO.S, n = S.length, V = RIO.VIA, pts = [], idx = [];
  for (let i = 0; i < n - 3; i += 6) idx.push(i); idx.push(n - 1);
  for (const i of idx) pts.push(rioP(i, V));
  const fin = S[n - 1], ini = S[0];
  for (const a of [Math.PI / 4, Math.PI / 2, 3 * Math.PI / 4]) pts.push([fin.x + (-fin.tz * Math.cos(a) + fin.tx * Math.sin(a)) * V, fin.z + (fin.tx * Math.cos(a) + fin.tz * Math.sin(a)) * V]);
  for (const i of [...idx].reverse()) pts.push(rioP(i, -V));
  for (const a of [Math.PI / 4, Math.PI / 2, 3 * Math.PI / 4]) pts.push([ini.x + (ini.tz * Math.cos(a) - ini.tx * Math.sin(a)) * V, ini.z + (-ini.tx * Math.cos(a) - ini.tz * Math.sin(a)) * V]);
  const M = RIO.cam = new Camino('Malecón del Río de los Gómez', 'calle', pts, { cerrado: true, paso: 5, prio: 2 });
  // orilla del lado del Arco = Vialidad Inferior (como en el mapa); la otra orilla = Malecón
  const pA = CZ.en(44, 0, {}), ladoArco = Math.sign(rioLat(pA.x, pA.z).lat) || -1;
  M.nombreEn = (x, z) => Math.sign(rioLat(x, z).lat) === ladoArco ? 'Vialidad Inferior · Malecón del Río de los Gómez' : 'Malecón del Río de los Gómez';
  // cruce del río con la Calzada (ahí va el Puente del Amor) y semáforos donde los malecones cruzan la Calzada y López Mateos
  let ant = null;
  for (let s = 0; s <= CZ.L; s += 1) { const p = CZ.en(s, 0, {}), r = rioLat(p.x, p.z);
    if (ant && !r.fuera && !ant.r.fuera && (r.lat <= 0) !== (ant.r.lat <= 0) && r.d < 3) { const e = RIO.S[r.i]; RIO.sCalz = s; RIO.pc = { x: p.x, z: p.z, tx: p.tx, tz: p.tz, sen: Math.max(.3, Math.abs(e.tx * p.tz - e.tz * p.tx)) }; }
    ant = { r }; }
  RIO.crucesCalz = [];
  for (const [C, lista] of [[CZ, RIO.crucesCalz], [LM, null]]) {
    let da = null;
    for (let i = 0; i < M.n; i++) { const r = frenteA(C, [M.X[i], M.Z[i]], 0), lat = r.lado * r.d, dentro = r.s > 1 && r.s < C.L - 1;
      if (da !== null && dentro && (lat <= 0) !== (da <= 0) && Math.abs(lat) < 12) { LUCES_EN.push([M.X[i], M.Z[i]]); if (lista) lista.push(r.s); }
      da = dentro ? lat : null; }
  }
  RIO.crucesCalz.sort((a, b) => a - b);
}

function construyeRio() {
  const S = RIO.S, n = S.length, M = RIO.M, W = RIO.AGUA, g = new GeoT(), deco = DEC.vc;
  const gl = renderer.getContext(), at = gl.getContextAttributes ? gl.getContextAttributes() : null;
  RIO.hondo = !!(at && at.stencil);
  const yB = RIO.hondo ? -.06 : .05, yM = RIO.hondo ? -1.7 : .05, yP = RIO.hondo ? -3.4 : .05, yA = RIO.hondo ? -3.25 : .07;
  const PASTO = col3('#5f8a3e'), PASTO2 = col3('#648f42'), CONC = col3('#b4aea2'), CONC2 = col3('#9d978b'), PRETIL = col3('#c9b9a8'), TAPA = col3('#b59b86');
  const agua = new Geo(), masc = new Geo();
  for (let i = 0; i < n; i++) for (let lat = -15.5; lat <= 15.5; lat += 3.1) { const p = rioP(i, lat); ocupaMarca(p[0] - 2, p[1] - 2, p[0] + 2, p[1] + 2); }
  for (const [e, sg] of [[S[0], -1], [S[n - 1], 1]]) for (let a = 0; a <= 22; a += 4) for (let b = -18; b <= 18; b += 4) { const x = e.x + sg * e.tx * a - e.tz * b, z = e.z + sg * e.tz * a + e.tx * b; ocupaMarca(x - 2, z - 2, x + 2, z + 2); }
  for (let i = 0; i < n - 1; i++) {
    const j = i + 1, P = (k, lat, y) => rioP(k, lat, y), v0 = i * 6 / 9, v1 = j * 6 / 9;
    agua.quad(P(i, -W, yA), P(i, W, yA), P(j, W, yA), P(j, -W, yA), [0, v0, 1.6, v0, 1.6, v1, 0, v1]);
    masc.quad(P(i, -M, -.06), P(i, M, -.06), P(j, M, -.06), P(j, -M, -.06));
    for (const sg of [-1, 1]) {
      g.quad(P(i, sg * M, yB), P(i, sg * 9.4, yM), P(j, sg * 9.4, yM), P(j, sg * M, yB), undefined, i % 4 < 2 ? PASTO : PASTO2);          // talud de pasto
      g.quad(P(i, sg * 9.4, yM), P(i, sg * (W - .2), yP), P(j, sg * (W - .2), yP), P(j, sg * 9.4, yM), undefined, i % 2 ? CONC : CONC2);  // zampeado de concreto
      g.quad(P(i, sg * M, .03), P(i, sg * 15.5, .03), P(j, sg * 15.5, .03), P(j, sg * M, .03), undefined, PASTO);                      // franja verde junto al malecón
      // pretil de cantera (y su colisión) donde no pasa una calle; en tramos cortos para rematar bien contra los puentes
      const a = S[i], b = S[j], dx = b.x - a.x, dz = b.z - a.z, ang = Math.atan2(dx, dz);
      let k0 = -1;
      for (let k = 0; k <= 4; k++) {
        const u = (k + .5) / 4, lat = sg * (M + .45), x = a.x + dx * u - lerp(a.tz, b.tz, u) * lat, z = a.z + dz * u + lerp(a.tx, b.tx, u) * lat;
        const libre = k < 4 && !sobreCamino(x, z, .9);
        if (libre && k0 < 0) k0 = k;
        if (!libre && k0 >= 0) {
          const u0 = k0 / 4, u1 = k / 4, um = (u0 + u1) / 2, len = Math.hypot(dx, dz) * (u1 - u0) + .12;
          const cx = a.x + dx * um - lerp(a.tz, b.tz, um) * lat, cz = a.z + dz * um + lerp(a.tx, b.tx, um) * lat;
          deco.caja(cx, 0, cz, .42, .78, len, ang, PRETIL); if (!LIG) deco.caja(cx, .78, cz, .6, .1, len, ang, TAPA);
          colAgrega({ x: cx, z: cz, hx: .3, hz: len / 2, a: ang });
          k0 = -1;
        }
      }
      if (i % 5 === (sg > 0 ? 0 : 2)) { const p = rioP(i, sg * 13.9); if (!sobreCamino(p[0], p[1], 1)) ARBOLES.push([p[0], p[1], entre(6, 9), entre(2.4, 3.4), elige(['#4f8a3a', '#5f9a45', '#467a30', '#8e6bc7']), 0]); }
    }
  }
  // puntas: el río entra y sale por una bóveda (muro de concreto con boca oscura) y el pretil cierra el canal
  for (const [k, sg] of [[0, -1], [n - 1, 1]]) {
    const e = S[k], ang = Math.atan2(e.tx, e.tz), ox = e.x + sg * e.tx * .2, oz = e.z + sg * e.tz * .2;
    g.quad(rioP(k, -M, yP), rioP(k, M, yP), rioP(k, M, .05), rioP(k, -M, .05), undefined, CONC2);
    if (RIO.hondo) deco.caja(e.x - sg * e.tx * .12, yP, e.z - sg * e.tz * .12, 11.5, 2.5, .3, ang, col3('#1a1d1c'), null, false, false);
    deco.caja(ox, 0, oz, M * 2 + 1.3, .78, .42, ang, PRETIL); deco.caja(ox, .78, oz, M * 2 + 1.5, .1, .6, ang, TAPA);
    colAgrega({ x: ox, z: oz, hx: M + .7, hz: .35, a: ang });
  }
  scene.add(g.mallas(MAT_VC2, 'rio-taludes'));
  const tAgua = TX.agua();
  const mAgua = agua.malla(new THREE.MeshLambertMaterial({ map: tAgua, color: 0xbfe6ee }), 'rio-agua'); scene.add(mAgua);
  ANIMA.push((dt) => { tAgua.offset.y -= dt * .06; });
  if (RIO.hondo) {
    const mm = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false, depthTest: false });
    mm.stencilWrite = true; mm.stencilFunc = THREE.AlwaysStencilFunc; mm.stencilRef = 1; mm.stencilZPass = mm.stencilFail = mm.stencilZFail = THREE.ReplaceStencilOp;
    const mMasc = masc.malla(mm, 'rio-mascara'); mMasc.renderOrder = -5; scene.add(mMasc);
  }
  rioPuentes();
  puenteDelAmor();
  // letreros del malecón (nomenclatura verde) y del río
  const c = RIO.cam;
  for (const s of [c.L * .13, c.L * .63]) { const p = c.en(s, 8.2, {}); letrero('MALECÓN DEL RÍO\nDE LOS GÓMEZ', 5.4, 1.5, p.x, 4.6, p.z, Math.atan2(p.tx, p.tz) + Math.PI, { fondo: '#0b6b3a' }); }
}

// Puentes: donde un camino pasa sobre el canal se le pone losa por debajo, barandal y colisión en las orillas del tablero
function rioPuentes() {
  const g = DEC.vc, M = RIO.M, tmp = {};
  const dentro = (x, z) => { const r = rioLat(x, z); return !r.fuera && r.d < M + .5; };
  RIO.puentes = [];
  for (const c of CAMINOS) {
    if (c === RIO.cam || c.elevada) continue;
    let ok = false; for (let i = 0; i < c.n; i += 2) if (c.X[i] > RIO.caja[0] && c.X[i] < RIO.caja[2] && c.Z[i] > RIO.caja[1] && c.Z[i] < RIO.caja[3]) { ok = true; break; }
    if (!ok) continue;
    const m = c.medioTot; let ini = -1;
    for (let s = 0; s <= c.L; s += 1) {
      let d = false; for (const lat of [-m, -m / 2, 0, m / 2, m]) { c.en(s, lat, tmp); if (dentro(tmp.x, tmp.z)) { d = true; break; } }
      if (d && ini < 0) ini = s;
      if (ini >= 0 && (!d || s + 1 > c.L)) { rioPuente(c, Math.max(0, ini - 1), s, dentro); ini = -1; }
    }
  }
}
function rioPuente(c, s0, s1, dentro) {
  const g = DEC.vc, g2 = DEC.vc2, m = c.medioTot, fino = c.tipo === 'calzada' || c.tipo === 'lm';
  const LOSA = col3('#a39f96'), COL = col3(fino ? '#d9b9a6' : '#d5d3cc'), COL2 = col3(fino ? '#b98f7c' : '#8f9499');
  RIO.puentes.push({ c, s0, s1 });
  const N = Math.max(1, Math.round((s1 - s0) / 3));
  for (let k = 0; k < N; k++) { // losa: cara de abajo y cantos
    const a = c.en(s0 + (s1 - s0) * k / N, 0, {}), b = c.en(s0 + (s1 - s0) * (k + 1) / N, 0, {}), e = m + .3;
    const L0 = [a.x + a.tz * e, -1, a.z - a.tx * e], R0 = [a.x - a.tz * e, -1, a.z + a.tx * e], L1 = [b.x + b.tz * e, -1, b.z - b.tx * e], R1 = [b.x - b.tz * e, -1, b.z + b.tx * e];
    g2.quad(L0, L1, R1, R0, undefined, LOSA);
    const up = q => [q[0], .14, q[2]];
    g2.quad(R0, R1, up(R1), up(R0), undefined, LOSA); g2.quad(L1, L0, up(L0), up(L1), undefined, LOSA);
  }
  for (const sg of [-1, 1]) { // barandal sólo en el tramo que vuela sobre el canal
    const lat = sg * (m + .12); let ini = -1;
    for (let s = s0 - 2; s <= s1 + 2.01; s += .5) {
      const p = c.en(clamp(s, 0, c.L), lat, {}), d = s >= 0 && s <= c.L && dentro(p.x, p.z);
      if (d && ini < 0) ini = s;
      if (ini >= 0 && (!d || s + .5 > s1 + 2)) {
        const fin = s, n = Math.max(1, Math.round((fin - ini) / 2.2));
        for (let k = 0; k <= n; k++) {
          const sa = ini + (fin - ini) * k / n, a = c.en(sa, lat, {}), ang = Math.atan2(a.tx, a.tz), punta = k === 0 || k === n;
          g.caja(a.x, 0, a.z, punta ? .6 : .26, punta ? 1.45 : 1.12, punta ? .6 : .26, ang, punta ? COL2 : COL);                     // postes; pilastra en las puntas
          if (punta) { colAgrega({ x: a.x, z: a.z, r: 1.15 }); if (fino) { g.caja(a.x, 1.45, a.z, .16, 2.6, .16, ang, col3('#3a3f44')); g.agregaGeom(GEO_FAROL, mat4(a.x, 4.3, a.z), col3('#fff3cf')); LUCES_HITO.push([a.x, 4.3, a.z]); } }
          if (k === n) break;
          const b = c.en(ini + (fin - ini) * (k + 1) / n, lat, {}), mx = (a.x + b.x) / 2, mz = (a.z + b.z) / 2, len = Math.hypot(b.x - a.x, b.z - a.z), an = Math.atan2(b.x - a.x, b.z - a.z);
          g.caja(mx, 0, mz, .34, .26, len, an, COL2);            // guarnición
          g.caja(mx, 1.0, mz, .3, .14, len, an, COL2);           // pasamanos
          if (fino) g.caja(mx, .26, mz, .16, .74, len - .5, an, COL);   // antepecho de cantera (un solo tablero por tramo: barato de dibujar)
          else g.caja(mx, .55, mz, .08, .08, len, an, COL);
          colAgrega({ x: mx, z: mz, hx: .28, hz: len / 2 + .05, a: an });
        }
        ini = -1;
      }
    }
  }
}
const GEO_FAROL = new THREE.SphereGeometry(.34, 6, 4);
const LUCES_HITO = [];   // [x, y, z] puntos de luz cálida que se prenden de noche (faroles e iluminación de monumentos)

// ============================================================
//  PUENTE DEL AMOR: el paseo peatonal del centro de la Calzada sube en arco y pasa sobre los dos malecones
//  (el arroyo vehicular) y sobre el río. Barandal blanco con candados, arco rojo con corazón.
// ============================================================
function puenteDelAmor() {   // se dibuja en un marco local: origen en el cruce del río con la Calzada, +z a lo largo de la Calzada (hacia el oriente)
  if (!RIO.pc) return;
  conMarco(RIO.pc.x, RIO.pc.z, Math.atan2(RIO.pc.tx, RIO.pc.tz), puenteDelAmorLocal);
}
function puenteDelAmorLocal() {
  const g = DEC.vc, g2 = DEC.vc2, zc = 0, zs = RIO.crucesCalz.length >= 2 ? RIO.crucesCalz.map(s => s - RIO.sCalz) : [zc - 27, zc + 27];
  const H1 = Math.max(zc - zs[0], zs[zs.length - 1] - zc) + 11, RAMPA = 22, A = 2.4, Y0 = 5.4, Y1 = 6.5;
  const yDe = dz => { const a = Math.abs(dz); return a <= H1 ? Y0 + (Y1 - Y0) * Math.cos(a / H1 * Math.PI / 2) : lerp(Y0, .2, clamp((a - H1) / RAMPA, 0, 1)); };
  const BL = col3('#f4f4f1'), GR = col3('#cfd2d4'), ROJO = col3('#d62839'), PISO = col3('#d8cfc2'), CONC = col3('#bdb8ae');
  reserva(-8.5, zc - H1 - RAMPA - 2, 8.5, zc + H1 + RAMPA + 2);
  const N = 34, T = H1 + RAMPA;
  for (let i = 0; i < N; i++) {
    const d0 = -T + 2 * T * i / N, d1 = -T + 2 * T * (i + 1) / N, y0 = yDe(d0), y1 = yDe(d1), z0 = zc + d0, z1 = zc + d1;
    g2.quad([-A, y0, z0], [A, y0, z0], [A, y1, z1], [-A, y1, z1], undefined, PISO);                                  // piso
    for (const s of [-1, 1]) {
      g2.quad([s * A, y0 - .45, z0], [s * A, y1 - .45, z1], [s * A, y1, z1], [s * A, y0, z0], undefined, BL);       // viga de orilla
      g2.quad([s * A, y0 + 1.05, z0], [s * A, y1 + 1.05, z1], [s * A, y1 + 1.15, z1], [s * A, y0 + 1.15, z0], undefined, BL); // pasamanos
      if (i % 2 === 0) g.caja(s * A, y0, z0, .1, 1.1, .1, 0, GR);                                                    // postes del barandal
      if (i % 2 === 0 && Math.abs(d0) < H1) for (let k = 0; k < 2; k++) g.caja(s * (A + .06), y0 + .35 + k * .3, z0 + 1 + k * .9, .09, .14, .12, 0, col3(elige(['#e63946', '#ffb703', '#ff006e', '#8338ec', '#3a86ff', '#c9c9c9']))); // candados
    }
  }
  // apoyos: en las franjas de pasto entre cada malecón y el canal, y donde arrancan las rampas
  const lib = RIO.M / RIO.pc.sen + 1.6;
  for (const dz of [-lib, lib, -H1, H1]) { const y = yDe(dz) - .45; g.caja(0, 0, zc + dz, 3.6, y, .9, 0, CONC); g.caja(0, y - .5, zc + dz, 5.2, .5, 1.2, 0, CONC); colAgrega({ x: 0, z: zc + dz, hx: 1.9, hz: .6, a: 0 }); }
  for (const s of [-1, 1]) { // base de cada rampa (maciza) para que no se le meta un auto por debajo
    const zm = zc + s * (H1 + RAMPA * .62); g.caja(0, 0, zm, A * 2 - .2, 1.6, RAMPA * .7, 0, CONC); colAgrega({ x: 0, z: zm, hx: A + .2, hz: RAMPA * .38, a: 0 });
  }
  // arco rojo de acero sobre el tramo central, con tirantes
  const R1 = lib + 6, HA = 7.5;
  for (const s of [-1, 1]) {
    const pts = []; for (let k = 0; k <= 12; k++) { const u = k / 12 * 2 - 1; pts.push(new THREE.Vector3(s * (A + .15), yDe(u * R1) + .2 + HA * (1 - u * u), zc + u * R1)); }
    g.agregaGeom(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 16, .2, 5, false), new THREE.Matrix4(), ROJO);
    for (let k = 1; k < 8; k++) { const u = k / 8 * 2 - 1, yb = yDe(u * R1) + 1.15, yt = yDe(u * R1) + .2 + HA * (1 - u * u); if (yt - yb > .4) g.caja(s * (A + .15), yb, zc + u * R1, .06, yt - yb, .06, 0, GR); }
  }
  for (const u of [-.55, 0, .55]) g.caja(0, yDe(u * R1) + .1 + HA * (1 - u * u), zc + u * R1, A * 2 + .5, .16, .16, 0, ROJO);   // riostras
  // corazón y letrero a cada lado (se ven desde los carriles de la Calzada y desde el malecón)
  const cor = new THREE.Shape(); cor.moveTo(0, -1.6); cor.bezierCurveTo(-3.2, .6, -1.6, 2.6, 0, 1.2); cor.bezierCurveTo(1.6, 2.6, 3.2, .6, 0, -1.6);
  const hue = new THREE.Path(); hue.moveTo(0, -1.05); hue.bezierCurveTo(-2.4, .5, -1.25, 1.95, 0, .75); hue.bezierCurveTo(1.25, 1.95, 2.4, .5, 0, -1.05); cor.holes.push(hue);
  const geoCor = new THREE.ExtrudeGeometry(cor, { depth: .24, bevelEnabled: false, curveSegments: 6 });
  for (const s of [-1, 1]) {
    g.agregaGeom(geoCor, mat4(s * (A + .3) - .12, Y1 + 4.3, zc, Math.PI / 2, 1.25, 1.25, 1), ROJO);
    letrero('PUENTE DEL AMOR', 9, 1.15, s * (A + .32), Y1 + .58, zc, s * Math.PI / 2, { fondo: '#ffffff', color: '#d62839', borde: false, fuente: 'Georgia, serif' }, false).material.side = THREE.FrontSide;   // una cara: por detrás no se ve al revés
  }
  LUCES_HITO.push([0, Y1 + 5, zc], [-A, Y1 + 1.5, zc - 14], [A, Y1 + 1.5, zc + 14]);
  RIO.amor = { H1, RAMPA, A };   // para los cajones de la Media Luna Roja al pie de cada rampa (dinero.js)
  HITOS.push({ n: 'Puente del Amor', x: 0, z: zc, h: 17, ico: '♥', col: '#d62839' });   // (el marco lo pasa a coordenadas del mundo)
  planoArte('puente-amor-lado', 60, 18, -A - .4, Y1 + 3, zc, -Math.PI / 2, true);
}

// río en el minimapa
function rioMapa(x, P) {
  x.strokeStyle = '#4f8fb8'; x.lineWidth = Math.max(3, RIO.AGUA * 2.4 * MAPA.esc); x.lineCap = 'butt'; x.lineJoin = 'round';
  x.beginPath(); RIO.S.forEach((s, i) => { const [a, b] = P(s.x, s.z); i ? x.lineTo(a, b) : x.moveTo(a, b); }); x.stroke();
}
