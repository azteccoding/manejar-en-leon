'use strict';
// ============================================================
//  ESTACIONAMIENTO DE ALTACIA con autos de verdad (Jorge 10-dic):
//  - los autos estacionados son autos como los del tráfico (los chocas, los volteas, echan humo)
//  - unos van llegando desde López Mateos y se estacionan; otros se echan en reversa y salen de la plaza
//  - una PLUMA en la entrada y otra en la salida: dejan pasar auto por auto
//  Los que están quietos se dibujan con una malla instanciada por modelo (pocas llamadas de dibujo);
//  cuando uno se mueve, lo chocas o lo volteas, se "despierta" y pasa a tener su propia malla.
// ============================================================
const EST = { reloj: 0, spots: [], deuda: 0, tSuelto: 0, cajaIM: null, cajaLib: [], listo: false, autos: [], caj: [], filas: [], plumas: [], inst: {}, libres: {}, geo: {}, mat: {}, carril: null, sE: 0, tLleg: 4, tSal: 2, tChk: 0, cap: 4 };
const _EX = -252.6, _SX = -259.4, _ZP = 185, _ZC = 200.75;   // carril de entrada, de salida, línea de las plumas, carril de López Mateos junto a la banqueta (coordenadas locales del marco de Altacia)
const LOTE_STUB = { coches: [] };
function _lw(lx, lz) { const m = LOTE.m, c = Math.cos(m.ang), s = Math.sin(m.ang); return [m.x + c * lx + s * lz, m.z - s * lx + c * lz]; }
function _wl(x, z) { const m = LOTE.m, c = Math.cos(m.ang), s = Math.sin(m.ang), dx = x - m.x, dz = z - m.z; return [c * dx - s * dz, s * dx + c * dz]; }
function _hw(hx, hz) { const m = LOTE.m, c = Math.cos(m.ang), s = Math.sin(m.ang); return [c * hx + s * hz, -s * hx + c * hz]; }
function _hl(hx, hz) { const m = LOTE.m, c = Math.cos(m.ang), s = Math.sin(m.ang); return [c * hx - s * hz, s * hx + c * hz]; }
// ---- trayectorias: polilíneas en coordenadas locales ----
function _bez(a, b, c, n = 12) { const r = []; for (let i = 0; i <= n; i++) { const t = i / n, u = 1 - t; r.push([u * u * a[0] + 2 * u * t * b[0] + t * t * c[0], u * u * a[1] + 2 * u * t * b[1] + t * t * c[1]]); } return r; }
function _tramo(partes, o = {}) {
  const P = []; for (const q of partes) for (const p of q) { const u = P[P.length - 1]; if (!u || Math.hypot(p[0] - u[0], p[1] - u[1]) > .05) P.push(p); }
  const S = [0]; for (let i = 1; i < P.length; i++) S.push(S[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
  return { P, S, L: S[S.length - 1], rev: false, vmax: 4.5, ...o };
}
function _enTramo(t, d, out) {
  let i = 1; while (i < t.S.length - 1 && t.S[i] < d) i++;
  const a = t.P[i - 1], b = t.P[i], l = t.S[i] - t.S[i - 1] || 1, k = clamp((d - t.S[i - 1]) / l, 0, 1);
  out[0] = a[0] + (b[0] - a[0]) * k; out[1] = a[1] + (b[1] - a[1]) * k; out[2] = (b[0] - a[0]) / l; out[3] = (b[1] - a[1]) / l; return out;
}
// ---- mallas compartidas: geometría con carrocería blanca y material del color del auto (igual que la malla instanciada) ----
function _geoLote(tipo) { return EST.geo[tipo] || (EST.geo[tipo] = geoVehiculo(tipo, tipo === 'taxi' ? '#13883f' : '#ffffff').malla(MAT_AUTO).geometry); }
function _matLote(col) { return EST.mat[col] || (EST.mat[col] = new THREE.MeshLambertMaterial({ vertexColors: true, color: col })); }
function _tinte(v) { return v.tipo === 'taxi' ? '#ffffff' : (v.col || '#bdc3c7'); }
const _m4L = new THREE.Matrix4(), _qL = new THREE.Quaternion(), _pL = new THREE.Vector3(), _sL = new THREE.Vector3(1, 1, 1), _s0 = new THREE.Vector3(0, 0, 0), _cL = new THREE.Color(), _upL = new THREE.Vector3(0, 1, 0);
// malla instanciada: 'm' = el modelo de verdad (Altacia y los cercanos), 'c' = la cajita sencilla de siempre (los lejanos de la ciudad)
function _ponInst(v, cual) {
  const caja = cual === 'c', im = caja ? EST.cajaIM : EST.inst[v.tipo], lib = caja ? EST.cajaLib : EST.libres[v.tipo], i = lib.pop(); if (i === undefined) return;
  if (i >= im.count) im.count = i + 1;   // solo se dibujan hasta el último usado
  v.iMesh = im; v.iLib = lib; v.iInst = i; v.iCual = cual;
  _qL.setFromAxisAngle(_upL, caja ? Math.atan2(v.hx, v.hz) : Math.atan2(-v.hz, v.hx)); _m4L.compose(_pL.set(v.x, v.y, v.z), _qL, _sL); im.setMatrixAt(i, _m4L); im.instanceMatrix.needsUpdate = true;
  im.setColorAt(i, _cL.set(_tinte(v))); im.instanceColor.needsUpdate = true;
}
function _quitaInst(v) {
  if (!v.iMesh || v.iInst < 0) return;
  _m4L.compose(_pL.set(0, -50, 0), _qL.identity(), _s0); v.iMesh.setMatrixAt(v.iInst, _m4L); v.iMesh.instanceMatrix.needsUpdate = true; v.iLib.push(v.iInst); v.iInst = -1; v.iMesh = null;
}
function _duerme(v) {   // pasa a la malla instanciada (quieto en su cajón)
  if (v.g && v.g.parent) { scene.remove(v.g); if (!v.g.userData.lote && v.g.geometry) v.g.geometry.dispose(); }
  v.g = new THREE.Object3D(); v.g.visible = false; v.activo = false; v.dormido = true;
  _ponInst(v, v.tipo !== 'camion' && Math.hypot(v.x - camera.position.x, v.z - camera.position.z) > 200 ? 'c' : 'm');
}
function _despierta(v) {
  if (!v.dormido) return;
  _quitaInst(v);
  const m = new THREE.Mesh(_geoLote(v.tipo), _matLote(_tinte(v))); m.userData.lote = true; m.position.set(v.x, v.y, v.z); m.rotation.y = Math.atan2(-v.hz, v.hx);
  scene.add(m); v.g = m; v.activo = true; v.dormido = false; m.visible = traficoOn;
}
function _ponEnCajon(v, k) {   // lo deja quieto en el cajón k (de frente hacia adentro del cajón)
  const [x, z] = _lw(k.x, k.z), h = _hw(0, k.norte ? -1 : 1);
  v.x = x; v.z = z; v.y = 0; v.hx = h[0]; v.hz = h[1]; v.v = 0; k.auto = v; k.res = null; v.lot = { modo: 'quieto', k };
}
function _ponEnSpot(v, sp) {
  v.x = sp.x; v.z = sp.z; v.y = 0; v.hx = sp.hx; v.hz = sp.hz; v.v = 0; sp.auto = v; v.lot = { modo: 'quieto', sp };
  v.tSale = EST.reloj + 20 + Math.random() * ((sp.tMax || 600) - 40);   // a lo mucho 10 minutos (reales, jugando) y se va; taxis y autobuses esperando pasaje: hasta 20
}
// ---- se arma al crear el tráfico ----
function creaLote() {
  if (!LOTE.m || !LOTE.filas.length) return;
  EST.listo = true;
  const LM = caminoPorNombre('Boulevard Adolfo López Mateos');
  EST.carril = CARRILES.find(l => l.c === LM && !l.bus && Math.abs(l.off - 14.25) < .01);
  { const [x, z] = _lw(-244, _ZC); let b = null; for (let i = 0; i < LM.n - 1; i++) { const r = proySeg(LM, i, x, z, {}); if (!b || r.d < b.d) b = r; } EST.sE = b.s; }
  // cajones: en cada fila uno cada 3 m de cada lado del pasillo
  for (const f of LOTE.filas) { const za = (f.z0 + f.z1) / 2; EST.filas.push(za);
    for (let x = f.x0 + 3; x < f.x1 - 3; x += 3) for (const norte of [true, false]) EST.caj.push({ x, z: norte ? f.z0 + 3 : f.z1 - 3, za, norte, auto: null, res: null }); }
  const idx = new Map(EST.caj.map(k => [k.x + ',' + k.z, k]));
  const tipos = [...PESOS.map(p => p[0]), 'camion'];
  const capM = EST.caj.length + SUELTOS.length;
  for (const t of tipos) { const im = new THREE.InstancedMesh(_geoLote(t), MAT_AUTO, capM); im.frustumCulled = false; im.name = 'lote-' + t;
    _m4L.compose(_pL.set(0, -50, 0), _qL.identity(), _s0); for (let i = 0; i < capM; i++) { im.setMatrixAt(i, _m4L); im.setColorAt(i, _cL.set('#ffffff')); }
    im.count = 0; scene.add(im); EST.inst[t] = im; EST.libres[t] = []; for (let i = capM - 1; i >= 0; i--) EST.libres[t].push(i); }
  // la cajita de siempre para los estacionados lejanos del resto de la ciudad
  { const g = new Geo(); autoEstacionado(g, 0, 0, 0, '#ffffff'); const im = new THREE.InstancedMesh(g.malla(MAT_AUTO).geometry, MAT_AUTO, SUELTOS.length + EST.caj.length + 1); im.frustumCulled = false; im.name = 'estacionados-ciudad';
    _m4L.compose(_pL.set(0, -50, 0), _qL.identity(), _s0); for (let i = 0; i <= SUELTOS.length + EST.caj.length; i++) { im.setMatrixAt(i, _m4L); im.setColorAt(i, _cL.set('#ffffff')); }
    im.count = 0; scene.add(im); EST.cajaIM = im; EST.cajaLib = []; for (let i = SUELTOS.length + EST.caj.length; i >= 0; i--) EST.cajaLib.push(i); }
  for (const a of LOTE.autos) {
    const k = idx.get(a.x + ',' + a.z); if (!k) continue;
    let tipo = tipoAlAzar(); if (tipo === 'taxi') tipo = 'sedan3';
    const o = TIPOS[tipo];
    const v = { tipo, g: null, carril: LOTE_STUB, s: 0, v: 0, vmax: 4.5, largo: o.L, ancho: o.W, espera: 0, golpe: 0, x: 0, z: 0, y: 0, hx: 1, hz: 0, col: a.col, esLote: true };
    _ponEnCajon(v, k); _duerme(v); TRAF.push(v); EST.autos.push(v);
  }
  EST.cap = clamp(Math.round(EST.autos.length / 12), 2, LIG ? 3 : 5);
  // el resto de los estacionados de la ciudad (cocheras de los dúplex, estacionamientos): autos de verdad que a lo mucho en 10 minutos se van
  for (const a of SUELTOS) {
    const sp = { x: a.x, z: a.z, hx: Math.sin(a.a), hz: Math.cos(a.a), auto: null, tMax: a.tMax || 600, tipo: a.tipo }; EST.spots.push(sp);
    let tipo = a.tipo || tipoAlAzar(); if (tipo === 'taxi' && !a.tipo) tipo = 'hatch2';
    const o = TIPOS[tipo];
    const v = { tipo, g: null, carril: LOTE_STUB, s: 0, v: 0, vmax: 5, largo: o.L, ancho: o.W, espera: 0, golpe: 0, x: 0, z: 0, y: 0, hx: 1, hz: 0, col: a.col, esLote: true };
    _ponEnSpot(v, sp); _duerme(v); TRAF.push(v); EST.autos.push(v);
  }
  // plumas (brazo con franjas rojas y blancas que sube y baja)
  for (const [px, lado, zs] of [[-255.05, 1, _ZP], [-256.95, -1, _ZP]]) {
    const g = new Geo(); for (let k = 0; k < 8; k++) g.caja(lado * (.3 + k * .6), -.06, 0, .6, .12, .1, 0, col3(k % 2 ? '#ffffff' : '#d0221c'));
    const brazo = g.malla(MAT_AUTO, 'pluma'); const base = new THREE.Group(); const [x, z] = _lw(px, zs);
    base.position.set(x, 1.05, z); base.rotation.y = LOTE.m.ang; base.add(brazo); base.userData.mundo = true; scene.add(base);
    EST.plumas.push({ brazo, lado, ang: 0, dueno: null, t: 0 });
  }
}
// ---- rutas ----
function _rutaLlegada(v, k) {
  const [lx, lz] = _wl(v.x, v.z), za = k.za, zl = za + 1.4;
  const segs = [
    _tramo([_bez([lx, lz], [_EX, _ZC], [_EX, 193]), [[_EX, _ZP + 3.4]]], { vmax: 4, puerta: EST.plumas[0] }),
    _tramo([[[_EX, _ZP + 3.4], [_EX, zl + 6]]], { vmax: 5, pasa: EST.plumas[0] }),
    _tramo([_bez([_EX, zl + 6], [_EX, zl], [_EX + 6, zl]), [[k.x - 5.5, zl]], _bez([k.x - 5.5, zl], [k.x, zl], [k.x, k.z])], { vmax: 5.5, fin: 'aparca' }),
  ];
  return { modo: 'llega', segs, i: 0, d: 0, k, bloq: 0, fant: 0 };
}
function _rutaSalida(v, k) {
  const za = k.za, zl = za - 1.4;
  const segs = [
    _tramo([_bez([k.x, k.z], [k.x, zl], [k.x + 5.5, zl])], { vmax: 1.6, rev: true }),
    _tramo([[[k.x + 5.5, zl], [-245, zl]], _bez([-245, zl], [_SX, zl], [_SX, zl + 6]), [[_SX, _ZP - 3.4]]], { vmax: 6, puerta: EST.plumas[1] }),
    _tramo([[[_SX, _ZP - 3.4], [_SX, 196]]], { vmax: 3.5, pasa: EST.plumas[1], unir: true }),
    _tramo([_bez([_SX, 196], [_SX, _ZC], [_SX - 7, _ZC]), [[-276, _ZC]]], { vmax: 6, fin: 'carril' }),
  ];
  return { modo: 'sale', segs, i: 0, d: 0, k, bloq: 0, fant: 0 };
}
// ---- un estacionado cualquiera de la ciudad se va: reversa si hace falta, espera hueco y se mete al carril más cercano ----
function _rutaSuelto(v) {
  const cc = caminosCerca(v.x, v.z).filter(r => r.c.tipo !== 'rampa' && !r.c.cerrado && r.d < 45).sort((a, b) => a.d - b.d)[0]; if (!cc) return null;
  const ls = CARRILES.filter(l => l.c === cc.c && !l.bus); if (!ls.length) return null;
  const l = ls.reduce((a, b) => Math.abs(b.off - cc.lat) < Math.abs(a.off - cc.lat) ? b : a);
  const sp = clamp(cc.s, 16, cc.c.L - 16), r0 = cc.c.en(sp, l.off, {}), q2 = cc.c.en(sp + l.dir * 12, l.off, {});
  const P = [v.x, v.z], segs = [];
  let Q = P;
  if ((r0.x - v.x) * v.hx + (r0.z - v.z) * v.hz < 0) { Q = [v.x - v.hx * 4.8, v.z - v.hz * 4.8]; segs.push(_tramo([[P, Q]], { vmax: 1.6, rev: true })); }
  const M = [Q[0] + (r0.x - Q[0]) * .45, Q[1] + (r0.z - Q[1]) * .45];
  segs.push(_tramo([_bez(Q, [Q[0] + (Q[0] - P[0]) * .01 + (M[0] - Q[0]) * .5, Q[1] + (Q[1] - P[1]) * .01 + (M[1] - Q[1]) * .5], M, 4)], { vmax: 3, unirL: { l, s: sp } }));
  segs.push(_tramo([_bez(M, [r0.x, r0.z], [q2.x, q2.z])], { vmax: 5, fin: 'carril', carrilL: { l, s0: sp } }));
  return { modo: 'sale', mundo: true, segs, i: 0, d: 0, sp: v.lot.sp, bloq: 0, fant: 0 };
}
function _libreGen(u) {
  const l = u.l; if (l.coches.some(c => { const d = (u.s - c.s) * l.dir; return d > -10 && d < 50; })) return false;
  const p = l.c.en(u.s, l.off, {}); return Math.hypot(JUG.x - p.x, JUG.z - p.z) > 9;
}
function _sDeX(lx) { return EST.sE + (-244 - lx); }   // s en López Mateos de un punto del carril de la banqueta (ahí el boulevard es recto y va hacia -x local)
function _libreParaUnir() {
  const l = EST.carril, sM = _sDeX(_SX - 4);
  if (l.coches.some(c => { const d = (sM - c.s) * l.dir; return d > -9 && d < 55; })) return false;
  const [x, z] = _lw(_SX - 4, _ZC); return Math.hypot(JUG.x - x, JUG.z - z) > 9;
}
// ---- llegadas: se toma un auto del tráfico que viene por el carril de la banqueta (o uno lejano que nadie ve) ----
function _pideLlegada() {
  const l = EST.carril; if (!l) return false;
  const libres = EST.caj.filter(k => !k.auto && !k.res && k.x >= -235 && k.x <= 244); if (!libres.length) return false;
  const apto = v => !v.lot && !v.vaLot && !v.esLote && !v.poli && !v.pico && !v.fijo && !v.volc && v.activo !== false && v.tipo !== 'camion' && v.tipo !== 'optibus' && !v.embiste && !v.retro;
  let v = l.coches.find(c => apto(c) && (EST.sE - c.s) * l.dir > 25 && (EST.sE - c.s) * l.dir < 300);
  if (!v) {   // nadie viene: uno del tráfico que esté lejos y no se vea entra al carril 140 m antes
    const sT = EST.sE - 270 * l.dir, [x, z] = _lw(-244 + 270, _ZC);
    if (Math.hypot(x - camera.position.x, z - camera.position.z) < 140 || l.coches.some(c => Math.abs(c.s - sT) < 22)) return false;
    v = TRAF.find(c => apto(c) && c.carril && c.carril.coches && !c.carril.bus && !c.carril.c.cerrado && c.carril !== l && Math.hypot(c.x - camera.position.x, c.z - camera.position.z) > 320);
    if (!v) return false;
    const i = v.carril.coches.indexOf(v); if (i >= 0) v.carril.coches.splice(i, 1);
    v.carril = l; v.s = sT; v.v = 9; l.coches.push(v);
  }
  const k = elige(libres); k.res = v;
  v.vaLot = k; v.vmax0 = v.vmax; v.vmax = Math.min(v.vmax, 8.5);
  return true;
}
function _pideSalida() {
  const q = EST.autos.filter(v => v.lot && v.lot.k && v.lot.modo === 'quieto' && !v.volc && (v.salud ?? 100) > 30);
  for (let n = 0; n < 6 && q.length; n++) {
    const v = elige(q), k = v.lot.k, [ax, az] = _lw(k.x + 3, k.za - 1.4);
    if (EST.autos.some(o => o !== v && o.lot && o.lot.modo !== 'quieto' && Math.hypot(o.x - ax, o.z - az) < 11)) continue;
    if (Math.hypot(JUG.x - ax, JUG.z - az) < 6) continue;
    _despierta(v); k.auto = null; k.res = v; v.lot = _rutaSalida(v, k); return true;
  }
  return false;
}
// ---- cuando la grúa se lleva un auto volteado del estacionamiento: vuelve a un cajón libre ----
function loteRespawn(v) {
  if (v.lot && v.lot.sp || v.suelta) {   // uno de la ciudad: libera su lugar y sigue como auto del tráfico
    if (v.lot && v.lot.sp && v.lot.sp.auto === v) v.lot.sp.auto = null;
    if (v.enCarril) { const i = v.enCarril.coches.indexOf(v); if (i >= 0) v.enCarril.coches.splice(i, 1); v.enCarril = null; }
    v.lot = null; v.esLote = false; v.suelta = false; v.carril = elige(CARRILES.filter(q => !q.bus && !q.c.cerrado && q.c.tipo !== 'rampa')); v.quitar = true; EST.deuda++;
    if (v.dormido) _despierta(v); v.vmax = 12; respawn(v); return;
  }
  if (v.lot) { for (const p of EST.plumas) if (p.dueno === v) p.dueno = null; const k = v.lot.k; if (k) { if (k.res === v) k.res = null; if (k.auto === v) k.auto = null; } }
  if (v.carril && v.carril.coches) { const i = v.carril.coches.indexOf(v); if (i >= 0) v.carril.coches.splice(i, 1); }
  v.carril = LOTE_STUB; v.vaLot = null;
  const libres = EST.caj.filter(k => !k.auto && !k.res); if (!libres.length) return;
  v.esLote = true; v.quitar = false; if (!EST.autos.includes(v)) EST.autos.push(v);
  _ponEnCajon(v, elige(libres)); if (!v.dormido) _duerme(v);
}
// ---- cada cuadro ----
const _tp = [0, 0, 0, 0];
function actualizaLote(dt, ns) {
  if (!EST.listo) return ns;
  const cx = camera.position.x, cz = camera.position.z;
  // plumas
  for (const p of EST.plumas) {
    if (p.dueno && (p.t -= dt) <= 0) p.ang = Math.min(1.45, p.ang + 1.3 * dt); else if (!p.dueno) p.ang = Math.max(0, p.ang - 1.1 * dt);
    p.brazo.rotation.z = p.lado * p.ang;
  }
  // autos del carril que van a entrar
  const l = EST.carril;
  if (l) for (let i = l.coches.length - 1; i >= 0; i--) { const v = l.coches[i]; if (!v.vaLot || v.lot) continue;
    if ((EST.sE - v.s) * l.dir <= 0) { const k = v.vaLot; v.vaLot = null; v.vmax = v.vmax0; v.esLote = true; v.quitar = false; if (!EST.autos.includes(v)) EST.autos.push(v); v.lot = _rutaLlegada(v, k); v.enCarril = l; } }
  // nuevas llegadas y salidas (1 de cada 12, auto por auto por cada pluma)
  if ((EST.tChk -= dt) <= 0) { EST.tChk = 1;
    const lleg = TRAF.filter(v => v.vaLot || (v.lot && v.lot.modo === 'llega')).length, sal = EST.autos.filter(v => v.lot && v.lot.modo === 'sale' && !v.lot.mundo).length;
    if ((EST.tLleg -= 1) <= 0 && lleg < EST.cap && _pideLlegada()) EST.tLleg = 6 + Math.random() * 8;
    if ((EST.tSal -= 1) <= 0 && sal < EST.cap && _pideSalida()) EST.tSal = 6 + Math.random() * 8;
  }
  EST.reloj += dt;
  // los estacionados del resto de la ciudad: cada segundo, cerca = modelo de verdad / lejos = cajita; al que se le acabó su tiempo, se va
  if ((EST.tSuelto -= dt) <= 0) { EST.tSuelto = 1;
    let nm = EST.autos.filter(v => v.lot && v.lot.mundo && v.lot.modo !== 'quieto').length;
    for (const v of EST.autos) if (v.dormido) { const q = v.tipo !== 'camion' && Math.hypot(v.x - cx, v.z - cz) > 200 ? 'c' : 'm'; if (q !== v.iCual) { _quitaInst(v); _ponInst(v, q); } }
    for (const sp of EST.spots) { const v = sp.auto; if (!v || !v.dormido) continue;
      const d = Math.hypot(v.x - cx, v.z - cz);
      if (EST.reloj < v.tSale) continue;
      if (d > 260) { v.tSale = EST.reloj + 30 + Math.random() * ((sp.tMax || 600) - 60); continue; }   // nadie lo ve: que se vaya otro rato
      if (nm >= (LIG ? 3 : 5)) continue;
      const r = _rutaSuelto(v); if (!r) { v.tSale = EST.reloj + 600; continue; }
      _despierta(v); sp.auto = null; v.lot = r; v.suelta = true; nm++; }
    // a los lugares que quedaron vacíos (y que nadie ve) llega otro auto del tráfico
    const vacios = EST.deuda > 0 ? EST.spots.filter(sp => !sp.auto && Math.hypot(sp.x - cx, sp.z - cz) > 350) : [];
    for (let n = 0; n < 2 && EST.deuda > 0 && vacios.length; n++) {
      const sp = vacios.splice(Math.floor(Math.random() * vacios.length), 1)[0];
      const v = TRAF.find(c => !c.lot && !c.vaLot && !c.esLote && !c.pico && !c.fijo && !c.volc && !c.poli && c.activo !== false && (sp.tipo ? c.tipo === sp.tipo : c.tipo !== 'camion') && c.tipo !== 'optibus' && !c.paradaCada && c.carril && c.carril.coches && Math.hypot(c.x - cx, c.z - cz) > 320);
      if (!v) continue;
      const i = v.carril.coches.indexOf(v); if (i >= 0) v.carril.coches.splice(i, 1); v.carril = LOTE_STUB; v.esLote = true; v.quitar = false; if (!EST.autos.includes(v)) EST.autos.push(v);
      _ponEnSpot(v, sp); _duerme(v); EST.deuda--;
    }
  }
  const mov = EST.autos.filter(v => v.lot && v.lot.modo !== 'quieto' && !v.volc);
  for (const v of EST.autos) {
    if (v.dormido && (v.volc || (v.salud ?? 100) < 100)) _despierta(v);   // lo chocaste: ya es un auto suelto
    if (v.volc) continue;
    if (!v.lot) continue;
    if (v.lot.modo === 'quieto') {
      if (!v.dormido && !(v.golpe > 0) && Math.hypot(v.x - cx, v.z - cz) > 220) _duerme(v);
      if (v.golpe > 0) v.golpe -= dt;
      continue;
    }
    const L = v.lot; let sg = L.segs[L.i];
    let obj = sg.vmax;
    const nxt = L.segs[L.i + 1], rest = sg.L - L.d;
    const p = sg.puerta;
    if (p && rest < 14 && !p.dueno && p.ang < .02) { p.dueno = v; p.t = 1.3; }   // la boletera: unos segundos y sube la pluma
    const cambia = !!nxt && nxt.rev !== sg.rev, espera = !!nxt && ((p && !(p.dueno === v && p.ang > 1.3)) || (sg.unir && !_libreParaUnir()) || (sg.unirL && !_libreGen(sg.unirL)));
    const alto = !nxt ? sg.fin === 'aparca' : (cambia || espera);
    if (alto) obj = Math.min(obj, Math.sqrt(Math.max(0, rest - .05) * 2.4));
    // no chocar con los de enfrente (otros autos del estacionamiento y tú)
    _enTramo(sg, L.d, _tp); let mx = _tp[2], mz = _tp[3]; if (!L.mundo) { const w = _hw(mx, mz); mx = w[0]; mz = w[1]; }
    let porJug = false, porOtro = false;
    const mira = (ox, oz, largo, esJ) => { const dx = ox - v.x, dz = oz - v.z, al = dx * mx + dz * mz, la = Math.abs(dx * mz - dz * mx);
      if (al > 0 && al < 20 && la < 2.3) { const gap = al - (v.largo + largo) / 2; const o = Math.max(0, (gap - 1.6) * 1.1); if (o < obj) { obj = o; if (o < .3) { if (esJ) porJug = true; else porOtro = true; } } } };
    mira(JUG.x, JUG.z, 4.6, true);
    if (!(L.fant > 0)) for (const o of mov) if (o !== v) mira(o.x, o.z, o.largo, false);
    if (L.fant > 0) L.fant -= dt;
    if (v.v < .1 && (porJug || porOtro)) { L.bloq += dt; if (porOtro && L.bloq > 7) { L.fant = 3; L.bloq = 0; } if (porJug && L.bloq > 3.5 && !(v.pitoT > 0)) { pitazo(v.x, v.z, 0); v.pitoT = 5; } } else L.bloq = 0;
    if (v.pitoT > 0) v.pitoT -= dt;
    if (v.golpe > 0) { v.golpe -= dt; obj = 0; }
    v.v += clamp(obj - v.v, -6 * dt, 2.2 * dt); if (v.v < 0) v.v = 0;
    L.d += v.v * dt;
    if (L.d >= sg.L - (alto ? .15 : 0)) {
      if (espera || (cambia && v.v > .45)) L.d = sg.L;   // se para antes de cambiar de reversa a adelante
      else if (nxt) { if (cambia) v.v = 0; L.d = Math.max(0, L.d - sg.L); L.i++;
        if (sg.unir) { v.carril = l; v.s = _sDeX(_SX); l.coches.push(v); v.enCarril = l; }
        if (sg.unirL) { const u = sg.unirL; v.carril = u.l; v.s = u.s; u.l.coches.push(v); v.enCarril = u.l; }   // ya entra al boulevard: los de atrás le dan el paso
        if (L.i === 1 && L.k && L.modo === 'sale' && L.k.res === v) L.k.res = null; sg = L.segs[L.i]; }
      else {   // fin de la ruta
        if (sg.fin === 'aparca') { _enTramo(sg, sg.L, _tp); _ponEnCajon(v, L.k); continue; }
        if (sg.fin === 'carril') { const lc = sg.carrilL ? sg.carrilL.l : l; if (L.mundo) EST.deuda++; v.lot = null; v.enCarril = null; v.esLote = false; v.suelta = false; v.quitar = true; v.vmax = lc.c.vmax * (.8 + Math.random() * .28); continue; }
      }
    }
    // al pasar la pluma, se cierra detrás de él
    if (sg.pasa && sg.pasa.dueno === v && L.d > 7) sg.pasa.dueno = null;
    // el que entra deja el carril del boulevard en cuanto se mete
    if (v.enCarril && L.modo === 'llega' && (L.i > 0 || L.d > 8)) { const i = v.enCarril.coches.indexOf(v); if (i >= 0) v.enCarril.coches.splice(i, 1); v.enCarril = null; v.carril = LOTE_STUB; }
    // posición
    _enTramo(sg, Math.min(L.d, sg.L), _tp);
    const [x, z] = L.mundo ? [_tp[0], _tp[1]] : _lw(_tp[0], _tp[1]); const hw = L.mundo ? [sg.rev ? -_tp[2] : _tp[2], sg.rev ? -_tp[3] : _tp[3]] : _hw(sg.rev ? -_tp[2] : _tp[2], sg.rev ? -_tp[3] : _tp[3]);
    if (v.enCarril && L.modo === 'sale') v.s = sg.carrilL ? sg.carrilL.s0 + sg.carrilL.l.dir * 12 * Math.min(1, L.d / sg.L) : _sDeX(_tp[0]);
    const yv = L.mundo && sg.carrilL ? sg.carrilL.l.c.en(v.s, sg.carrilL.l.off, _pp).y * Math.min(1, L.d / sg.L) : 0;
    v.x = x; v.z = z; v.y = yv; v.hx = hw[0]; v.hz = hw[1];
    const d2 = (x - cx) ** 2 + (z - cz) ** 2, vis = traficoOn && d2 < VISTA * VISTA * .7; v.g.visible = vis;
    if (vis) { v.g.position.set(x, yv, z); v.g.rotation.y = Math.atan2(-v.hz, v.hx); }
    if (vis && ns < SOMBRAS.mesh.instanceMatrix.count - 1 && d2 < 250 * 250) {
      _q.setFromAxisAngle(_yUp, Math.atan2(-v.hz, v.hx)); _m4.compose(_v3.set(x, .04, z), _q, _s3.set(v.largo * 1.15, 1, v.ancho * 1.5)); SOMBRAS.mesh.setMatrixAt(ns++, _m4);
    }
  }
  if (EST.autos.some(v => v.quitar)) EST.autos = EST.autos.filter(v => !v.quitar);
  return ns;
}
