'use strict';
// ============================================================
//  MANIFESTACIÓN POR PALESTINA (Jorge 10-dic): una vez cada 10 juegos, cerca del Centro.
//  ~200 personas con banderas palestinas y pancartas tapan dos calles; la policía cierra el paso con vallas
//  y patrullas. Solo se pasa a la fuerza (tumbar las vallas o meterte entre la gente): eso es DELITO GRAVE.
//  La gente se hace a un lado (nadie sale lastimado) y te frena.
//  Para probarla siempre: index.html?manifestacion=1
// ============================================================
const MANIF = { activa: false, tramos: [], gente: [], ropa: null, cabeza: null, banderas: null, bandBase: null, avisado: false, grave: false, t: 0 };
function _texBanderaPalestina() {
  return new THREE.CanvasTexture(lienzo(192, 96, (c, w, h) => {
    c.fillStyle = '#111'; c.fillRect(0, 0, w, h / 3); c.fillStyle = '#fff'; c.fillRect(0, h / 3, w, h / 3); c.fillStyle = '#149954'; c.fillRect(0, 2 * h / 3, w, h / 3);
    c.fillStyle = '#e4312b'; c.beginPath(); c.moveTo(0, 0); c.lineTo(w * .36, h / 2); c.lineTo(0, h); c.fill();
  }));
}
function _texPancarta(txt, fondo = '#ffffff', color = '#111', W = 256, H = 160) {
  return new THREE.CanvasTexture(lienzo(W, H, (c, w, h) => {
    c.fillStyle = fondo; c.fillRect(0, 0, w, h); c.strokeStyle = '#333'; c.lineWidth = 4; c.strokeRect(2, 2, w - 4, h - 4);
    c.fillStyle = color; c.textAlign = 'center'; c.textBaseline = 'middle'; const ls = txt.split('\n');
    const fs = Math.min(ls.length > 1 ? h * .28 : h * .52, w / Math.max(...ls.map(l => l.length)) * 1.6); ls.forEach((l, i) => { c.font = `bold ${fs}px Arial, sans-serif`; c.fillText(l, w / 2, h / 2 + (i - (ls.length - 1) / 2) * fs * 1.1); });
  }));
}
// figura de persona (mira hacia +x como los autos): ropa (se tiñe) y cabeza/manos (tono de piel)
function _geoPersona() {
  const r = new Geo(), k = new Geo(), PANT = col3('#3a3f4a'), ROPA = [1, 1, 1];
  for (const z of [-.11, .11]) r.agregaGeom(new THREE.BoxGeometry(.16, .82, .15), mat4(0, .41, z), PANT);
  r.agregaGeom(new THREE.BoxGeometry(.24, .62, .44), mat4(0, 1.13, 0), ROPA);
  for (const z of [-.28, .28]) r.agregaGeom(new THREE.BoxGeometry(.13, .58, .12), mat4(0, 1.12, z), ROPA);
  k.agregaGeom(new THREE.BoxGeometry(.22, .25, .2), mat4(0, 1.58, 0), [1, 1, 1]);
  for (const z of [-.28, .28]) k.agregaGeom(new THREE.BoxGeometry(.1, .1, .1), mat4(0, .8, z), [1, 1, 1]);
  return [r.malla(MAT_AUTO).geometry, k.malla(MAT_AUTO).geometry];
}
function creaManifestacion() {
  const forzada = /manifestacion=1/.test(location.search) || localStorage.getItem('leon-manif') === '1';
  if (!forzada && Math.random() >= .1) return;   // 1 de cada 10 juegos
  const centro = POLI.centro, inicio = LUGARES.centro.c;
  // tramos de calle entre dos cruces, cerca del Centro (sin tocar la calle donde empiezas)
  const sPorCamino = new Map(); for (const cr of CRUCES) for (const e of cr.cam) { if (!sPorCamino.has(e.c)) sPorCamino.set(e.c, []); sPorCamino.get(e.c).push(e.s); }
  const cand = [];
  for (const [c, ss] of sPorCamino) {
    if (c === inicio || c.cerrado || ['rampa', 'lm', 'blvd', 'terraceria', 'canaveral', 'canaveralSur'].includes(c.tipo) || c.elevada) continue;
    const s = [...new Set(ss.map(x => Math.round(x)))].sort((a, b) => a - b);
    for (let i = 0; i < s.length - 1; i++) { const a = s[i], b = s[i + 1]; if (b - a < 95) continue;
      const m = (a + b) / 2, p = c.en(m, 0, {}), d = Math.hypot(p.x - centro[0], p.z - centro[1]); if (d < 110 || d > 480) continue;
      cand.push({ c, a, b, m, p, d }); }
  }
  cand.sort((x, y) => x.d - y.d);
  for (const t of cand) { if (MANIF.tramos.length >= 2) break; if (MANIF.tramos.some(o => o.c === t.c || Math.hypot(o.p.x - t.p.x, o.p.z - t.p.z) < 120)) continue; MANIF.tramos.push(t); }
  if (!MANIF.tramos.length) return;
  MANIF.activa = true;
  const [gRopa, gCab] = _geoPersona(), total = 200, porTramo = [140, 60];
  const ROPA = ['#ffffff', '#111111', '#149954', '#e4312b', '#2c3e50', '#7f8c8d', '#f4f4f2', '#1d4e89', '#6b2e1f', '#d9c9a3'], PIEL = ['#c68a5a', '#a86b45', '#8d5a3a', '#e0b08a', '#b98058'];
  const POLIC = [];   // policías (figuras) en las vallas
  const vallas = [], pancartas = { }, palos = [];
  const txtPanc = [['PALESTINA\nLIBRE'], ['¡ALTO AL\nGENOCIDIO!'], ['LEÓN CON\nPALESTINA'], ['FREE\nPALESTINE'], ['GAZA\nRESISTE'], ['¡NI UN\nNIÑO MÁS!', '#111', '#ffffff']];
  MANIF.tramos.forEach((t, it) => {
    const c = t.c, n = porTramo[it] || 40, L = Math.min(80, t.b - t.a - 40), s0 = t.m - L / 2, s1 = t.m + L / 2, W = c.medioTot - .6;
    t.v0 = t.a + 12; t.v1 = t.b - 12; t.s0 = s0; t.s1 = s1;   // vallas y gente
    for (const l of CARRILES) if (l.c === c) l.cierre = { s0: t.v0, s1: t.v1 };
    const dirMarcha = it % 2 ? -1 : 1;
    for (let k = 0; k < n; k++) {
      const s = k < 8 ? s1 - .6 : s0 + Math.random() * (L - 2), lat = k < 8 ? -W * .7 + (k / 7) * W * 1.4 : (Math.random() * 2 - 1) * W;
      const p = c.en(s, lat, {});
      const h = { bx: p.x, bz: p.z, y: p.y, ox: 0, oz: 0, ang: Math.atan2(-p.tz * dirMarcha, p.tx * dirMarcha) + (Math.random() - .5) * .5, fase: Math.random() * 6.3, ropa: elige(ROPA), piel: elige(PIEL), t };
      MANIF.gente.push(h);
      if (k < 8) continue;
      const r = Math.random();
      if (r < .2) palos.push(h);                                        // con bandera
      else if (r < .42) { const q = elige(txtPanc); (pancartas[q[0]] = pancartas[q[0]] || { q, hs: [] }).hs.push(h); }   // con pancarta
    }
    // manta grande al frente
    const pm = c.en(s1 + .3, 0, {}), manta = new THREE.Mesh(new THREE.PlaneGeometry(W * 1.45, 1.1), new THREE.MeshLambertMaterial({ map: _texPancarta('LEÓN CON PALESTINA · ¡ALTO AL GENOCIDIO!', '#ffffff', '#b3121c', 1536, 128), side: THREE.DoubleSide }));
    manta.position.set(pm.x, pm.y + 1.55, pm.z); manta.rotation.y = Math.atan2(pm.tx * dirMarcha, pm.tz * dirMarcha); scene.add(manta);
    // vallas y policías en los dos extremos, con una patrulla
    for (const [sv, lado] of [[t.v0, -1], [t.v1, 1]]) {
      const n2 = Math.ceil((2 * c.medioAsf) / 2.3);
      for (let i = 0; i < n2; i++) { const lat = -c.medioAsf + (i + .5) * (2 * c.medioAsf / n2), p = c.en(sv, lat, {}); vallas.push({ x: p.x, z: p.z, y: p.y, ang: Math.atan2(-p.tz, p.tx), t, lat }); }
      for (let i = 0; i < 4; i++) { const lat = -c.medioAsf * .75 + i * c.medioAsf * .5, p = c.en(sv - lado * 2.2, lat, {});
        const h = { bx: p.x, bz: p.z, y: p.y, ox: 0, oz: 0, ang: Math.atan2(-p.tz * lado, p.tx * lado), fase: Math.random() * 6.3, ropa: '#1b2a52', piel: elige(PIEL), t, poli: true }; MANIF.gente.push(h); }
      const pp = c.en(sv - lado * 7, c.medioAsf * .45, {}), pg = mallaPatrulla(it ? 'patrullaPick' : 'patrulla', 400 + it * 10 + (lado > 0 ? 1 : 0));
      pg.position.set(pp.x, pp.y, pp.z); pg.rotation.y = Math.atan2(-pp.tz, pp.tx) + .6 * lado; scene.add(pg); POLIC.push(pg);
      colAgrega({ x: pp.x, z: pp.z, hx: 2.4, hz: 1, a: pg.rotation.y });
    }
    // los autos que ya estaban dentro del tramo cerrado se van
    for (const l of CARRILES) if (l.c === c) for (const v of [...l.coches]) if (v.s > t.v0 - 3 && v.s < t.v1 + 3) respawn(v);
  });
  MANIF.patrullas = POLIC;
  // gente instanciada
  const N = MANIF.gente.length;
  MANIF.ropa = new THREE.InstancedMesh(gRopa, MAT_AUTO, N); MANIF.cabeza = new THREE.InstancedMesh(gCab, MAT_AUTO, N);
  for (const m of [MANIF.ropa, MANIF.cabeza]) { m.frustumCulled = false; m.name = 'manifestacion'; scene.add(m); }
  MANIF.gente.forEach((h, i) => { MANIF.ropa.setColorAt(i, new THREE.Color(h.ropa)); MANIF.cabeza.setColorAt(i, new THREE.Color(h.piel)); });
  // vallas metálicas (se tumban: umbral bajo)
  { const g = new Geo(), GR = col3('#9aa1a6');
    for (let z = -1; z <= 1.001; z += .2) g.agregaGeom(new THREE.BoxGeometry(.03, 1.0, .03), mat4(0, .6, z), GR); g.agregaGeom(new THREE.BoxGeometry(.08, .08, 2.2), mat4(0, 1.1, 0), GR); g.agregaGeom(new THREE.BoxGeometry(.08, .08, 2.2), mat4(0, .12, 0), GR);
    for (const z of [-1, 1]) g.agregaGeom(new THREE.BoxGeometry(.6, .05, .08), mat4(0, .03, z), GR);
    const vm = new THREE.InstancedMesh(g.malla(MAT_AUTO).geometry, MAT_AUTO, vallas.length), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), U = new THREE.Vector3(0, 1, 0);
    vallas.forEach((o, i) => { M.compose(new THREE.Vector3(o.x, o.y, o.z), Q.setFromAxisAngle(U, o.ang), new THREE.Vector3(1, 1, 1)); vm.setMatrixAt(i, M); vm.setColorAt(i, new THREE.Color(1, 1, 1));   // MAT_AUTO se comparte con mallas que sí traen color por instancia

      colAgrega({ x: o.x, z: o.z, hx: .15, hz: 1.1, a: o.ang, yMax: 3, tumba: { piezas: [[vm, i]], umbral: 4 }, alTumbar: () => entraAFuerza('tumbaste las vallas de la policía') }); });
    vm.name = 'vallas'; scene.add(vm); }
  // banderas en palos (ondean)
  { const C = 6, n = palos.length, pos = new Float32Array(n * (C + 1) * 2 * 3), uv = new Float32Array(n * (C + 1) * 2 * 2), idx = [];
    for (let f = 0; f < n; f++) for (let i = 0; i <= C; i++) { const b = (f * (C + 1) + i) * 2; uv.set([i / C, 1, i / C, 0], b * 2); if (i < C) idx.push(b, b + 2, b + 1, b + 1, b + 2, b + 3); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setIndex(idx); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(pos.length), 3));
    MANIF.banderas = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ map: _texBanderaPalestina(), side: THREE.DoubleSide })); MANIF.banderas.frustumCulled = false; scene.add(MANIF.banderas);
    MANIF.palosH = palos; MANIF.palos = new THREE.InstancedMesh(new THREE.CylinderGeometry(.025, .025, 2.6, 5).translate(0, 1.3, 0), new THREE.MeshLambertMaterial({ color: 0x8a6d4b }), Math.max(1, n)); MANIF.palos.frustumCulled = false; MANIF.palos.count = n; scene.add(MANIF.palos); }
  // pancartas (un grupo por texto)
  MANIF.panc = [];
  for (const k in pancartas) { const { q, hs } = pancartas[k]; const m = new THREE.InstancedMesh(new THREE.PlaneGeometry(.9, .56).translate(0, 2.15, 0), new THREE.MeshLambertMaterial({ map: _texPancarta(q[0], q[1], q[2]), side: THREE.DoubleSide }), hs.length); m.frustumCulled = false; scene.add(m); MANIF.panc.push({ m, hs }); }
  ANIMA.push(actualizaManifestacion);
}
function entraAFuerza(porque) {
  if (MANIF.grave) return; MANIF.grave = true;
  if (POLI.nivel === 0) { POLI.tPersec = 0; POLI.tSinVer = 0; POLI.tVisto = 0; }
  subeNivel(3, porque);
  setTimeout(() => { MANIF.grave = false; }, 20000);
}
const _mM = new THREE.Matrix4(), _qM = new THREE.Quaternion(), _uM = new THREE.Vector3(0, 1, 0), _pM = new THREE.Vector3(), _sM1 = new THREE.Vector3(1, 1, 1);
function actualizaManifestacion(dt) {
  if (!MANIF.activa) return;
  MANIF.t += dt;
  const cx = camera.position.x, cz = camera.position.z, jx = JUG.x, jz = JUG.z, vj = Math.hypot(JUG.vx, JUG.vz);
  const t0 = MANIF.tramos[0], dCam = Math.min(...MANIF.tramos.map(t => Math.hypot(t.p.x - cx, t.p.z - cz)));
  const vis = dCam < 700; for (const m of [MANIF.ropa, MANIF.cabeza, MANIF.banderas, MANIF.palos, ...MANIF.panc.map(p => p.m)]) m.visible = vis;
  if (enJuego && !MANIF.avisado && Math.min(...MANIF.tramos.map(t => Math.hypot(t.p.x - jx, t.p.z - jz))) < 200) { MANIF.avisado = true; aviso('✊ Manifestación por Palestina: calles cerradas cerca del Centro. La policía no deja pasar autos'); }
  // ¿te metiste a la fuerza? (entre las vallas de un tramo cerrado)
  let enGente = false;
  if (enJuego && JUG.sup) for (const t of MANIF.tramos) if (JUG.sup.c === t.c && JUG.sup.s > t.v0 + 1 && JUG.sup.s < t.v1 - 1 && Math.abs(JUG.sup.lat) < t.c.medioTot) {
    entraAFuerza('te metiste a la fuerza en la manifestación'); if (JUG.sup.s > t.s0 - 3 && JUG.sup.s < t.s1 + 3) enGente = true; }
  if (enGente && vj > 4.2) { const k = 4.2 / vj; JUG.vx *= k; JUG.vz *= k; }   // la gente te frena
  if (!vis) return;
  // gente: se balancea, y se hace a un lado si llegas con el auto
  const cerca = Math.hypot(jx - t0.p.x, jz - t0.p.z) < 400 || MANIF.tramos.some(t => Math.hypot(jx - t.p.x, jz - t.p.z) < 400);
  MANIF.gente.forEach((h, i) => {
    if (cerca) { const x = h.bx + h.ox, z = h.bz + h.oz, dx = x - jx, dz = z - jz, d = Math.hypot(dx, dz);
      if (d < 3.6 && vj > .8) { const lx = -JUG.vz / vj, lz = JUG.vx / vj, lado = Math.sign(dx * lx + dz * lz) || 1, f = (3.6 - d) * 6 * dt; h.ox += lx * lado * f; h.oz += lz * lado * f; }
      else { h.ox *= Math.pow(.85, dt); h.oz *= Math.pow(.85, dt); } }
    const bob = Math.abs(Math.sin(MANIF.t * (h.poli ? 1 : 3.2) + h.fase)) * (h.poli ? .01 : .07);
    _mM.compose(_pM.set(h.bx + h.ox, h.y + bob, h.bz + h.oz), _qM.setFromAxisAngle(_uM, h.ang), _sM1); MANIF.ropa.setMatrixAt(i, _mM); MANIF.cabeza.setMatrixAt(i, _mM);
  });
  MANIF.ropa.instanceMatrix.needsUpdate = true; MANIF.cabeza.instanceMatrix.needsUpdate = true;
  // palos y banderas (ondean)
  const pos = MANIF.banderas.geometry.attributes.position.array, C = 6;
  MANIF.palosH.forEach((h, f) => {
    const x = h.bx + h.ox, z = h.bz + h.oz, bob = Math.abs(Math.sin(MANIF.t * 3.2 + h.fase)) * .07, y0 = h.y + 1.2 + bob, dir = h.ang + Math.PI / 2 + Math.sin(MANIF.t * .7 + h.fase) * .5, ux = Math.cos(dir), uz = -Math.sin(dir);
    _mM.compose(_pM.set(x, y0, z), _qM.identity(), _sM1); MANIF.palos.setMatrixAt(f, _mM);
    for (let i = 0; i <= C; i++) { const a = i / C, w = Math.sin(MANIF.t * 6 + h.fase - a * 3) * .12 * a, px = x + ux * a * 1.3 - uz * w, pz = z + uz * a * 1.3 + ux * w, b = (f * (C + 1) + i) * 6;
      pos[b] = px; pos[b + 1] = y0 + 2.55; pos[b + 2] = pz; pos[b + 3] = px; pos[b + 4] = y0 + 1.9 - a * .05; pos[b + 5] = pz; }
  });
  MANIF.palos.instanceMatrix.needsUpdate = true; MANIF.banderas.geometry.attributes.position.needsUpdate = true; MANIF.banderas.geometry.computeVertexNormals();
  for (const { m, hs } of MANIF.panc) { hs.forEach((h, i) => { const bob = Math.abs(Math.sin(MANIF.t * 3.2 + h.fase)) * .07 + Math.sin(MANIF.t * 1.3 + h.fase) * .1; _mM.compose(_pM.set(h.bx + h.ox, h.y + bob, h.bz + h.oz), _qM.setFromAxisAngle(_uM, h.ang + Math.PI / 2), _sM1); m.setMatrixAt(i, _mM); }); m.instanceMatrix.needsUpdate = true; }
  // torretas de las patrullas de las vallas
  const fl = (performance.now() / 160 | 0) % 2;
  for (const g of MANIF.patrullas) { const tor = g.userData.torreta; tor.rojo.color.setHex(fl ? 0xff2020 : 0x5a1010); tor.azul.color.setHex(fl ? 0x10205a : 0x2a5cff); const noche = 1 - CICLO.dia * .7; tor.hr.material.opacity = fl ? .9 * noche : 0; tor.ha.material.opacity = fl ? 0 : .9 * noche; }
}
