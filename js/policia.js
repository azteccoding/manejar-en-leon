'use strict';
// ============================================================
//  POLICÍA DE LEÓN (Jorge 10-dic)
//  - Siempre rondan 3 sedanes (Policía Vial) y 3 camionetas (Policía de León); una siempre en el Centro, casi ninguna en Héroes de León
//  - Ilícitos (si una patrulla te ve): pasarte un alto, chocar un auto y huir, sentido contrario, subirte a la banqueta, carril de la oruga
//  - INFRACCIÓN: te sigue solo la que te vio; detente y te multan; si te pierde de vista 2 min (reales) se acaba
//  - DELITO: 2 min de persecución sin detenerte; te sigue la que te vio y las que estén cerca
//  - DELITO GRAVE: 6 min de persecución sin perderte de vista, o si chocas patrullas u otros autos siendo delito:
//    radio, más patrullas (máximo 10) y te cierran el paso
//  - TALLERES: el ovni (subirte a la isla) arregla la carrocería, el Parque Explora la transmisión,
//    la Feria te pinta el auto (4 colores, 4 veces por juego) y baja el delito grave a infracción
// ============================================================
TIPOS.patrulla = { nombre: 'Patrulla de la Policía Vial', forma: 'sedan', L: 4.5, W: 1.74, H: 1.5, colores: ['#f4f4f2'], policia: true };
TIPOS.patrullaPick = { nombre: 'Patrulla pickup de la Policía de León', forma: 'pickup', L: 5.8, W: 2.0, H: 1.95, gc: .35, rw: .45, colores: ['#f4f4f2'], policia: true };
const POLI = { patrullas: [], nivel: 0, tPersec: 0, tSinVer: 0, tVisto: 0, tAlto: 0, tParado: 0, choque: null, testigo: null, multas: 0, tRadio: 0, tRefuerzo: 0, tBloqueo: 0,
  cruces: new Set(), tContra: 0, tBanq: 0, tOruga: 0, centro: null, geo: {}, sirena: null, pinturas: 0, enFeria: false, menuPint: false, tTaller: 0, gPint: null };
const NIVELES = ['', 'INFRACCIÓN', 'DELITO', 'DELITO GRAVE'];
const AZUL_POLI = '#16264f';
// ---------- modelos ----------
function _recorta(pts, x0, quedaMayor) {   // recorta un polígono con la línea x = x0 (se queda con x >= x0 o x <= x0)
  const dentro = p => quedaMayor ? p[0] >= x0 : p[0] <= x0, r = [];
  for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length];
    if (dentro(a)) r.push(a);
    if (dentro(a) !== dentro(b)) { const t = (x0 - a[0]) / (b[0] - a[0]); r.push([x0, a[1] + t * (b[1] - a[1])]); } }
  return r;
}
function _texPoli(lineas, w, h, o = {}) {
  return new THREE.CanvasTexture(lienzo(w, h, (c) => {
    if (o.franja) { c.fillStyle = AZUL_POLI; c.beginPath(); c.moveTo(w * .02, h); c.lineTo(w * .1, h); c.lineTo(w * .2, 0); c.lineTo(w * .12, 0); c.fill(); c.fillStyle = '#2b62c9'; c.beginPath(); c.moveTo(w * .11, h); c.lineTo(w * .13, h); c.lineTo(w * .23, 0); c.lineTo(w * .21, 0); c.fill(); }
    c.fillStyle = AZUL_POLI; c.textAlign = 'center'; c.textBaseline = 'middle';
    lineas.forEach((t, i) => { c.font = `bold ${i === 0 ? h * .42 : h * .3}px Arial, sans-serif`; c.fillText(t, w * (o.franja ? .6 : .5), h * (lineas.length === 1 ? .5 : (i === 0 ? .34 : .74))); });
  }));
}
function mallaPatrulla(tipo, unidad) {
  const o = TIPOS[tipo], P = perfilDe(o), W = o.W, g = geoVehiculo(tipo, '#f4f4f2'), AZ = col3(AZUL_POLI), NEG = col3('#111317');
  const ext = (pts, col) => { if (pts.length < 3) return; const sh = new THREE.Shape(pts.map(p => new THREE.Vector2(p[0], p[1]))); g.agregaGeom(new THREE.ExtrudeGeometry(sh, { depth: W + .024, bevelEnabled: false }), mat4(0, 0, -W / 2 - .012), col); };
  if (tipo === 'patrulla') {   // sedán blanco con cajuela y techo azul marino (Policía Vial)
    ext(_recorta(P.cuerpo, P.xD + .15, false), AZ);
    g.agregaGeom(new THREE.BoxGeometry(P.xB - P.xC - .15, .04, W - .2), mat4((P.xB + P.xC) / 2, o.H + .015, 0), AZ);
  } else {                      // pickup blanca con frente y caja azul marino, jaula negra
    ext(_recorta(P.cuerpo, P.xA - .2, true), AZ);
    ext(_recorta(P.cuerpo, P.xC - .25, false), AZ);
    const xs = [P.xC - .25, (P.xC + P.r) / 2, P.r + .15];
    for (const x of xs) for (const s of [-1, 1]) g.agregaGeom(new THREE.BoxGeometry(.06, o.H + .35 - P.Hb, .06), mat4(x, (o.H + .35 + P.Hb) / 2, s * (W / 2 - .08)), NEG);
    for (const s of [-1, 1]) g.agregaGeom(new THREE.BoxGeometry(P.xC - .25 - P.r - .15, .06, .06), mat4((P.xC - .25 + P.r + .15) / 2, o.H + .35, s * (W / 2 - .08)), NEG);
    for (const x of xs) g.agregaGeom(new THREE.BoxGeometry(.06, .06, W - .16), mat4(x, o.H + .35, 0), NEG);
    g.agregaGeom(new THREE.BoxGeometry(.18, .5, W * .7), mat4(P.f + .12, P.Hb - .35, 0), NEG);   // defensa tumbaburros
  }
  const grp = new THREE.Group(); grp.add(g.malla(MAT_AUTO));
  // letreros en las puertas
  const k = tipo + '-txt';
  if (!POLI.geo[k]) POLI.geo[k] = new THREE.MeshLambertMaterial({ map: tipo === 'patrulla' ? _texPoli(['POLICÍA', 'VIAL'], 512, 128) : _texPoli(['POLICÍA', 'DE LEÓN'], 512, 160, { franja: true }), transparent: true, alphaTest: .1 });
  const wT = tipo === 'patrulla' ? 2.0 : 2.4, hT = tipo === 'patrulla' ? .5 : .75, xT = tipo === 'patrulla' ? (P.xB + P.xD) / 2 - .1 : (P.xA + P.xC) / 2 - .1, yT = P.Hb - (tipo === 'patrulla' ? .3 : .35);
  for (const s of [-1, 1]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(wT, hT), POLI.geo[k]); m.position.set(xT, yT, s * (W / 2 + .02)); if (s < 0) m.rotation.y = Math.PI; grp.add(m); }
  // número de unidad en la cajuela / caja
  const num = new THREE.Mesh(new THREE.PlaneGeometry(.5, .22), new THREE.MeshBasicMaterial({ map: texLetrero(String(unidad), { fondo: '#ffffff', color: AZUL_POLI, borde: false, w: 128, h: 56 }) }));
  num.position.set(P.r - .02, P.Hb - .05, 0); num.rotation.y = -Math.PI / 2; grp.add(num);
  // torreta: mitad roja y mitad azul (parpadean en persecución)
  const xT2 = tipo === 'patrulla' ? (P.xB + P.xC) / 2 : (P.xB + P.xC) / 2 + .05, yT2 = o.H + .04;
  const base = new THREE.Mesh(new THREE.BoxGeometry(.32, .07, W * .85), new THREE.MeshLambertMaterial({ color: 0x1a1a1a })); base.position.set(xT2, yT2, 0); grp.add(base);
  const rojo = new THREE.MeshBasicMaterial({ color: 0x5a1010 }), azul = new THREE.MeshBasicMaterial({ color: 0x10205a });
  const lr = new THREE.Mesh(new THREE.BoxGeometry(.26, .12, W * .4), rojo); lr.position.set(xT2, yT2 + .09, W * .21); grp.add(lr);
  const la = new THREE.Mesh(new THREE.BoxGeometry(.26, .12, W * .4), azul); la.position.set(xT2, yT2 + .09, -W * .21); grp.add(la);
  // destellos (planos que siempre miran a la cámara) para la noche y la persecución
  const halo = c => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: texHalo(...c), color: 0xffffff, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0 })); s.scale.set(3.2, 3.2, 1); return s; };
  const hr = halo([255, 40, 40]); hr.position.copy(lr.position); hr.position.y += .1; grp.add(hr);
  const ha = halo([40, 90, 255]); ha.position.copy(la.position); ha.position.y += .1; grp.add(ha);
  grp.userData.torreta = { rojo, azul, hr, ha };
  return grp;
}
// ---------- dónde ronda cada patrulla ----------
function _carrilRonda(v) {
  const ok = l => !l.bus && !l.c.cerrado && l.c.tipo !== 'rampa' && l.c.L > 80;
  for (let k = 0; k < 40; k++) {
    const l = elige(CARRILES), s = l.dir > 0 ? 5 : l.c.L - 5; if (!ok(l)) continue;
    const p = l.c.en(l.c.L / 2, l.off, {});
    if (v.poli.centro && Math.hypot(p.x - POLI.centro[0], p.z - POLI.centro[1]) > 650) continue;            // la del Centro no sale del Centro
    if (!v.poli.centro && Math.hypot(p.x - GLO.x, p.z - GLO.z) < 1300 && Math.random() < .93) continue;   // en Héroes de León casi nunca
    const q = l.c.en(s, l.off, {}); if (Math.hypot(q.x - camera.position.x, q.z - camera.position.z) < 160 && k < 30) continue;
    if (l.coches.some(c => Math.abs(c.s - s) < 14)) continue;
    return [l, s];
  }
  const l = CARRILES.find(ok); return [l, 5];
}
function _aCarril(v, l, s) { v.carril = l; v.s = s; v.v = l.c.vmax * .4; l.coches.push(v); v.vmax = l.c.vmax * .9; }
function _aCarrilCercano(v) {   // termina la persecución: vuelve a rondar desde el carril más cercano
  const cc = caminosCerca(v.x, v.z).filter(r => r.c.tipo !== 'rampa' && r.d < r.c.medioTot + 25).sort((a, b) => a.d - b.d)[0];
  if (cc) { const ls = CARRILES.filter(l => l.c === cc.c && !l.bus); if (ls.length) { const l = ls.reduce((a, b) => Math.abs(b.off - cc.lat) < Math.abs(a.off - cc.lat) ? b : a); _aCarril(v, l, clamp(cc.s, 3, cc.c.L - 3)); return; } }
  const [l, s] = _carrilRonda(v); _aCarril(v, l, s);
}
function poliRespawn(v) {
  const i = v.carril && v.carril.coches ? v.carril.coches.indexOf(v) : -1; if (i >= 0) v.carril.coches.splice(i, 1);
  v.poli.estado = v.poli.reserva ? 'inactiva' : 'ronda';
  if (v.poli.reserva) { v.activo = false; v.g.visible = false; v.x = v.z = 1e7; v.y = -100; v.carril = LOTE_STUB; return; }
  const [l, s] = _carrilRonda(v); _aCarril(v, l, s);
}
// ---------- se crean junto con el tráfico ----------
function creaPolicia() {
  const lc = LUGARES.centro; { const p = lc.c.en(lc.s, 0, {}); POLI.centro = [p.x, p.z]; }
  const unidades = [130, 133, 141, 354, 362, 377, 118, 125, 389, 395];
  for (let k = 0; k < 10; k++) {
    const tipo = k % 2 ? 'patrullaPick' : 'patrulla', o = TIPOS[tipo], g = mallaPatrulla(tipo, unidades[k]); scene.add(g);
    const v = { tipo, g, col: '#f4f4f2', carril: LOTE_STUB, s: 0, v: 0, vmax: 12, largo: o.L, ancho: o.W, espera: 0, golpe: 0, x: 1e7, z: 1e7, y: -100, hx: 1, hz: 0,
      poli: { unidad: unidades[k], estado: 'ronda', centro: k === 0, reserva: k >= 6, rev: 0, atorado: 0, ve: false, bloqueo: null } };
    TRAF.push(v); POLI.patrullas.push(v); poliRespawn(v);
  }
  ANIMA.push(actualizaPolicia);
}
// ---------- ilícitos ----------
function _testigo(x, z, r = 95) {
  let m = null, md = r;
  for (const v of POLI.patrullas) { if (v.poli.estado === 'inactiva' || v.volc) continue; const d = Math.hypot(v.x - x, v.z - z); if (d < md && Math.abs(v.y - JUG.y) < 5) { md = d; m = v; } }
  return m;
}
function ilicito(que) {
  const t = _testigo(JUG.x, JUG.z); if (!t && POLI.nivel === 0) return;
  if (POLI.nivel === 0) { POLI.nivel = 1; POLI.testigo = t; POLI.tPersec = 0; POLI.tSinVer = 0; POLI.tVisto = 0; persigue(t); aviso('🚨 ¡La patrulla ' + t.poli.unidad + ' te vio ' + que + '! Oríllate y detente para la infracción'); }
}
function poliChoque(v, f) {   // lo llama juego.js cuando chocas un auto
  if (f < 3.5) return; const ahora = performance.now(); if (ahora - (POLI.tChoque || 0) < 1500) return; POLI.tChoque = ahora;
  if (v.poli) { if (POLI.nivel >= 2) subeNivel(3, 'chocaste una patrulla'); else if (POLI.nivel === 1) subeNivel(2, 'chocaste una patrulla'); else { POLI.nivel = 1; POLI.testigo = v; POLI.tPersec = 0; POLI.tSinVer = 0; persigue(v); aviso('🚨 ¡Chocaste la patrulla ' + v.poli.unidad + '! Detente'); } return; }
  if (POLI.nivel >= 2) { subeNivel(3, 'chocaste otro auto en la persecución'); return; }
  if (!POLI.choque) POLI.choque = { t: 0, x: JUG.x, z: JUG.z, testigo: _testigo(JUG.x, JUG.z, 120) };
}
function subeNivel(n, porque) {
  if (n <= POLI.nivel) return; POLI.nivel = n;
  if (n === 2) { aviso('🚨 DELITO: ' + porque + '. Se suman las patrullas cercanas'); for (const v of POLI.patrullas) if (v.poli.estado === 'ronda' && Math.hypot(v.x - JUG.x, v.z - JUG.z) < 550) persigue(v); }
  if (n === 3) { aviso('🚨 DELITO GRAVE: ' + porque + '. ¡Te buscan por radio!'); POLI.tRadio = 4; POLI.tRefuerzo = 0; for (const v of POLI.patrullas) if (v.poli.estado === 'ronda' && Math.hypot(v.x - JUG.x, v.z - JUG.z) < 1000) persigue(v); }
}
function persigue(v) {
  if (v.poli.estado === 'persigue') return;
  if (v.carril && v.carril.coches) { const i = v.carril.coches.indexOf(v); if (i >= 0) v.carril.coches.splice(i, 1); }
  v.carril = LOTE_STUB; v.poli.estado = 'persigue'; v.poli.atorado = 0; v.poli.rev = 0; v.activo = true;
}
function terminaPersecucion(msg) {
  POLI.nivel = 0; POLI.testigo = null; POLI.choque = null; if (msg) aviso(msg);
  for (const v of POLI.patrullas) { if (v.poli.estado === 'persigue' || v.poli.estado === 'bloqueo') { v.poli.bloqueo = null; if (v.poli.reserva) poliRespawn(v); else { v.poli.estado = 'ronda'; _aCarrilCercano(v); } } }
}
function _tira(c, lat) { for (const t of c.pf.tiras) if (lat >= t[1] && lat <= t[2]) return t[0]; return null; }
function vigilaIlicitos(dt) {
  const sup = JUG.sup, kmh = JUG.kmh, t = tJuego;
  // pasarte un alto (semáforo en rojo al entrar al cruce)
  for (const cr of CRUCES) {
    if (!cr.semaforo || Math.abs(cr.x - JUG.x) > 60 || Math.abs(cr.z - JUG.z) > 60) { POLI.cruces.delete(cr); continue; }
    const dentro = Math.hypot(cr.x - JUG.x, cr.z - JUG.z) < cr.radio;
    if (dentro && !POLI.cruces.has(cr)) { POLI.cruces.add(cr);
      const k = sup ? cr.cam.findIndex(e => e.c === sup.c) : -1;
      if (k >= 0 && kmh > 8 && luz(cr, Math.min(k, 1), t) === 'r') ilicito('pasarte un alto');
    } else if (!dentro) POLI.cruces.delete(cr);
  }
  if (sup && Math.abs(JUG.y - sup.y) < 1) {
    const c = sup.c, tira = _tira(c, sup.lat);
    // banqueta o camellón
    if ((tira === 'banq' || tira === 'camellon') && kmh > 8) { if ((POLI.tBanq += dt) > .6) { POLI.tBanq = -4; ilicito('subirte a la banqueta'); } } else if (POLI.tBanq > 0) POLI.tBanq = 0; else POLI.tBanq = Math.min(0, POLI.tBanq + dt);
    // carril confinado del Optibús (la oruga)
    if (tira === 'bus' && kmh > 8) { if ((POLI.tOruga += dt) > 1) { POLI.tOruga = -6; ilicito('manejar en el carril de la oruga'); } } else if (POLI.tOruga > 0) POLI.tOruga = 0; else POLI.tOruga = Math.min(0, POLI.tOruga + dt);
    // sentido contrario
    const ls = c.pf.carriles.filter(q => !q[2] && Math.sign(q[0]) === Math.sign(sup.lat));
    if (ls.length && (tira === 'asf' || tira === 'conc' || tira === 'tierra')) {
      const q = ls.reduce((a, b) => Math.abs(b[0] - sup.lat) < Math.abs(a[0] - sup.lat) ? b : a), p = c.en(sup.s, 0, {});
      const va = (JUG.vx * p.tx + JUG.vz * p.tz) * q[1];
      if (va < -4) { if ((POLI.tContra += dt) > 1.5) { POLI.tContra = -8; ilicito('en sentido contrario'); } } else if (POLI.tContra > 0) POLI.tContra = 0; else POLI.tContra = Math.min(0, POLI.tContra + dt);
    }
  }
  // chocar y huir
  if (POLI.choque) { const ch = POLI.choque; ch.t += dt;
    if (kmh < 3) { if ((ch.alto = (ch.alto || 0) + dt) > 1.5) POLI.choque = null; }
    else if (ch.t > 6 && Math.hypot(JUG.x - ch.x, JUG.z - ch.z) > 30) { POLI.choque = null; if (ch.testigo || _testigo(JUG.x, JUG.z)) ilicito('chocar un auto y huir'); }
  }
}
// ---------- manejo de las patrullas en persecución (libres, no siguen carriles) ----------
function _conduce(v, tx, tz, vObj, dt) {
  const P = v.poli; let psi = Math.atan2(v.hz, v.hx);
  if (P.rev > 0) {   // atorada: se echa para atrás girando
    P.rev -= dt; psi += 1.4 * dt * (P.revLado || 1); v.v = -4;
  } else {
    const d = Math.atan2(tz - v.z, tx - v.x); let df = d - psi; while (df > Math.PI) df -= 2 * Math.PI; while (df < -Math.PI) df += 2 * Math.PI;
    const giro = 2.4 * Math.min(1, .25 + Math.abs(v.v) / 9); psi += clamp(df, -giro * dt, giro * dt);
    if (Math.abs(df) > 1) vObj = Math.min(vObj, 9);
    if (v.golpe > 0) { v.golpe -= dt; vObj = Math.min(vObj, 2); }
    v.v += clamp(vObj - v.v, -16 * dt, 7 * dt);
  }
  v.hx = Math.cos(psi); v.hz = Math.sin(psi);
  v.x += v.hx * v.v * dt; v.z += v.hz * v.v * dt;
  // paredes, postes, edificios: se resbala
  let pega = false;
  for (const o of [1.7, -1.7]) { const p = { x: v.x + v.hx * o, z: v.z + v.hz * o }, x0 = p.x, z0 = p.z; const c = colResuelve(p, 1.05, v.y); if (c) { v.x += p.x - x0; v.z += p.z - z0; pega = true; } }
  if (pega) v.v *= Math.pow(.2, dt);
  if (P.rev <= 0 && Math.abs(v.v) < 1.5 && vObj > 4) { if ((P.atorado += dt) > 2.5) { P.atorado = 0; P.rev = 1.3; P.revLado = Math.random() < .5 ? 1 : -1; } } else P.atorado = 0;
  const s = superficie(v.x, v.z, v.y + 1); v.y += ((s ? s.y : 0) - v.y) * Math.min(1, dt * 10);
  v.g.position.set(v.x, v.y, v.z); v.g.rotation.y = Math.atan2(-v.hz, v.hx); v.g.visible = traficoOn;
}
function _lejosDeLaVista(x, z) { return Math.hypot(x - camera.position.x, z - camera.position.z) > 230; }
function _apareceCerca(v, dmin, dmax, delante) {   // pone una patrulla en un carril a cierta distancia del jugador, donde no se vea
  const fx = Math.sin(JUG.h), fz = -Math.cos(JUG.h);
  for (let k = 0; k < 60; k++) {
    const l = elige(CARRILES); if (l.bus || l.c.cerrado || l.c.tipo === 'rampa') continue;
    const s = entre(5, l.c.L - 5), p = l.c.en(s, l.off, {}), dx = p.x - JUG.x, dz = p.z - JUG.z, d = Math.hypot(dx, dz);
    if (d < dmin || d > dmax || !_lejosDeLaVista(p.x, p.z)) continue;
    if (delante !== undefined && ((dx * fx + dz * fz) > 0) !== delante) continue;
    v.x = p.x; v.z = p.z; v.y = p.y; v.hx = p.tx * l.dir; v.hz = p.tz * l.dir; v.v = 10; v.activo = true; v.g.visible = traficoOn; return true;
  }
  return false;
}
// cierre: dos patrullas atravesadas en el camino, adelante de ti
function _ponBloqueo() {
  const sup = JUG.sup; if (!sup || sup.c.cerrado || sup.c.tipo === 'rampa') return false;
  const c = sup.c, p0 = c.en(sup.s, 0, {}), dir = (JUG.vx * p0.tx + JUG.vz * p0.tz) >= 0 ? 1 : -1, s = sup.s + dir * 230;
  if (s < 10 || s > c.L - 10) return false;
  const cand = POLI.patrullas.filter(v => !v.volc && v.poli.estado !== 'bloqueo' && (v.poli.estado === 'inactiva' || _lejosDeLaVista(v.x, v.z)) && Math.hypot(v.x - JUG.x, v.z - JUG.z) > 120).slice(0, 2);
  if (cand.length < 2) return false;
  const p = c.en(s, 0, {}); if (!_lejosDeLaVista(p.x, p.z) && Math.hypot(p.x - camera.position.x, p.z - camera.position.z) < 150) return false;
  cand.forEach((v, i) => { const lat = (i ? 1 : -1) * c.medioAsf * .45, q = c.en(s, lat, {});
    if (v.carril && v.carril.coches) { const j = v.carril.coches.indexOf(v); if (j >= 0) v.carril.coches.splice(j, 1); }
    v.carril = LOTE_STUB; v.x = q.x; v.z = q.z; v.y = q.y; v.hx = -q.tz * (i ? 1 : -1); v.hz = q.tx * (i ? 1 : -1); v.v = 0; v.activo = true;
    v.poli.estado = 'bloqueo'; v.poli.bloqueo = { c, s, dir, t: 0 }; v.g.visible = traficoOn; v.g.position.set(v.x, v.y, v.z); v.g.rotation.y = Math.atan2(-v.hz, v.hx); });
  aviso('📻 Radio: "Cerramos el paso más adelante sobre ' + c.nombre + '"');
  return true;
}
// ---------- cada cuadro ----------
function actualizaPolicia(dt) {
  if (!enJuego || !traficoOn) { _sirena(0); return; }
  vigilaIlicitos(dt);
  talleres(dt);
  const N = POLI.nivel, flash = (performance.now() / 125 | 0) % 2;
  let nVen = 0, dMin = 1e9;
  for (const v of POLI.patrullas) {
    const P = v.poli; if (P.estado === 'inactiva') continue;
    const d = Math.hypot(v.x - JUG.x, v.z - JUG.z);
    if (P.estado === 'persigue' && !v.volc) {
      const lead = Math.min(1.2, d / 30), tx = JUG.x + JUG.vx * lead, tz = JUG.z + JUG.vz * lead;
      const vmax = v.tipo === 'patrulla' ? 47 : 40;
      let vObj = d > 30 ? vmax : d > 12 ? Math.max(JUG.kmh / 3.6 + 4, 8) : Math.max(0, JUG.kmh / 3.6 - 1);
      _conduce(v, tx, tz, vObj, dt);
      // muy lejos y donde no se ve: la central manda otra unidad más cerca (para que la persecución siga)
      if (N >= 2 && d > 420 && _lejosDeLaVista(v.x, v.z)) _apareceCerca(v, 200, 320, false);
    } else if (P.estado === 'bloqueo' && !v.volc) {
      const b = P.bloqueo; b.t += dt; v.v = 0; v.g.visible = traficoOn; v.g.position.set(v.x, v.y, v.z); v.g.rotation.y = Math.atan2(-v.hz, v.hx);
      const p = b.c.en(b.s, 0, {}), pasado = ((JUG.x - p.x) * p.tx + (JUG.z - p.z) * p.tz) * b.dir;
      if (pasado > 25 || b.t > 50) { P.bloqueo = null; P.estado = 'ronda'; persigue(v); }
    }
    if (P.estado === 'persigue' || P.estado === 'bloqueo') { if (d < 170 && Math.abs(v.y - JUG.y) < 8) nVen++; dMin = Math.min(dMin, d); }
    // las que rondan y te ven mientras te buscan, se suman (delito y grave)
    if (P.estado === 'ronda' && N >= 2 && d < 95) persigue(v);
    // torreta
    const tor = v.g.userData.torreta, on = P.estado === 'persigue' || P.estado === 'bloqueo';
    if (tor) { const a = on && flash, b2 = on && !flash; tor.rojo.color.setHex(a ? 0xff2020 : 0x5a1010); tor.azul.color.setHex(b2 ? 0x2a5cff : 0x10205a);
      const noche = 1 - CICLO.dia * .7; tor.hr.material.opacity = a ? .9 * noche : 0; tor.ha.material.opacity = b2 ? .9 * noche : 0; }
  }
  // ---- niveles ----
  if (N > 0) {
    const visto = nVen > 0;
    if (visto) { POLI.tSinVer = 0; POLI.tVisto += dt; } else { POLI.tSinVer += dt; POLI.tVisto = 0; }
    POLI.tPersec += dt;
    if (N === 1) {
      const t = POLI.testigo;
      if (t && JUG.kmh < 3 && Math.hypot(t.x - JUG.x, t.z - JUG.z) < 16) { if ((POLI.tParado += dt) > 3) { POLI.multas++; terminaPersecucion(cobraMulta()); POLI.tParado = 0; } }
      else POLI.tParado = 0;
      if (POLI.nivel === 1 && POLI.tSinVer > 120) terminaPersecucion('La patrulla te perdió de vista: se acabó la infracción');
      if (POLI.nivel === 1 && POLI.tPersec > 120) subeNivel(2, 'no te detuviste en 2 minutos');
    } else {
      const cerca = POLI.patrullas.some(v => (v.poli.estado === 'persigue' || v.poli.estado === 'bloqueo') && Math.hypot(v.x - JUG.x, v.z - JUG.z) < 9);
      if (cerca && JUG.kmh < 3) { if ((POLI.tParado += dt) > 3) { POLI.tParado = 0; POLI.multas++; if (N === 3) { terminaPersecucion(); finPorDisparos(); } else { terminaPersecucion(); arresto(); } } }
      else POLI.tParado = 0;
      if (POLI.nivel === 2 && POLI.tVisto > 360) subeNivel(3, '6 minutos de persecución sin perderte de vista');
      if (POLI.nivel === 2 && POLI.tSinVer > 180) terminaPersecucion('Te perdieron: ya no te buscan');
      if (POLI.nivel === 3 && POLI.tSinVer > 300) terminaPersecucion('Te perdieron: ya no te buscan (por ahora)');
      if (POLI.nivel === 3) {
        // refuerzos hasta 10 patrullas y cierres de camino
        if ((POLI.tRefuerzo -= dt) <= 0) { POLI.tRefuerzo = 18;
          const r = POLI.patrullas.find(v => v.poli.estado === 'inactiva') || POLI.patrullas.find(v => v.poli.estado === 'ronda');
          if (r && _apareceCerca(r, 220, 360, false)) { if (r.carril && r.carril.coches) { const i = r.carril.coches.indexOf(r); if (i >= 0) r.carril.coches.splice(i, 1); } r.poli.estado = 'ronda'; persigue(r); aviso('📻 Radio: "Unidad ' + r.poli.unidad + ' se suma a la persecución"'); }
        }
        if ((POLI.tBloqueo -= dt) <= 0) POLI.tBloqueo = _ponBloqueo() ? 45 : 6;
        if ((POLI.tRadio -= dt) <= 0) { POLI.tRadio = 30; const calle = JUG.sup ? JUG.sup.c.nombre : JUG.banqueta || 'fuera del camino'; aviso('📻 Radio: "Central a unidades: sujeto en ' + AUTO.nombre + ' sobre ' + calle + '. ¡Apoyen!"'); }
      }
    }
  }
  _sirena(POLI.nivel > 0 ? Math.max(0, 1 - dMin / 260) : 0);
  _hudPoli();
}
// ---------- sirena ----------
function _sirena(vol) {
  if (!AC || !sonidoOn || pausa) vol = 0;
  if (!POLI.sirena) { if (!AC || vol <= 0) return;
    const o = AC.createOscillator(); o.type = 'square'; const lfo = AC.createOscillator(); lfo.frequency.value = .28; const lg = AC.createGain(); lg.gain.value = 380; lfo.connect(lg); lg.connect(o.frequency); o.frequency.value = 950;
    const f = AC.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 2200; const g = AC.createGain(); g.gain.value = 0; o.connect(f); f.connect(g); g.connect(AC.destination); o.start(); lfo.start(); POLI.sirena = g; }
  POLI.sirena.gain.setTargetAtTime(vol * .05, AC.currentTime, .15);
}
// ---------- letrero de nivel ----------
function _hudPoli() {
  let e = document.getElementById('buscado');
  if (!e) { e = document.createElement('div'); e.id = 'buscado'; e.style.cssText = 'position:absolute;left:50%;top:64px;transform:translateX(-50%);padding:4px 14px;border-radius:6px;font-weight:bold;font-size:16px;letter-spacing:1px;color:#fff;display:none;text-align:center'; $('#hud').appendChild(e); }
  const N = POLI.nivel; if (!N) { e.style.display = 'none'; return; }
  e.style.display = 'block'; e.style.background = ['', '#b88a00', '#c45a00', '#b00020'][N];
  const mm = s => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');
  const sub = POLI.tSinVer > 1 ? 'te perdieron de vista ' + mm(POLI.tSinVer) : N === 1 ? 'detente · ' + mm(POLI.tPersec) + ' de 2:00' : N === 2 ? 'persecución ' + mm(POLI.tVisto) + ' de 6:00' : 'patrullas: ' + POLI.patrullas.filter(v => v.poli.estado === 'persigue' || v.poli.estado === 'bloqueo').length;
  const txt = '🚨 ' + NIVELES[N] + ' <small style="font-weight:normal;font-size:12px">' + sub + '</small>'; if (e.innerHTML !== txt) e.innerHTML = txt;
}
// ---------- talleres: ovni (carrocería), Explora (transmisión), Feria (pintura) ----------
const PINTURAS = [['Rojo', '#c8102e', 'B', '1'], ['Azul', '#1f4fd1', 'X', '2'], ['Amarillo', '#f2c200', 'Y', '3'], ['Verde', '#138a3e', 'A', '4']];
function pintaAuto(hex) {
  JUG.pintura = hex; const nuevo = col3(hex), base = AUTO_ID === 'attitude' ? col3('#5c1022') : col3('#0f8a43');
  JUG.g.traverse(o => {
    if (!o.isMesh) return;
    const ca = o.geometry.attributes.color;
    if (ca && o.material === JUG.matCuerpo) {
      if (!o.userData.col0) o.userData.col0 = ca.array.slice();
      const a = o.userData.col0;
      for (let i = 0; i < a.length; i += 3) { const es = Math.abs(a[i] - base[0]) + Math.abs(a[i + 1] - base[1]) + Math.abs(a[i + 2] - base[2]) < .05; ca.array[i] = es ? nuevo[0] : a[i]; ca.array[i + 1] = es ? nuevo[1] : a[i + 1]; ca.array[i + 2] = es ? nuevo[2] : a[i + 2]; }
      ca.needsUpdate = true;
    } else if (o.material && o.material.isMeshLambertMaterial && o.material.map && o.material.alphaTest === .45) o.material.color.set(hex);   // auto con fotos (cajaArte): se tiñe
  });
  POLI.gPint = JUG.g;
}
function _menuPintura(abrir) {
  let e = document.getElementById('pintura');
  if (!e) { e = document.createElement('div'); e.id = 'pintura'; e.style.cssText = 'position:absolute;left:50%;top:38%;transform:translate(-50%,-50%);background:rgba(0,0,0,.78);padding:14px 20px;border-radius:10px;color:#fff;text-align:center;font-size:17px;display:none';
    e.innerHTML = '<b>🎨 Taller de pintura de la Feria</b><br><small>Elige un color (te quedan <span id="pintQ"></span>)</small><div style="display:flex;gap:10px;margin-top:10px">' + PINTURAS.map(([n, h, b, k]) => `<div style="background:${h};padding:8px 12px;border-radius:6px;min-width:70px;color:${n === 'Amarillo' ? '#222' : '#fff'}"><b>${n}</b><br><small>${b} o ${k}</small></div>`).join('') + '</div>';
    $('#hud').appendChild(e); }
  POLI.menuPint = abrir; e.style.display = abrir ? 'block' : 'none'; if (abrir) $('#pintQ').textContent = (4 - POLI.pinturas) + (4 - POLI.pinturas === 1 ? ' vez' : ' veces') + ' · cuesta ' + txtDinero(precio(PRECIO.pintura)) + ' · traes ' + txtDinero(saldo());
}
function talleres(dt) {
  if (POLI.gPint !== JUG.g && JUG.pintura) pintaAuto(JUG.pintura);   // cambiaste de auto: conserva el color
  // ovni: con subirte a la isla se arregla la carrocería
  // (Jorge 10-dic) los arreglos se pagan con guacamayas/cebadinas: carrocería 1, transmisión 2, pintura 1 (×2 de noche, ×3 si te buscan)
  // también estacionándote en la Media Luna Roja de cada lado del Puente del Amor (Jorge 10-dic)
  const enAmor = JUG.kmh < 3 && enMediaLuna();   // círculo de la Media Luna Roja al pie de cada rampa (Jorge 10-dic)
  const enOvni = Math.hypot(JUG.x - GLO.x, JUG.z - GLO.z) < GLO.r - 6, quien = enOvni ? '🛸 El ovni' : '☪ En la Media Luna Roja del Puente del Amor te';
  if (!enOvni && !enAmor && JUG.kmh > 8) DIN.avisoOvni = false;   // al irte (o moverte) se puede volver a intentar
  if ((enOvni || enAmor) && JUG.salud < 100 && !DIN.avisoOvni) { DIN.avisoOvni = true; const c = precio(PRECIO.carroceria);
    if (paga(c)) { JUG.salud = 100; JUG.choques = 0; aviso(quien + (enOvni ? ' arregló' : ' arreglaron') + ' tu carrocería por ' + DIN.ultimoPago + ': como nueva'); }
    else aviso('Arreglar la carrocería cuesta ' + txtDinero(c) + ' y no te alcanza'); }
  // Explora: la transmisión
  const ex = HITOS.find(h => h.n === 'Parque Explora'), enEx = ex && Math.hypot(JUG.x - ex.x, JUG.z - ex.z) < 75;
  if (!enEx) DIN.avisoExp = false;
  else if (TRANS.danios > 0 && JUG.kmh < 30 && !DIN.avisoExp) { DIN.avisoExp = true; const c = precio(PRECIO.transmision);
    if (paga(c)) { TRANS.danios = 0; aviso('🔧 En el Parque Explora te arreglaron la transmisión por ' + DIN.ultimoPago); }
    else aviso('🔧 Arreglar la transmisión cuesta ' + txtDinero(c) + ' y no te alcanza'); }
  // Feria: pintura (4 veces por juego)
  const fe = HITOS.find(h => h.n === 'Feria de León'), dentro = fe && Math.hypot(JUG.x - fe.x, JUG.z - fe.z) < 150;
  if (!dentro) { if (POLI.menuPint) _menuPintura(false); POLI.enFeria = false; return; }
  if (POLI.enFeria && !POLI.menuPint && POLI.pintPos && Math.hypot(JUG.x - POLI.pintPos[0], JUG.z - POLI.pintPos[1]) > 60) POLI.enFeria = false;   // alejarte 60 m y volver: sale otra vez el menú (Jorge 10-dic)
  if (!POLI.enFeria && JUG.kmh < 20) { POLI.enFeria = true; POLI.pintPos = [JUG.x, JUG.z]; if (POLI.pinturas < 4) _menuPintura(true); else aviso('🎨 Ya pintaste tu auto 4 veces en este juego'); }
  if (!POLI.menuPint) return;
  const p = leePad(), b = i => !!(p && p.buttons[i] && p.buttons[i].pressed);
  const tec = k => TECLAS.has(k);
  const elegido = b(1) || tec('Digit1') ? 0 : b(2) || tec('Digit2') ? 1 : b(3) || tec('Digit3') ? 2 : b(0) || tec('Digit4') ? 3 : -1;
  if (elegido < 0) return;
  const cP = precio(PRECIO.pintura);
  if (!paga(cP)) { _menuPintura(false); aviso('🎨 La pintura cuesta ' + txtDinero(cP) + ' y no te alcanza'); return; }
  const [n, hex] = PINTURAS[elegido]; pintaAuto(hex); POLI.pinturas++; _menuPintura(false);
  if (POLI.nivel === 3) { POLI.nivel = 1; for (const v of POLI.patrullas) if ((v.poli.estado === 'persigue' || v.poli.estado === 'bloqueo') && v !== POLI.testigo) { v.poli.bloqueo = null; if (v.poli.reserva) poliRespawn(v); else { v.poli.estado = 'ronda'; _aCarrilCercano(v); } } POLI.tPersec = 0; POLI.tSinVer = 0; aviso('🎨 Auto pintado de ' + n.toLowerCase() + ' por ' + DIN.ultimoPago + ': ya no te buscan por delito grave, solo por infracción'); }
  else if (POLI.nivel === 2) { aviso('🎨 Auto pintado de ' + n.toLowerCase() + ' por ' + DIN.ultimoPago); }
  else aviso('🎨 Auto pintado de ' + n.toLowerCase() + ' por ' + DIN.ultimoPago);
}
