'use strict';
// ============================================================
//  HITOS: monumentos, iglesias, teatros y museos que sirven de referencia para orientarse.
//  Cada uno: modelo hecho con código (cantera, torres, cúpulas, arcos), placa con su nombre, luces de noche,
//  marcador en el minimapa y una "guía" flotante que se ve desde lejos.
//  Si en arte/ existen <clave>-frente / -perfil / -3-4, el modelo se cambia solo por el impostor de imágenes.
// ============================================================
// Marco local: (x,z) = centro de la fachada; ang = hacia dónde mira el frente (0 = sur/+z, PI/2 = oriente/+x).
// En local: +lz sale hacia el frente, +lx queda a la derecha de quien mira la fachada.
function marco(x, z, ang) {
  const c = Math.cos(ang), s = Math.sin(ang), g = DEC.vc;
  const P = (lx, lz) => [x + lx * c + lz * s, z - lx * s + lz * c];
  return {
    P, ang,
    caja(lx, y0, lz, w, h, d, col, da = 0) { const p = P(lx, lz); g.caja(p[0], y0, p[1], w, h, d, ang + da, col); },
    geo(geom, lx, y, lz, col, ry = 0, sx = 1, sy = 1, sz = 1, rx = 0, rz = 0) { const p = P(lx, lz); g.agregaGeom(geom, mat4(p[0], y, p[1], ang + ry, sx, sy, sz, rx, rz), col); },
    col(lx, lz, hx, hz) { const p = P(lx, lz); colAgrega({ x: p[0], z: p[1], hx, hz, a: ang }); },
    placa(txt, w, h, lx, y, lz, o = {}, da = 0) { const p = P(lx, lz); return letrero(txt, w, h, p[0], y, p[1], ang + da, o, false); },
    luz(lx, y, lz) { const p = P(lx, lz); LUCES_HITO.push([p[0], y, p[1]]); },
    reserva(lx0, lz0, lx1, lz1) { const q = [P(lx0, lz0), P(lx1, lz0), P(lx1, lz1), P(lx0, lz1)]; reserva(Math.min(...q.map(v => v[0])), Math.min(...q.map(v => v[1])), Math.max(...q.map(v => v[0])), Math.max(...q.map(v => v[1]))); },
    plano(clave, w, lx, lz, da = 0) { const p = P(lx, lz); return fachadaArte(clave, w, p[0], 0, p[1], ang + da); },
  };
}
// placa de cantera con el nombre, sobre un pedestal bajo (se lee desde la calle)
function placaHito(txt, x, z, ang, w = 9) {
  const g = DEC.vc, c = Math.cos(ang), s = Math.sin(ang);
  g.caja(x, 0, z, w + .8, .5, 1.1, ang, col3(CANTERA2)); g.caja(x, .5, z, w + .4, 1.9, .5, ang, col3('#e8d9c8'));
  letrero(txt, w, 1.5, x, 1.45, z, ang, { fondo: '#e8d9c8', color: '#4a3026', borde: false, fuente: 'Georgia, serif', dosCaras: .27 }, false);   // una sola malla con las dos caras
  colAgrega({ x, z, hx: w / 2 + .4, hz: .55, a: ang });
}
function arcoShape(w, h) { const sh = new THREE.Shape(), r = w / 2; sh.moveTo(-r, 0); sh.lineTo(r, 0); sh.lineTo(r, h - r); sh.absarc(0, h - r, r, 0, Math.PI, false); sh.closePath(); return sh; }
const geoArco = (w, h, d = .25) => new THREE.ExtrudeGeometry(arcoShape(w, h), { depth: d, bevelEnabled: false, curveSegments: 6 });
function cruz(F, lx, y, lz, e = 1, col = '#e8dfc8') { F.caja(lx, y, lz, .22 * e, 2.2 * e, .22 * e, col3(col)); F.caja(lx, y + 1.3 * e, lz, 1.2 * e, .22 * e, .22 * e, col3(col)); }

// ---------- Kiosco de la Plaza Principal (Plaza de los Mártires del 2 de Enero) ----------
function kiosco(x, z) {
  const g = DEC.vc, V = col3('#2d5a45'), C = col3(CANTERA), C2 = col3(CANTERA2);
  colAgrega({ x, z, r: 6.2 });
  if (impostor('kiosco-plaza-principal', 11, x, .2, z, 0)) return;
  g.agregaGeom(new THREE.CylinderGeometry(6, 6.4, 1.5, 8), mat4(x, .95, z, Math.PI / 8), C);
  g.agregaGeom(new THREE.CylinderGeometry(6.3, 6.3, .2, 8), mat4(x, 1.8, z, Math.PI / 8), C2);
  for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2; g.agregaGeom(new THREE.CylinderGeometry(.11, .14, 4, 6), mat4(x + Math.sin(a) * 5.4, 3.9, z + Math.cos(a) * 5.4), V); g.caja(x + Math.sin(a + Math.PI / 8) * 5.2, 1.9, z + Math.cos(a + Math.PI / 8) * 5.2, 4, .9, .08, a + Math.PI / 8, V); }
  g.agregaGeom(new THREE.CylinderGeometry(6.4, 6.4, .35, 8), mat4(x, 6, z, Math.PI / 8), V);
  g.agregaGeom(new THREE.CylinderGeometry(1.2, 6.6, 2.4, 8), mat4(x, 7.35, z, Math.PI / 8), col3('#7a3b2e'));
  g.agregaGeom(new THREE.SphereGeometry(1.25, 8, 5, 0, Math.PI * 2, 0, Math.PI / 2), mat4(x, 8.5, z), col3('#8a4636'));
  g.agregaGeom(new THREE.CylinderGeometry(.05, .12, 1.8, 5), mat4(x, 10.4, z), V);
  g.caja(x, 0, z + 7.2, 3, .5, 2.2, 0, C2); g.caja(x, .5, z + 6.7, 3, .5, 1.2, 0, C2);   // escalinata
  LUCES_HITO.push([x, 5, z]);
}

// agua de la Fuente de los Leones: chorro alto al centro, cortina que escurre del tazón y cuatro chorros de las fauces de los leones
function chorrosLeones(x, z, Y0) {
  const N = LIG ? 260 : 700, pos = new Float32Array(N * 3), pt = [];
  for (let i = 0; i < N; i++) pt.push({ k: i % 10, t: Math.random() * 1.6, a: Math.random() * Math.PI * 2 });
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const pts = new THREE.Points(geo, new THREE.PointsMaterial({ color: 0xe4f6ff, size: .2, transparent: true, opacity: .8, depthWrite: false })); pts.frustumCulled = false; scene.add(pts);
  ANIMA.push((dt) => {
    for (let i = 0; i < N; i++) {
      const v = pt[i]; v.t += dt; let x0, y0, z0;
      if (v.k < 3) { const T = 1.5; if (v.t > T) { v.t -= T; v.a = Math.random() * Math.PI * 2; } const t = v.t, d = t * .5;   // chorro central
        x0 = x + Math.sin(v.a) * d; z0 = z + Math.cos(v.a) * d; y0 = Y0 + 5.4 + t * 6.2 - t * t * 4.9; if (y0 < Y0 + 4.98) { y0 = Y0 + 4.98; } }
      else if (v.k < 7) { const T = .85; if (v.t > T) { v.t -= T; v.a = Math.random() * Math.PI * 2; } const t = v.t;            // cortina del borde
        x0 = x + Math.sin(v.a) * (4.6 + t * .6); z0 = z + Math.cos(v.a) * (4.6 + t * .6); y0 = Y0 + 4.95 - t * t * 4.9 * 1.2; if (y0 < Y0 + .62) y0 = Y0 + .62; }
      else { const T = .7; if (v.t > T) v.t -= T; const t = v.t, a = (i % 4) * Math.PI / 2 + (Math.random() - .5) * .06, d = 2.3 + t * 3.4;   // fauces
        x0 = x + Math.sin(a) * d; z0 = z + Math.cos(a) * d; y0 = Y0 + 2.1 + t * 1.2 - t * t * 4.9; if (y0 < Y0 + .62) y0 = Y0 + .62; }
      pos[i * 3] = x0; pos[i * 3 + 1] = y0; pos[i * 3 + 2] = z0;
    }
    geo.attributes.position.needsUpdate = true;
  });
}
// ---------- Plaza Fundadores con la Fuente de los Leones ----------
function plazaFundadores(x, z, m = 42) {   // m = medio lado de la plaza (la real mide unos 62 × 69 m)
  const g = DEC.vc, a = m - 12;
  reserva(x - m - 3, z - m - 3, x + m + 3, z + m + 3);
  const piso = new Geo(); piso.quad([x - m, .2, z + m], [x + m, .2, z + m], [x + m, .2, z - m], [x - m, .2, z - m], [0, 0, m / 2, 0, m / 2, m / 2, 0, m / 2]);
  scene.add(piso.malla(new THREE.MeshLambertMaterial({ map: tex('piso-plaza-principal', () => TX.cantera().image) }), 'plaza-fundadores'));
  for (const [px, pz, w, d] of [[x, z + m, m * 2, .6], [x, z - m, m * 2, .6], [x + m, z, .6, m * 2], [x - m, z, .6, m * 2]]) { g.caja(px, 0, pz, w, .5, d, 0, col3(CANTERA2)); colAgrega({ x: px, z: pz, hx: w / 2, hz: d / 2, a: 0 }); }
  for (const [i, j] of [[-1, -1], [1, -1], [-1, 1], [1, 1], [0, -1], [0, 1], [-1, 0], [1, 0]]) ARBOLES.push([x + i * a, z + j * a, 6, 3, '#3f6e2c', 1]);
  // Fuente de los Leones (fotos reales): gran pileta circular de cantera rosada con borde en talud; al centro una plataforma de cantera
  // clara y un núcleo de piedra oscura con CUATRO cabezas de león (melena, fauces abiertas que echan agua) y sus garras hacia afuera;
  // encima un TAZÓN enorme y plano como sombrilla invertida, con el borde festoneado de mascarones; chorro al centro y agua que escurre.
  colAgrega({ x, z, r: 8.3 });
  if (!impostor('fuente-leones', 8, x, .2, z, 0)) {
    const OS = col3('#4d5953'), OS2 = col3('#3c4642'), OS3 = col3('#7d8984'), CR = col3('#a98d84'), CR2 = col3('#bba096'), CL = col3('#dcd2c4'), CL2 = col3('#c9bfb1');
    const V2 = (u, v) => new THREE.Vector2(u, v), Y0 = .2;
    const torno = (pts, col, n = 48) => g.agregaGeom(new THREE.LatheGeometry(pts.map(q => V2(q[0], q[1])), n), mat4(x, Y0, z), col);
    // pileta: muro con talud por fuera, corona ancha y piso
    torno([[8.25, 0], [8.25, .12], [7.75, .82], [7.15, .86], [7.05, .3]], CR);
    torno([[7.78, .8], [7.7, .9], [7.12, .9], [7.08, .84]], CR2);
    g.agregaGeom(new THREE.CircleGeometry(7.08, 40), mat4(x, Y0 + .28, z, 0, 1, 1, 1, -Math.PI / 2), col3('#6f7f86'));
    const agua = new THREE.Mesh(new THREE.CylinderGeometry(7.06, 7.06, .06, 40), new THREE.MeshLambertMaterial({ map: TX.agua(), color: 0x8fc4d6, transparent: true, opacity: .88 }));
    agua.position.set(x, Y0 + .62, z); scene.add(agua);
    // plataforma central de cantera clara (dos escalones) con canales de agua hacia las esquinas
    g.agregaGeom(new THREE.BoxGeometry(6.4, .75, 6.4), mat4(x, Y0 + .375, z, Math.PI / 4), CL2);
    g.agregaGeom(new THREE.BoxGeometry(5.4, .35, 5.4), mat4(x, Y0 + .92, z, Math.PI / 4), CL);
    for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2; g.agregaGeom(new THREE.BoxGeometry(.5, .06, 3.2), mat4(x + Math.sin(a) * 2.4, Y0 + 1.1, z + Math.cos(a) * 2.4, a), col3('#7aa7b8')); }
    // núcleo de piedra oscura
    g.agregaGeom(new THREE.CylinderGeometry(1.15, 1.35, 2.5, 16), mat4(x, Y0 + 2.35, z), OS2);
    const L = (k, f, l, y) => { const a = k * Math.PI / 2; return [x + Math.sin(a) * f + Math.cos(a) * l, Y0 + y, z + Math.cos(a) * f - Math.sin(a) * l]; };
    const pon = (geo, k, f, l, y, col, sx = 1, sy = 1, sz = 1, rx = 0) => { const p = L(k, f, l, y); g.agregaGeom(geo, mat4(p[0], p[1], p[2], k * Math.PI / 2, sx, sy, sz, rx), col); };
    const E = (n = 10, m = 8) => new THREE.SphereGeometry(1, n, m);
    for (let k = 0; k < 4; k++) {
      // cabeza de león mirando hacia afuera
      pon(E(14, 10), k, 1.15, 0, 2.45, OS, 1.15, 1.25, .62);                                   // melena (disco grande)
      for (let i = 0; i < 14; i++) { const t = i / 14 * Math.PI * 2; pon(new THREE.ConeGeometry(.2, .75, 5), k, 1.3, Math.cos(t) * 1.05, 2.45 + Math.sin(t) * 1.15, OS2, 1, 1, .6, 0); }   // mechones
      pon(E(), k, 1.62, 0, 2.5, OS3, .6, .66, .5);                                              // cara
      pon(E(), k, 2.0, 0, 2.28, OS, .32, .26, .3);                                              // hocico
      pon(E(6, 5), k, 2.3, 0, 2.36, OS2, .1, .08, .08);                                         // nariz
      pon(new THREE.BoxGeometry(.36, .12, .2), k, 2.18, 0, 2.08, col3('#1d2321'));               // fauces abiertas
      pon(E(6, 5), k, 2.12, 0, 1.92, OS, .2, .09, .16);                                         // quijada
      for (const s2 of [-1, 1]) { pon(E(6, 5), k, 1.98, s2 * .24, 2.7, col3('#262d2a'), .07, .05, .05); pon(E(6, 5), k, 1.55, s2 * .45, 3.02, OS, .14, .16, .08); }   // ojos y orejas
      for (const s2 of [-1, 1]) pon(E(6, 5), k, 1.9, s2 * .38, 2.82, OS3, .2, .07, .12);        // cejas
      // garras sobre la plataforma y cuerpo echado que sale hacia el lado
      for (const s2 of [-1, 1]) { pon(E(8, 6), k, 2.1, s2 * .55, 1.3, OS, .32, .22, .62); for (let d = -1; d <= 1; d++) pon(E(5, 4), k, 2.65, s2 * .55 + d * .13, 1.25, OS2, .08, .08, .1); }
      pon(E(10, 8), k, 1.55, -1.3, 1.5, OS, .55, .45, 1.1);                                      // lomo
      pon(new THREE.TorusGeometry(.38, .12, 6, 12, Math.PI * 1.4), k, 1.3, 1.65, 1.48, OS3, 1, 1, 1);   // voluta
      pon(new THREE.BoxGeometry(1, .9, .25), k, 2.75, 0, 1.08, OS3); pon(new THREE.BoxGeometry(.7, .6, .1), k, 2.9, 0, 1.12, OS);   // cartela al frente
    }
    // TAZÓN superior: amplio y plano, festoneado de mascarones
    g.agregaGeom(new THREE.CylinderGeometry(.75, 1.05, .6, 14), mat4(x, Y0 + 3.85, z), OS2);
    torno([[.6, 3.95], [1.6, 4.05], [2.9, 4.3], [4.15, 4.68], [4.55, 4.9], [4.5, 5.1], [4.2, 5.02], [2.9, 4.72], [1.4, 4.55], [0, 4.5]], OS, 40);
    for (let i = 0; i < 24; i++) { const t = i / 24 * Math.PI * 2, px = x + Math.sin(t) * 4.5, pz = z + Math.cos(t) * 4.5;
      g.agregaGeom(new THREE.SphereGeometry(.24, 6, 5), mat4(px, Y0 + 4.96, pz, t, 1, 1.1, .55), OS3);
      g.agregaGeom(new THREE.SphereGeometry(.09, 5, 4), mat4(x + Math.sin(t) * 4.62, Y0 + 4.92, z + Math.cos(t) * 4.62, t), OS2); }
    g.agregaGeom(new THREE.CircleGeometry(4.25, 32), mat4(x, Y0 + 4.98, z, 0, 1, 1, 1, -Math.PI / 2), col3('#5f93a3'));   // agua del tazón
    g.agregaGeom(new THREE.CylinderGeometry(.18, .26, .5, 8), mat4(x, Y0 + 5.2, z), OS3);                                // surtidor
    chorrosLeones(x, z, Y0);
  }
  placaHito('FUENTE DE LOS LEONES · PLAZA FUNDADORES', x, z + m - 6, 0, 12);
  LUCES_HITO.push([x, 3.5, z], [x - a + 4, 4, z + a - 4], [x + a - 4, 4, z - a + 4]);
  HITOS.push({ n: 'Fuente de los Leones', x, z, h: 16, ico: '≈', col: '#3a86c8' });
}

// ---------- Catedral Basílica Metropolitana de León (Álvaro Obregón esq. Hidalgo): dos torres de tres cuerpos, cantera ocre-rosa, cúpula ----------
function catedralBasilica(x, z, ang) {
  const F = marco(x, z, ang), C = col3('#d2ab8c'), C2 = col3('#b88a6c'), C3 = col3('#e6cdb4'), O = col3('#2a2226'), MAD = col3('#4a2f1c'), DOR = col3('#d9b45a');
  F.reserva(-24, -74, 24, 16);
  F.col(0, -36, 14, 34); for (const s of [-1, 1]) F.col(s * 12.5, -5, 5.2, 5.2);
  HITOS.push({ n: 'Catedral Basílica', x, z, h: 62, ico: '✝', col: '#b8793f' });
  for (const s of [-1, 1]) { F.luz(s * 12.5, 30, 1.5); F.luz(s * 12.5, 46, -5); F.luz(s * 7, 6, 2.5); } F.luz(0, 34, -52);
  { const p = F.P(0, 12); placaHito('CATEDRAL BASÍLICA DE LEÓN', p[0], p[1], ang, 10); }
  if (impostor('catedral-basilica', 60, x, 0, z, ang, { perfilNec: true })) return;
  // nave y crucero
  F.caja(0, 0, -37, 26, 21, 64, C); F.caja(0, 21, -37, 27, .9, 65, C2);
  F.caja(0, 21.9, -37, 12, 4, 62, C); F.caja(0, 25.9, -37, 13, .6, 63, C2);                       // nave central más alta
  F.caja(0, 0, -50, 40, 21, 14, C); F.caja(0, 21, -50, 41, .9, 15, C2);                             // crucero
  for (let k = 0; k < 6; k++) for (const s of [-1, 1]) { const lz = -14 - k * 8.6; if (lz < -42 && lz > -58) continue; F.caja(s * 13.4, 0, lz, 1.6, 19, 2, C2); F.geo(geoArco(2.6, 8, .2), s * 13.05, 7, lz + 4.3, O, s * Math.PI / 2); }
  // cúpula del crucero: tambor octagonal, media naranja de azulejo amarillo, linternilla y cruz
  F.geo(new THREE.CylinderGeometry(8.2, 8.6, 7, 8), 0, 25.5, -50, C, Math.PI / 8);
  for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2; F.caja(Math.sin(a) * 8.1, 24.5, -50 + Math.cos(a) * 8.1, 1.5, 4, .2, O, a); }
  F.geo(new THREE.CylinderGeometry(8.9, 8.9, .7, 8), 0, 29.3, -50, C2, Math.PI / 8);
  F.geo(new THREE.SphereGeometry(8, LIG ? 10 : 14, 6, 0, Math.PI * 2, 0, Math.PI / 2), 0, 29.6, -50, DOR);
  F.geo(new THREE.CylinderGeometry(1.3, 1.5, 3.4, 8), 0, 39, -50, C3); F.geo(new THREE.SphereGeometry(1.5, 8, 4, 0, Math.PI * 2, 0, Math.PI / 2), 0, 40.7, -50, DOR); cruz(F, 0, 42, -50, 1.1);
  // fachada: cuerpo central con portada de arco, columnas en dos cuerpos, ventana del coro, frontón y reloj
  F.caja(0, 0, -3, 16, 27, 6, C); F.caja(0, 27, -3, 17, .9, 6.6, C2);
  const fr = new THREE.Shape(); fr.moveTo(-8.5, 0); fr.lineTo(8.5, 0); fr.lineTo(0, 5.5); fr.closePath();
  F.geo(new THREE.ExtrudeGeometry(fr, { depth: 5, bevelEnabled: false }), 0, 27.9, -5.5, C2); cruz(F, 0, 33.4, -3, 1);
  F.geo(geoArco(5.2, 10.5, .3), 0, .2, .02, MAD); F.geo(geoArco(6.4, 11.6, .2), 0, .2, -.05, C2);
  F.geo(geoArco(3, 6, .25), 0, 16, .02, O);
  for (const s of [-1, 1]) for (const lx of [4.6, 6.8]) { F.geo(new THREE.CylinderGeometry(.42, .48, 11.5, 8), s * lx, 7, .7, C3); F.geo(new THREE.CylinderGeometry(.36, .42, 9, 8), s * lx, 19.5, .7, C3); F.caja(s * lx, 0, .7, 1.2, 1.2, 1.2, C2); }
  F.caja(0, 13, .5, 16.4, 1, 1.6, C2);
  // dos torres: base lisa y tres cuerpos de campanario con vanos, remate de cupulín con cruz
  for (const s of [-1, 1]) {
    const lx = s * 12.5, lz = -5;
    F.caja(lx, 0, lz, 10, 25, 10, C); F.caja(lx, 25, lz, 11, 1, 11, C2);
    F.geo(geoArco(1.8, 4.5, .2), lx, 9, .02, O); F.geo(geoArco(1.8, 4.5, .2), lx, 17, .02, O);
    let y = 26; const cuerpos = [[8.4, 9], [7, 8], [5.6, 6.5]];
    for (const [w, h] of cuerpos) {
      F.caja(lx, y, lz, w, h, w, C);
      for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2; F.geo(geoArco(w * .32, h * .72, .16), lx + Math.sin(a) * (w / 2 + .01), y + h * .12, lz + Math.cos(a) * (w / 2 + .01), O, a); }
      for (const [a, b] of [[-1, -1], [-1, 1], [1, -1], [1, 1]]) F.geo(new THREE.CylinderGeometry(.3, .34, h, 6), lx + a * (w / 2), y + h / 2, lz + b * (w / 2), C3);
      F.caja(lx, y + h, lz, w + 1, .7, w + 1, C2); y += h + .7;
    }
    F.geo(new THREE.SphereGeometry(2.7, 8, 5, 0, Math.PI * 2, 0, Math.PI / 2), lx, y, lz, C2, 0, 1, 1.25, 1);
    F.geo(new THREE.CylinderGeometry(.5, .6, 1.6, 6), lx, y + 3.9, lz, C3); cruz(F, lx, y + 4.7, lz, 1);
  }
  // atrio con reja de hierro y pilares de cantera
  for (const lx of [-22, -15, -8, 8, 15, 22]) { F.caja(lx, 0, 9, 1, 2.6, 1, C2); F.geo(new THREE.SphereGeometry(.5, 6, 4), lx, 2.9, 9, C3); }
  for (const [a, b] of [[-22, -8], [8, 22]]) { F.caja((a + b) / 2, 1.9, 9, b - a, .1, .1, O); F.caja((a + b) / 2, .3, 9, b - a, .5, .5, C2); for (let q = a + 1; q < b; q += 1.4) F.caja(q, .8, 9, .08, 1.3, .08, O); F.col((a + b) / 2, 9, (b - a) / 2, .4); }
  F.plano('catedral-basilica-frente', 36, 0, .9);
}

// ---------- Teatro Manuel Doblado (Pedro Moreno esq. Hermanos Aldama): neoclásico de cantera ocre (fotos reales): PÓRTICO COLOSAL de cuatro
//            columnas corintias sobre pedestales altos entre dos machones almohadillados, entablamento con "TEATRO DOBLADO" y frontón triangular;
//            al fondo del pórtico tres puertas de arco con reja y arriba tres ventanas de arco con balcón; alas y costados almohadillados
//            (bandas horizontales) con ventanales de arco y balcones de hierro; cornisa con dentículos. ----------
function teatroDoblado(x, z, ang) {
  const F = marco(x, z, ang);
  const C = col3('#c9a27a'), C2 = col3('#b38b63'), C3 = col3('#dcbb93'), J = col3('#a37e58'), O = col3('#2a211c'), HI = col3('#1f1f1f'), VID = col3('#5b6a70'), MAD = col3('#7a4a24'), TECHO = col3('#e6dccb');
  const W = 40, D = 46, H = 16.2, PW = 11.4, PD = 6.6;   // cuerpo: ancho, fondo, alto; pórtico: medio ancho y fondo
  F.reserva(-W / 2 - 3, -D - 2, W / 2 + 3, PD + 3);
  F.col(0, -D / 2, W / 2, D / 2); for (const s of [-1, 1]) F.col(s * (PW - .9), PD / 2, 1.4, PD / 2);
  HITOS.push({ n: 'Teatro Manuel Doblado', x, z, h: 36, ico: '♪', col: '#9b4d6a' });
  for (const lx of [-6.3, -2.1, 2.1, 6.3]) F.luz(lx, 3.6, PD + .4); F.luz(0, 15, 3); for (const s of [-1, 1]) F.luz(s * 16, 9, .8);
  { const p = F.P(-W / 2 + 2, PD + 2.6); placaHito('TEATRO MANUEL DOBLADO', p[0], p[1], ang, 9); }
  if (impostor('teatro-manuel-doblado', 30, x, 0, z, ang, { perfilNec: true })) return;
  const CIL = (r0, r1, h, n = 14) => new THREE.CylinderGeometry(r0, r1, h, n);
  // cuerpo principal y caja del escenario
  F.caja(0, 0, -D / 2, W, H, D, C);
  F.caja(0, H + 1.4, -D * .62, W * .66, 8.5, D * .5, C); F.caja(0, H + 9.9, -D * .62, W * .66 + .8, .6, D * .5 + .8, C2);
  F.caja(0, H + 1.4, -D * .62, W * .66 + .5, .5, D * .5 + .5, C2);
  // almohadillado: bandas (juntas) horizontales en el frente de las alas y en los dos costados
  for (let y = .9; y < H - 1.2; y += .72) {
    for (const s of [-1, 1]) { F.caja(s * (PW + 4.3), y, .03, W / 2 - PW - .2, .1, .08, J); F.caja(s * (W / 2 + .03), y, -D / 2, .08, .1, D, J); }
    F.caja(0, y, -D - .03, W, .1, .08, J);
  }
  F.caja(0, 0, -D / 2, W + .5, .9, D + .5, C2); F.caja(0, 0, .2, W + .5, .9, .6, C2);   // zócalo
  F.caja(0, 7.6, -D / 2, W + .4, .45, D + .4, C2);                                     // cornisa de entrepiso (impostas)
  // cornisa alta con dentículos alrededor
  F.caja(0, H, -D / 2, W + 1.4, .55, D + 1.4, C2); F.caja(0, H + .55, -D / 2, W + 2, .6, D + 2, C3); F.caja(0, H + 1.15, -D / 2, W + 1.6, .25, D + 1.6, C2);
  for (let lx = -W / 2 - .5; lx <= W / 2 + .5; lx += .7) F.caja(lx, H - .32, .55, .3, .32, .3, C3);
  for (const s of [-1, 1]) for (let lz = -D; lz <= 0; lz += .7) F.caja(s * (W / 2 + .55), H - .32, lz, .3, .32, .3, C3);
  // ventanal de arco con balcón de hierro (arriba) y puerta o ventana de arco (abajo); u = 1 frente, u = −1/+1 en costados (da)
  const vano = (lx, lz, da = 0) => {
    F.geo(geoArco(2.5, 4.6, .12), lx, 9.2, lz, VID, da); F.geo(geoArco(3.1, 5, .1), lx, 8.95, lz - .02, C3, da);
    const P = F.P(lx, lz), g = DEC.vc, c = Math.cos(ang + da), sn = Math.sin(ang + da), Q = (a, b) => [P[0] + a * c + b * sn, P[1] - a * sn + b * c];
    { const q = Q(0, .55); g.caja(q[0], 8.85, q[1], 3.4, .22, 1.1, ang + da, C2); }                                  // losa del balcón
    { const q = Q(0, 1.05); g.caja(q[0], 9.07, q[1], 3.3, 1.05, .05, ang + da, HI); }                                 // barandal de hierro
    for (const e of [-1.6, 1.6]) { const q = Q(e, .55); g.caja(q[0], 9.07, q[1], .05, 1.05, 1, ang + da, HI); }
    F.geo(geoArco(2.3, 5, .12), lx, .9, lz, MAD, da); F.geo(geoArco(2.9, 5.4, .1), lx, .75, lz - .02, C3, da);
    for (let k = -2; k <= 2; k++) { const q = Q(k * .42, .13); g.caja(q[0], 2.4, q[1], .03, 1.5, .02, ang + da, col3('#c79a3a')); }   // herrajes de la puerta
  };
  for (const s of [-1, 1]) { vano(s * 15.6, .05); F.caja(s * (W / 2 - .7), .9, .2, 1.6, H - .9, .4, C3); F.caja(s * (PW + .9 + 1.6), .9, .2, 1.2, H - .9, .3, C3);
    F.caja(s * (W / 2 - .7), H - 1.3, .3, 2, 1.1, .55, C2); }
  for (const s of [-1, 1]) for (let lz = -5.5; lz > -D + 3; lz -= 7.4) vano(s * (W / 2 + .05), lz, s * Math.PI / 2);
  // ---- pórtico ----
  F.caja(0, 0, PD / 2 + .4, PW * 2 + 3.6, .5, PD + 2, C2); F.caja(0, 0, PD + 1.6, PW * 2 + 3.6, .25, 1.4, C2); F.caja(0, 0, PD + 2.3, PW * 2 + 3.6, .12, 1, C2);   // escalinata
  F.caja(0, .5, PD / 2, PW * 2, .04, PD, col3('#b9a58c'));                                                            // piso del pórtico
  // fondo del pórtico: tres puertas de arco con reja, tres ventanas de arco con balcón, pilastras, cornisa intermedia
  for (const lx of [-5.6, 0, 5.6]) {
    F.geo(geoArco(2.8, 5.2, .1), lx, .55, .05, O); F.geo(geoArco(3.6, 5.7, .08), lx, .5, .02, C3);
    for (let k = -3; k <= 3; k++) F.caja(lx + k * .36, .55, .17, .05, 4.6, .05, HI);                                 // reja de hierro forjado
    F.caja(lx, 3.6, .17, 2.8, .06, .06, HI);
    F.geo(geoArco(2.4, 4.4, .1), lx, 8.6, .05, VID); F.geo(geoArco(3, 4.8, .08), lx, 8.4, .02, C3);
    F.caja(lx, 8.3, .55, 3.2, .2, 1, C2); F.caja(lx, 8.5, 1.02, 3.1, 1, .05, HI);
  }
  for (const lx of [-8.4, -2.8, 2.8, 8.4]) F.caja(lx, .5, .2, .9, 15.5, .35, C3);
  F.caja(0, 7.5, .3, PW * 2, .45, .6, C2);
  for (const s of [-1, 1]) { F.caja(s * PW, .5, PD / 2, .3, 15.5, PD, C); for (let y = 1.2; y < 15.5; y += .72) F.caja(s * (PW - .17), y, PD / 2, .06, .1, PD, J); }
  // techo artesonado del pórtico (molduras curvas como en la foto: aquí casetones)
  F.caja(0, 16.1, PD / 2, PW * 2 + 2.6, .5, PD + .4, TECHO);
  for (const lx of [-6.3, -2.1, 2.1, 6.3]) F.caja(lx, 15.75, PD / 2, .5, .4, PD, C3);
  F.caja(0, 15.75, PD * .5, PW * 2, .4, .5, C3);
  // machones almohadillados en las esquinas del pórtico, con pilastra corintia al frente
  for (const s of [-1, 1]) {
    const mx = s * (PW + .1); F.caja(mx, .5, PD / 2 + .1, 2.6, 16.1, PD + .2, C);
    for (let y = 1.2; y < 15.6; y += .72) { F.caja(mx, y, PD + .22, 2.62, .1, .06, J); F.caja(mx + s * 1.31, y, PD / 2 + .1, .06, .1, PD + .2, J); }
    F.caja(mx, .5, PD + .3, 1.5, 2.9, .25, C3); F.caja(mx, 3.4, PD + .35, 1.2, 11.6, .25, C3);
    F.geo(CIL(.95, .65, 1.4, 4), mx, 15.5, PD + .3, C3, Math.PI / 4, 1, 1, .4);
  }
  // cuatro columnas corintias colosales sobre pedestales
  for (const lx of [-6.3, -2.1, 2.1, 6.3]) {
    const lz = PD - .3;
    F.caja(lx, .5, lz, 2, .5, 2, C2); F.caja(lx, 1, lz, 1.7, 2.3, 1.7, C); F.caja(lx, 3.3, lz, 2, .4, 2, C2);          // pedestal
    F.geo(CIL(.78, .8, .35, 16), lx, 3.87, lz, C3); F.geo(CIL(.68, .74, .3, 16), lx, 4.2, lz, C3);                    // basa
    F.geo(CIL(.56, .64, 10.6, 16), lx, 9.65, lz, C);                                                                    // fuste con éntasis
    for (let k = 0; k < 12; k++) { const a = k / 12 * Math.PI * 2; F.caja(lx + Math.sin(a) * .58, 4.4, lz + Math.cos(a) * .58, .07, 10.4, .07, C2, a); }   // estrías
    F.geo(CIL(.82, .58, 1.3, 12), lx, 15.6, lz, C3);                                                                    // capitel: campana
    for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2; F.geo(new THREE.ConeGeometry(.22, .8, 4), lx + Math.sin(a) * .66, 15.3, lz + Math.cos(a) * .66, C2, a, 1, 1, 1, .35); }   // hojas de acanto
    for (const [dx, dz] of [[-.7, -.7], [.7, -.7], [-.7, .7], [.7, .7]]) F.geo(new THREE.SphereGeometry(.2, 6, 4), lx + dx, 16.05, lz + dz, C3);   // volutas
    F.caja(lx, 16.25, lz, 1.9, .3, 1.9, C2);                                                                          // ábaco
  }
  // entablamento: arquitrabe, friso con el nombre, cornisa con dentículos
  const EY = 16.55, EW = PW * 2 + 2.9;
  F.caja(0, EY, PD / 2 + .2, EW, .9, PD + .8, C3); F.caja(0, EY + .9, PD / 2 + .2, EW, 1.3, PD + .6, C);
  F.caja(0, EY + 2.2, PD / 2 + .3, EW + .8, .35, PD + 1.2, C2); F.caja(0, EY + 2.55, PD / 2 + .35, EW + 1.2, .45, PD + 1.4, C3);
  for (let lx = -EW / 2; lx <= EW / 2; lx += .55) F.caja(lx, EY + 1.95, PD + .62, .25, .25, .25, C3);
  F.placa('TEATRO  DOBLADO', 16, 1.2, 0, EY + 1.55, PD + .52, { fondo: '#c9a27a', color: '#6a4a2e', borde: false, fuente: 'Georgia, serif' });
  // frontón triangular: tímpano liso, cornisas inclinadas moldurada
  const FY = EY + 3, FH = 5.2, FW = EW + .6;
  const fr = new THREE.Shape(); fr.moveTo(-FW / 2, 0); fr.lineTo(FW / 2, 0); fr.lineTo(0, FH); fr.closePath();
  F.geo(new THREE.ExtrudeGeometry(fr, { depth: PD + D * .35, bevelEnabled: false }), 0, FY, PD + .9 - PD - D * .35, C);
  const fr2 = new THREE.Shape(); fr2.moveTo(-FW / 2 - .9, -.2); fr2.lineTo(FW / 2 + .9, -.2); fr2.lineTo(0, FH + .7); fr2.closePath();
  const hole = new THREE.Path(); hole.moveTo(-FW / 2 + 1.4, .45); hole.lineTo(FW / 2 - 1.4, .45); hole.lineTo(0, FH - .75); hole.closePath(); fr2.holes.push(hole);
  F.geo(new THREE.ExtrudeGeometry(fr2, { depth: .7, bevelEnabled: false }), 0, FY, PD + .55, C3);
  F.geo(new THREE.ExtrudeGeometry(fr2, { depth: .25, bevelEnabled: false }), 0, FY + .35, PD + 1.25, C2, 0, .985, .97, 1);
  F.plano('teatro-manuel-doblado-frente', 30, 0, PD + 2.6);
}

// ---------- Mercado Aldama (hierro y vidrio) ----------
function mercadoAldama(x, z) {
  const g = DEC.vc;
  const b = new Geo(); b.caja(x, 0, z, 80, 7, 80, 0, [1, 1, 1], [16, 7], true);
  scene.add(b.malla(new THREE.MeshLambertMaterial({ map: tex('mercado-aldama-muros', () => lienzo(512, 224, (c, w, h) => { c.fillStyle = '#d1b38f'; c.fillRect(0, 0, w, h); for (let k = 0; k < 4; k++) { const cx = k * 128 + 64; c.fillStyle = '#5d6b58'; c.beginPath(); c.moveTo(cx - 34, h); c.lineTo(cx - 34, 80); c.arc(cx, 80, 34, Math.PI, 0); c.lineTo(cx + 34, h); c.fill(); c.strokeStyle = '#2f3b2c'; c.lineWidth = 3; for (let i = 0; i < 6; i++) { c.beginPath(); c.moveTo(cx - 34 + i * 13.6, 70); c.lineTo(cx - 34 + i * 13.6, h); c.stroke(); } } c.fillStyle = '#9b7d5c'; c.fillRect(0, 0, w, 16); })) }), 'mercado'));
  colAgrega({ x, z, hx: 40, hz: 40, a: 0 });
  const verde = col3('#3c6a4b'), vidrio = col3('#9fc3c8');
  const sh = new THREE.Shape(); sh.moveTo(-41, 0); sh.lineTo(41, 0); sh.lineTo(14, 10); sh.lineTo(14, 13); sh.lineTo(-14, 13); sh.lineTo(-14, 10); sh.closePath();
  g.agregaGeom(new THREE.ExtrudeGeometry(sh, { depth: 82, bevelEnabled: false }), mat4(x, 7, z - 41), vidrio);
  for (let k = 0; k <= 10; k++) g.caja(x, 7, z - 41 + k * 8.2, 82, .5, .5, 0, verde);
  const sh2 = new THREE.Shape(); sh2.moveTo(-15, 0); sh2.lineTo(15, 0); sh2.lineTo(0, 5); sh2.closePath();
  g.agregaGeom(new THREE.ExtrudeGeometry(sh2, { depth: 82, bevelEnabled: false }), mat4(x, 20, z - 41), verde);
  for (const [dx, dz, a] of [[0, -41.3, Math.PI], [41.3, 0, Math.PI / 2], [0, 41.3, 0], [-41.3, 0, -Math.PI / 2]]) letrero('MERCADO ALDAMA', 22, 2.6, x + dx, 9.2, z + dz, a, { fondo: '#2f4a3a', color: '#f2e3c0' }, false);
  planoArte('mercado-aldama-entrada', 24, 16, x, 8, z - 41.5, Math.PI);
  HITOS.push({ n: 'Mercado Aldama', x, z, h: 30, ico: 'M', col: '#3c6a4b' });
}

// ---------- Forum Cultural Guanajuato (huellas reales de OpenStreetMap, js/trazo.js): manzana verde al SUR de la Calzada de los Héroes y al
//            PONIENTE del Boulevard Vasco de Quiroga (del otro lado de Vasco de Quiroga queda el Estadio León). Al centro, la Calzada de las Artes
//            (andador norte-sur); al oriente el MAHG, de frente al andador; al poniente la Biblioteca Central, de frente a la Calzada de los Héroes;
//            al fondo (sur) el Teatro del Bicentenario con su espejo de agua largo del lado de Vasco de Quiroga. ----------
function forumCultural() {
  const U = TRAZO.lugares, VQc = caminoPorNombre('Boulevard Vasco de Quiroga'), CZ = caminoPorNombre('Calzada de los Héroes');
  const P1 = col3('#e4dccd'), P2 = col3('#cfc4b0'), VID = col3('#3c5f78'), ROJ = col3('#9a3b2e'), O = col3('#2b2b2b'), PASTO = col3('#5f8f3e');
  const M = U.mahg.caja, B = U.biblioteca.caja, TB = U.teatroBicentenario.caja, ES = U.estanque.caja;   // [x0, z0, x1, z1]
  const X0 = B[0] - 6, Z0 = frenteA(CZ, [(B[2] + M[0]) / 2, B[1]], 24).z, Z1 = TB[3] + 8;
  const xe = z => frenteA(VQc, [M[2] - 40, z], 19).x;                            // orilla de la banqueta de Vasco de Quiroga a esa altura (va en diagonal)
  for (let za = Z0; za < Z1; za += 60) { const zb = Math.min(Z1, za + 60), xa = xe(za), xb = xe(zb);
    reserva(X0 - 2, za, Math.min(xa, xb), zb); DEC.vc2.quad([X0, .06, zb], [xb, .06, zb], [xa, .06, za], [X0, .06, za], undefined, PASTO); }
  const piso = (a, b, c, d, col = P1, y = .1) => DEC.vc2.quad([a, y, d], [c, y, d], [c, y, b], [a, y, b], undefined, col);
  const fx = M[0] + 12, mz = (M[1] + M[3]) / 2, xa0 = B[2] + 8, xa1 = xa0 + 12;       // fachada del museo; andador entre la Biblioteca y el museo
  piso(xa0, Z0, xa1, TB[1] - 8, col3('#d6cebf'));                                   // Calzada de las Artes
  piso(xa1, mz - 50, fx - 12, mz + 50, col3('#ddd5c6'));                            // explanada del museo
  piso(xa1, ES[1] - 16, ES[2], ES[1] - 8, col3('#d6cebf'));                         // andador hacia el espejo de agua
  for (let zz = Z0 + 12; zz < TB[1] - 14; zz += 15) for (const xx of [xa0 - 5, xa1 + 5]) if (xx < xa0 || Math.abs(zz - mz) > 56) ARBOLES.push([xx, zz, entre(7, 9), entre(2.6, 3.2), Math.round(zz / 15) % 2 ? '#4f8a3a' : '#8e6bc7', 0]);
  for (const [u, v] of [[.12, .34], [.3, .42], [.18, .55], [.42, .6], [.1, .68], [.34, .7], [.22, .8], [.44, .47], [.08, .9], [.3, .93], [.5, .52], [.5, .72], [.1, .08], [.4, .07]]) {
    const tx = X0 + (xa0 - X0) * u * 2, tz = Z0 + (Z1 - Z0) * v; if (tz > B[1] - 6 && tz < B[3] + 6) continue; if (tz > TB[1] - 6 && tx > TB[0] - 6) continue;
    ARBOLES.push([tx, tz, entre(7, 10), entre(2.8, 3.6), Math.round(tx) % 2 ? '#4f8a3a' : '#5f9a45', 0]); }
  for (const zz of [M[3] + 14, M[3] + 34, M[3] + 54, M[3] + 74]) { const tx = xe(zz) - 14; if (tx > xa1 + 20 && zz < ES[1] - 20) ARBOLES.push([tx, zz, entre(7, 10), 3.2, '#5f9a45', 0], [tx - 26, zz + 6, entre(7, 9), 3, '#4f8a3a', 0]); }
  // ---- Museo de Arte e Historia de Guanajuato (MAHG): cuerpo largo de norte a sur, fachada y pórtico hacia la Calzada de las Artes (poniente) ----
  { const F = marco(fx, mz + 28, -Math.PI / 2);
    HITOS.push({ n: 'Museo MAHG · Forum Cultural', x: fx + 26, z: mz, h: 40, ico: 'M', col: '#7a5ea8' });
    F.col(-28, -30, 52, 26); for (const lx of [-66, -40, -14, 12]) F.luz(lx, 9, 4);
    { const p = F.P(-28, 26); placaHito('MUSEO DE ARTE E HISTORIA DE GUANAJUATO', p[0], p[1], -Math.PI / 2, 13); }
    if (!impostor('mahg', 34, fx + 26, 0, mz, -Math.PI / 2, { perfilNec: true })) {
      F.caja(-28, 0, -30, 104, 16, 52, P1); F.caja(-28, 16, -30, 105, .8, 53, P2);
      F.caja(-52, 16.8, -34, 40, 6, 36, P2); F.caja(-4, 16.8, -40, 30, 9, 24, P1);
      F.caja(-28, 0, -3.6, 70, 13, .8, VID);                                                            // vestíbulo acristalado
      for (let k = -8; k <= 8; k++) F.caja(-28 + k * 4.1, 0, -3.1, .25, 13, .3, P2);
      F.caja(-28, 15, 4, 84, 1.3, 18, P1);                                                              // losa del pórtico
      for (let k = -5; k <= 5; k++) { F.geo(new THREE.CylinderGeometry(.42, .42, 15, 8), -28 + k * 7.6, 7.5, 11, P2); F.col(-28 + k * 7.6, 11, .5, .5); }
      for (const lx of [-74, 18]) F.caja(lx, 0, -3, 10, 16, 2, P2);
      F.placa('MUSEO DE ARTE E HISTORIA DE GUANAJUATO', 40, 2, -28, 15.65, 13.05, { fondo: '#e4dccd', color: '#5a4a3a', borde: false });
      for (const lx of [-96, -90, -84]) F.geo(new THREE.CylinderGeometry(.08, .1, 11, 5), lx, 5.5, 22, col3('#cfcfcf'));
    } }
  // ---- Biblioteca Central Estatal (al poniente del andador), de frente a la Calzada de los Héroes ----
  { const F = marco((B[0] + B[2]) / 2, B[1] + 6, Math.PI); F.col(0, -14, 26, 14);
    F.caja(0, 0, -14, 52, 12, 28, P1); F.caja(0, 12, -14, 53, .7, 29, P2); F.caja(0, 0, .2, 40, 9, .5, VID); for (let k = -4; k <= 4; k++) F.caja(k * 4.8, 0, .5, .3, 12, .4, P2);
    F.placa('BIBLIOTECA CENTRAL ESTATAL', 26, 1.6, 0, 10.4, .8, { fondo: '#e4dccd', color: '#5a4a3a', borde: false }); F.luz(0, 8, 3); }
  // ---- Teatro del Bicentenario (al fondo): caja escénica alta en rojo óxido, vestíbulo de vidrio hacia el espejo de agua (oriente) ----
  { const tx = ES[0] - 8, tz = (ES[1] + ES[3]) / 2 + 8, F = marco(tx, tz, Math.PI / 2);
    HITOS.push({ n: 'Teatro del Bicentenario', x: tx - 26, z: tz, h: 40, ico: '♪', col: '#9a3b2e' });
    F.col(0, -34, 26, 26); F.luz(0, 30, -8); F.luz(0, 10, 2); F.luz(-14, 8, 2); F.luz(14, 8, 2);
    F.caja(0, 0, -34, 52, 20, 52, P1); F.caja(0, 20, -40, 30, 14, 30, ROJ); F.caja(0, 34, -40, 31, .6, 31, O); F.caja(0, 20, -34, 53, .7, 53, P2);
    F.caja(0, 0, -7.4, 40, 14, .8, VID); for (let k = -4; k <= 4; k++) F.caja(k * 4.6, 0, -6.9, .25, 14, .3, P2);
    F.caja(0, 14, -4, 46, 1, 9, P1); for (const lx of [-20, 20]) { F.caja(lx, 0, -1, 1, 14, 1, P2); F.col(lx, -1, .6, .6); }
    F.placa('TEATRO DEL BICENTENARIO', 26, 1.8, 0, 16.4, .55, { fondo: '#9a3b2e', color: '#ffffff', borde: false });
    { const p = F.P(-37, 4); placaHito('TEATRO DEL BICENTENARIO', p[0], p[1], Math.PI / 2, 9); } }
  // ---- espejo de agua largo (entre el teatro y Vasco de Quiroga) ----
  { const ax = (ES[0] + ES[2]) / 2, az = (ES[1] + ES[3]) / 2, w = 24, l = 80, g = DEC.vc;
    g.caja(ax, 0, az, w + 2, .4, l + 2, 0, P2); g.caja(ax, 0, az, w, .46, l, 0, col3('#4f93b0'));
    colAgrega({ x: ax, z: az, hx: w / 2 + 1, hz: l / 2 + 1, a: 0 }); for (const dz of [-26, 0, 26]) LUCES_HITO.push([ax, 1.2, az + dz]); }
}
// ---------- Restaurantes argentinos de la Calzada (mapa de Jorge): El Gaucho Tradicional Calzada, pasando el Malecón, y La Estancia Argentina,
//            entre la Calzada y López Mateos, frente a la Zona Piel ----------
function restaurantesCalzada() {
  const parrilla = (x, z, ang, w, d, nombre, fondo, color, libre = 2) => {
    const F = marco(x, z, ang), MUR = col3('#f1e9da'), TEJ = col3('#9c4630'), MAD = col3('#4a2c1a'), CAN = col3(CANTERA2);
    F.reserva(-w / 2 - 2, -d - libre, w / 2 + 2, 4); F.col(0, -d / 2, w / 2, d / 2);
    F.caja(0, 0, -d / 2, w, 6.4, d, MUR); F.caja(0, 0, .1, w + .4, .7, .3, CAN); F.caja(0, 6.4, -d / 2, w + 1.2, .5, d + 1.2, TEJ); F.caja(0, 6.9, -d / 2, w - 4, 1.6, d - 4, MUR); F.caja(0, 8.5, -d / 2, w - 3, .4, d - 3, TEJ);
    F.caja(0, 3.4, 2.2, w * .7, .25, 4.2, TEJ); for (const s of [-1, 1]) for (const q of [.34, .12]) F.caja(s * w * q, 0, 4, .25, 3.4, .25, MAD);   // terraza con pérgola
    F.geo(geoArco(2.6, 4.4, .2), 0, 0, .05, MAD); for (const s of [-1, 1]) { F.caja(s * w * .3, 1.4, .05, 3.2, 3, .15, col3('#2f3f4a')); F.luz(s * 3, 3.6, 1); }
    for (const a of [0, Math.PI]) { const p = F.P(0, a ? -d - .15 : .35); letrero(nombre, Math.min(w - 2, 16), 1.6, p[0], a ? 5 : 7.75, p[1], ang + a, { fondo, color, fuente: 'Georgia, serif' }, false); }
  };
  // los dos están del lado norte de la Calzada (hacia López Mateos), donde los marca OpenStreetMap
  const CZ = caminoPorNombre('Calzada de los Héroes'), U = TRAZO.lugares, g = frenteA(CZ, U.gaucho.c, 27), e = frenteA(CZ, U.estancia.c, 27);
  parrilla(g.x, g.z, g.ang, 26, 16, 'EL GAUCHO TRADICIONAL · CALZADA', '#16130f', '#f2c14e');   // pasando el Malecón, a un paso del Puente del Amor
  parrilla(e.x, e.z, e.ang, 28, 18, 'LA ESTANCIA ARGENTINA', '#6b1d14', '#fff1d0', 16);          // entre la Calzada y López Mateos; sin nada atrás: su otro letrero se lee desde el boulevard
  HITOS.push({ n: 'El Gaucho Tradicional', x: g.x, z: g.z, h: 12, ico: '♨', col: '#8a5a1e' }, { n: 'La Estancia Argentina', x: e.x, z: e.z, h: 12, ico: '♨', col: '#8b2e1e' });
}

// ---------- Parque Explora (Centro de Ciencias): domo blanco IMAX, pabellones de colores y torre ----------
function explora(x, z, ang = -Math.PI / 2) { // ang = hacia dónde mira la entrada (hacia el Boulevard Paseo de los Niños)
  const F = marco(x, z, ang), B = col3('#f1f0ea'), G = col3('#c9cdd0');
  F.reserva(-70, -120, 70, 60);
  HITOS.push({ n: 'Parque Explora', x, z, h: 44, ico: 'E', col: '#1f8fd0' });
  F.col(0, -40, 46, 22); { const p = F.P(-44, -70); colAgrega({ x: p[0], z: p[1], r: 17 }); }
  F.luz(0, 12, 2); F.luz(-44, 20, -70); F.luz(40, 36, -8); F.luz(-20, 9, 2); F.luz(20, 9, 2);
  { const p = F.P(0, 44); placaHito('PARQUE EXPLORA · CENTRO DE CIENCIAS', p[0], p[1], ang, 12); }
  if (impostor('explora', 34, x, 0, z, ang, { perfilNec: true })) return;
  const cols = ['#f2b705', '#1f8fd0', '#d7263d', '#6a4c93', '#2a9d8f'];
  { const q = [F.P(-58, 0), F.P(58, 0), F.P(58, 62), F.P(-58, 62)].map(v => [v[0], .05, v[1]]); DEC.vc2.quad(q[0], q[1], q[2], q[3], undefined, col3('#d9d4c8'));   // explanada hasta el Boulevard Paseo de los Niños
    for (let k = -2; k <= 2; k++) for (const lz of [20, 48]) { if (k === 0) continue; const t = F.P(k * 20, lz); ARBOLES.push([t[0], t[1], 7, 3, k % 2 ? '#5b8a3a' : '#8e6bc7', 0]); } }
  F.caja(0, 0, -40, 92, 10, 44, B); F.caja(0, 10, -40, 93, .6, 45, G);
  [[-34, 14, 18], [-12, 18, 20], [12, 13, 18], [34, 16, 20]].forEach(([lx, h, w], k) => { F.caja(lx, 0, -20, w, h, 16, col3(cols[k])); F.caja(lx, h, -20, w + .6, .5, 16.6, G); F.caja(lx, 3, -11.9, w - 5, h - 7, .2, col3('#27465c')); });
  F.caja(0, 0, -9, 26, 7, 10, col3('#27465c')); F.caja(0, 7, -7, 32, .8, 16, col3(cols[4]));        // acceso de vidrio con marquesina
  for (const lx of [-14, 14]) F.geo(new THREE.CylinderGeometry(.35, .35, 7, 6), lx, 3.5, .5, G);
  F.placa('EXPLORA', 22, 3.6, 0, 9.8, 1.1, { fondo: '#1f8fd0', color: '#ffffff', borde: false });
  // domo IMAX
  F.geo(new THREE.CylinderGeometry(16, 16, 5, LIG ? 14 : 20), -44, 2.5, -70, B);
  F.geo(new THREE.SphereGeometry(16, LIG ? 14 : 20, LIG ? 5 : 7, 0, Math.PI * 2, 0, Math.PI / 2), -44, 5, -70, B);
  F.geo(new THREE.TorusGeometry(16.1, .3, 4, LIG ? 14 : 20), -44, 5, -70, col3(cols[1]), 0, 1, 1, 1, Math.PI / 2);
  // torre con esfera (átomo)
  F.caja(40, 0, -8, 2.2, 30, 2.2, G); F.geo(new THREE.SphereGeometry(3.2, 10, 7), 40, 33, -8, col3(cols[2]));
  F.geo(new THREE.TorusGeometry(4.6, .16, 4, 16), 40, 33, -8, col3(cols[0]), 0, 1, 1, 1, Math.PI / 2.6); F.geo(new THREE.TorusGeometry(4.6, .16, 4, 16), 40, 33, -8, col3(cols[1]), 0, 1, 1, 1, Math.PI / 2, .8);
  { const p = F.P(40, -8); colAgrega({ x: p[0], z: p[1], r: 1.6 }); }
}

// ---------- extras de monumentos que ya existían: arcada del Palacio, estadio, letreros y luces ----------
function palacioExtras() {   // (dentro del marco local de la Plaza Principal)
  // Palacio Municipal: portal de arcos de cantera en las dos alas de la planta baja y balaustrada en la azotea
  { const F = marco(0, -58, 0), C = col3(CANTERA), C2 = col3(CANTERA2), C3 = col3('#e3c3ae');
    for (const s of [-1, 1]) {
      for (let k = 0; k < 6; k++) { const lx = s * (14 + k * 5); F.caja(lx, 0, 2.6, .9, 5.4, .9, C3); F.col(lx, 2.6, .5, .5); }
      F.caja(s * 26.5, 5.4, 1.5, 27, 1.5, 3.4, C2); F.caja(s * 26.5, 6.9, 1.6, 27.6, .35, 3.8, C);
      for (let k = 0; k < 7; k++) F.caja(s * (14 + k * 4.2), 17.8, -.4, .45, 1.2, .45, C3); F.caja(s * 26.5, 19, -.4, 27, .25, .6, C2);
      F.luz(s * 26, 8, 4); F.luz(s * 12, 8, 4);
    }
    F.luz(0, 27, 1); placaHito('PALACIO MUNICIPAL DE LEÓN', -30, -40.5, 0, 9);
    HITOS.push({ n: 'Palacio Municipal', x: 0, z: -96, h: 40, ico: '⌂', col: '#a8553a' }); }
}
function hitosExtras() {
  HITOS.push({ n: 'Zona Piel', x: 1425, z: 790, h: 34, ico: 'Z', col: '#6b3a1a' });
  const U = TRAZO.lugares;
  HITOS.push({ n: 'Estadio León', x: U.estadio.c[0], z: U.estadio.c[1], h: 62, ico: '●', col: '#1f7a3f' });
  HITOS.push({ n: 'Feria de León', x: U.feriaJuegos.c[0] + 55, z: U.feriaJuegos.c[1] + 10, h: 76, ico: 'F', col: '#e63946' });
  HITOS.push({ n: 'Poliforum León', x: U.poliforum.c[0], z: U.poliforum.c[1] + 40, h: 40, ico: 'P', col: '#1d3557' });
  HITOS.push({ n: 'Vía Alta', x: oX(4470), z: oZ(850), h: 74, ico: 'V', col: '#2d2f33' });
  HITOS.push({ n: 'Puerta del Milenio', x: oX(5190), z: oZ(945), h: 58, ico: '▲', col: '#8a8f94' });
  HITOS.push({ n: 'Ovni de agua', x: GLO.x, z: GLO.z, h: 46, ico: 'O', col: '#2f6b3a' });
  LUCES_HITO.push([oX(5190), 36, oZ(945)], [oX(5190), 14, oZ(962)], [GLO.x, 34, GLO.z], [U.feria.c[0], 16, U.feria.c[1]], [1425, 12, 790]);
}

// ============================================================
//  GUÍAS: etiqueta flotante sobre cada hito. Se ve desde cualquier distancia (sin niebla); si el hito queda más lejos
//  que la distancia de dibujo, la etiqueta se acerca sobre la misma línea de vista. Todas van en UNA sola malla.
// ============================================================
const GUIAS = { m: null };
function creaGuias() {
  const n = HITOS.length, cols = 4, fil = Math.ceil(n / cols), cw = 512, ch = 128;
  const cv = lienzo(cols * cw, fil * ch, (x) => {
    HITOS.forEach((h, i) => {
      const X = (i % cols) * cw, Y = Math.floor(i / cols) * ch;
      x.fillStyle = 'rgba(14,22,30,.86)'; const r = 26; x.beginPath(); x.moveTo(X + 8 + r, Y + 8); x.arcTo(X + cw - 8, Y + 8, X + cw - 8, Y + 92, r); x.arcTo(X + cw - 8, Y + 92, X + 8, Y + 92, r); x.arcTo(X + 8, Y + 92, X + 8, Y + 8, r); x.arcTo(X + 8, Y + 8, X + cw - 8, Y + 8, r); x.fill();
      x.strokeStyle = h.col || '#fff'; x.lineWidth = 6; x.stroke();
      x.fillStyle = 'rgba(14,22,30,.86)'; x.beginPath(); x.moveTo(X + cw / 2 - 20, Y + 92); x.lineTo(X + cw / 2, Y + 124); x.lineTo(X + cw / 2 + 20, Y + 92); x.fill();
      x.fillStyle = h.col || '#e63946'; x.beginPath(); x.arc(X + 54, Y + 50, 30, 0, 7); x.fill();
      x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = 'bold 34px Arial'; x.fillText(h.ico || '★', X + 54, Y + 52);
      let fs = 40; x.font = `bold ${fs}px Segoe UI, Arial`; while (x.measureText(h.n).width > cw - 120 && fs > 16) { fs -= 2; x.font = `bold ${fs}px Segoe UI, Arial`; }
      x.textAlign = 'left'; x.fillText(h.n, X + 96, Y + 52);
    });
  });
  const t = new THREE.CanvasTexture(cv); t.anisotropy = LIG ? 1 : 4;
  const g = new THREE.BufferGeometry(), uv = new Float32Array(n * 8), idx = [];
  HITOS.forEach((h, i) => { const u0 = (i % cols) / cols, u1 = u0 + 1 / cols, v1 = 1 - Math.floor(i / cols) / fil, v0 = v1 - 1 / fil; uv.set([u0, v0, u1, v0, u1, v1, u0, v1], i * 8); idx.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3); });
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 12), 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setIndex(idx);
  const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, fog: false, side: THREE.DoubleSide }));
  m.frustumCulled = false; m.renderOrder = 6; m.name = 'guias'; scene.add(m); GUIAS.m = m; GUIAS.orden = HITOS.map((h, i) => i);
}
function actualizaGuias(cam) {
  const m = GUIAS.m; if (!m) return;
  const p = m.geometry.attributes.position.array, cx = cam.position.x, cy = cam.position.y, cz = cam.position.z, e = cam.matrixWorld.elements;
  let rx = e[0], rz = e[2]; const rl = Math.hypot(rx, rz) || 1; rx /= rl; rz /= rl;
  const DM = VISTA * .82, puestos = [];
  for (const i of GUIAS.orden) HITOS[i]._d = Math.hypot(HITOS[i].x - cx, HITOS[i].z - cz);
  GUIAS.orden.sort((a, b) => HITOS[a]._d - HITOS[b]._d);
  for (const i of GUIAS.orden) {
    const h = HITOS[i], d = h._d, o = i * 12;
    if (d < 130 || d > 6000 || puestos.length >= (LIG ? 6 : 8)) { for (let k = 0; k < 12; k++) p[o + k] = 0; continue; }   // sólo las más cercanas, para no llenar la pantalla
    const k = d > DM ? DM / d : 1, dd = d * k, w = clamp(dd * .15, 16, 700), al = w / 4;
    const rumbo = Math.atan2(h.x - cx, h.z - cz), altA = al / dd;
    // elevación (tangente) del centro de la etiqueta; si otra ya puesta queda en la misma dirección y altura, ésta se sube encima
    let el = (h.h + 6 - cy) / d + altA * .5, movio = true;
    while (movio) { movio = false; for (const q of puestos) { let dr = Math.abs(rumbo - q.r); if (dr > Math.PI) dr = Math.PI * 2 - dr; if (dr < .19 && Math.abs(el - q.e) < (altA + q.a) * .56) { el = q.e + (altA + q.a) * .58; movio = true; } } }
    puestos.push({ r: rumbo, e: el, a: altA });
    const px = cx + (h.x - cx) * k, pz = cz + (h.z - cz) * k, py = cy + el * dd;
    p[o] = px - rx * w / 2; p[o + 1] = py - al / 2; p[o + 2] = pz - rz * w / 2;
    p[o + 3] = px + rx * w / 2; p[o + 4] = py - al / 2; p[o + 5] = pz + rz * w / 2;
    p[o + 6] = px + rx * w / 2; p[o + 7] = py + al / 2; p[o + 8] = pz + rz * w / 2;
    p[o + 9] = px - rx * w / 2; p[o + 10] = py + al / 2; p[o + 11] = pz - rz * w / 2;
  }
  m.geometry.attributes.position.needsUpdate = true;
}

// ============================================================
//  ESTATUAS DE HÉROES de la Calzada (bronce sobre pedestal de cantera). Varias poses para que no se vean iguales.
// ============================================================
function estatuaHeroe(x, z, ang, v) {
  const F = marco(x, z, ang), C = col3(CANTERA), C2 = col3(CANTERA2), B = col3('#5d4a2e'), B2 = col3('#3f3220'), PL = col3('#8a6d3b');
  colAgrega({ x, z, r: 1.15 });
  // pedestal: zócalo, dado con placa de bronce, cornisa
  F.caja(0, 0, 0, 2.1, .45, 2.1, C2); F.caja(0, .45, 0, 1.7, .25, 1.7, C);
  F.caja(0, .7, 0, 1.35, 2.1, 1.35, C); F.caja(0, 1.35, .69, .8, .55, .03, PL);
  F.caja(0, 2.8, 0, 1.7, .22, 1.7, C2); F.caja(0, 3.02, 0, 1.4, .18, 1.4, C);
  const y = 3.2, cil = (r0, r1, h) => new THREE.CylinderGeometry(r0, r1, h, 7);
  // piernas, levita, torso, cabeza
  for (const s of [-1, 1]) { F.caja(s * .14, y, s * .05 * (v % 2 ? 1 : -1), .2, .9, .24, B); F.caja(s * .14, y, .06, .22, .1, .34, B2); }
  F.geo(cil(.3, .44, 1.05), 0, y + 1.2, 0, B);                       // faldón de la levita
  F.geo(cil(.33, .3, .7), 0, y + 1.95, 0, B);                        // torso
  F.caja(0, y + 2.25, 0, .82, .14, .36, B);                          // hombros
  F.geo(cil(.09, .11, .16), 0, y + 2.38, 0, B);                      // cuello
  F.geo(new THREE.SphereGeometry(.17, 8, 6), 0, y + 2.62, .01, B);   // cabeza
  if (v % 4 === 1) F.geo(cil(.22, .22, .05), 0, y + 2.77, 0, B2), F.geo(cil(.12, .13, .2), 0, y + 2.88, 0, B2);   // sombrero
  if (v % 4 === 3) F.caja(-.05, y + 2.15, -.2, .9, .9, .05, B2, .2);   // capa
  const brazo = (s, rx, rz, lz = 0) => F.geo(cil(.07, .08, .75), s * .43, y + 1.95, lz, B, 0, 1, 1, 1, rx, rz);
  switch (v % 4) {
    case 0: // brazo derecho en alto con la espada
      brazo(1, 0, .35); F.geo(cil(.07, .08, .75), .55, y + 2.55, 0, B, 0, 1, 1, 1, 0, -.25);
      F.geo(cil(.025, .035, 1.2), .66, y + 3.4, 0, B2, 0, 1, 1, 1, 0, -.2); brazo(-1, 0, -.12); break;
    case 1: // mano al pecho
      brazo(-1, 0, -.12); F.geo(cil(.07, .08, .6), .2, y + 2, .22, B, 0, 1, 1, 1, 1.2, .8); break;
    case 2: // libro / constitución en la mano
      brazo(1, -.5, .05, .12); brazo(-1, 0, -.12); F.caja(.42, y + 1.62, .42, .32, .42, .08, B2, -.3); break;
    default: // con la bandera
      brazo(1, -.2, .2); brazo(-1, 0, -.12); F.geo(cil(.03, .03, 3.2), .6, y + 1.6, .1, B2);
      F.caja(.6, y + 2.7, .38, .04, .5, .6, B2, Math.PI / 2);
  }
}

// ============================================================
//  PANTEÓN TAURINO (restaurante-bar) sobre la Calzada de los Héroes, junto al Arco, con un jardín al lado
//  (mapa de Jorge: lado sur de la Calzada, entre el Arco y el Malecón; en el juego = poniente de la Calzada).
// ============================================================
function panteonTaurino() {
  const xf = -22.6, zc = 743, F = marco(xf, zc, Math.PI / 2);   // fachada hacia la Calzada (oriente)
  const MUR = col3('#b8553a'), MUR2 = col3('#9c4630'), CAN = col3(CANTERA), CAN2 = col3(CANTERA2), MAD = col3('#4a2c1a'), HIE = col3('#222'), BL = col3('#efe6d6');
  F.reserva(-16, -22, 16, 0.5); F.col(0, -11, 15, 11);
  F.caja(0, 0, -11, 30, 7.5, 22, MUR2);                                 // cuerpo de la casona
  F.caja(0, 0, -.5, 30.4, 7.6, 1, MUR);                                 // fachada
  F.caja(0, 0, 0, 30.6, .6, .3, CAN2); F.caja(0, 7.6, -.4, 31, .5, 1.3, CAN); F.caja(0, 8.1, -.6, 30, .6, .6, CAN2);   // zócalo y cornisa
  for (let k = -3; k <= 3; k++) {                                       // pretil con remates
    F.caja(k * 4.6, 8.7, -.6, .5, .9, .5, CAN);
    F.geo(new THREE.SphereGeometry(.28, 6, 4), k * 4.6, 9.8, -.6, CAN);
  }
  for (const k of [-2, -1, 1, 2]) {                                     // ventanas con marco de cantera, rejas y balcón
    const lx = k * 6.4;
    F.caja(lx, 1.5, .05, 2.6, 4.4, .25, CAN); F.caja(lx, 1.8, .12, 1.8, 3.6, .1, MAD);
    for (let r = -2; r <= 2; r++) F.caja(lx + r * .38, 1.8, .22, .06, 3.6, .06, HIE);
    F.caja(lx, 6, .1, 2.8, .5, .4, CAN);
  }
  F.caja(0, 0, .05, 4.4, 6.4, .3, CAN);                                 // portón central con arco
  F.geo(geoArco(3.2, 5.6, .2), 0, 0, .22, MAD);
  F.caja(0, 6.5, .1, 6.6, 1.1, .2, col3('#1f1a16'));
  F.placa('PANTEÓN TAURINO', 6.4, 1, 0, 7.05, .25, { fondo: '#1f1a16', color: '#e9c46a', borde: false, fuente: 'Georgia, serif' });
  // cráneo de toro (emblema) sobre el portón
  F.geo(new THREE.SphereGeometry(.45, 8, 6), 0, 5.6, .4, BL, 0, 1, 1.25, .6);
  for (const s of [-1, 1]) F.geo(new THREE.ConeGeometry(.12, 1.1, 6), s * .75, 5.95, .4, BL, 0, 1, 1, 1, 0, -s * 1.1);
  for (const s of [-1, 1]) { F.caja(s * 3.2, 2.6, .5, .22, .6, .22, HIE); F.luz(s * 3.2, 3.3, .7); F.geo(new THREE.SphereGeometry(.2, 6, 4), s * 3.2, 3.35, .6, col3('#ffd58a')); }   // faroles
  for (const s of [-1, 1]) for (const lx of [s * 9.6, s * 12.8]) F.geo(new THREE.CylinderGeometry(.45, .35, .7, 8), lx, 0, 1.2, col3('#a0522d'));   // macetas
  HITOS.push({ n: 'Panteón Taurino', x: xf - 11, z: zc, h: 14, ico: '♞', col: '#8b2e1e' });
  // ---- jardín junto al Arco (entre el Arco, la Calzada, la Calle Juan Valle y el restaurante) ----
  const zj0 = 686, zj1 = 728, xa = -23.6;
  reserva(-53, zj0, xa, zj1);
  DEC.vc2.quad([-31, .06, zj0], [xa, .06, zj0], [xa, .06, zj1], [-53, .06, zj1], undefined, col3('#5f8f3e'));
  const G = DEC.vc, cx = -32, cz = 712;
  G.caja(xa - .2, 0, (zj0 + zj1) / 2, .4, .35, zj1 - zj0, 0, CAN2); G.caja(-38.3, 0, zj1 - .2, 29.4, .35, .4, 0, CAN2);   // guarnición
  G.agregaGeom(new THREE.CylinderGeometry(2.2, 2.4, .6, 16), mat4(cx, .06, cz), CAN2);   // fuente
  G.agregaGeom(new THREE.CircleGeometry(1.9, 16), mat4(cx, .67, cz, 0, 1, 1, 1, -Math.PI / 2), col3('#4f9bbd'));
  G.agregaGeom(new THREE.CylinderGeometry(.25, .35, 1.6, 8), mat4(cx, .6, cz), CAN);
  colAgrega({ x: cx, z: cz, r: 2.4 });
  for (const [bx, bz, a] of [[cx, cz - 4.2, 0], [cx, cz + 4.2, 0], [cx - 4.2, cz, Math.PI / 2], [cx + 4.2, cz, Math.PI / 2]]) G.caja(bx, 0, bz, 1.8, .45, .6, a, col3('#6b4a2b'));   // bancas
  for (const [tx, tz] of [[-27, 692], [-27, 704], [-27, 722], [-38, 722], [-47, 724], [-36, 706]]) if (!sobreCamino(tx, tz, 2)) ARBOLES.push([tx, tz, entre(6, 8), entre(2.4, 3), tz % 2 ? '#4f8a3a' : '#8e6bc7', 1]);
}

// ============================================================
//  LEÓN DEL ARCO DE LA CALZADA: el símbolo de León. Bronce con brillo, melena de mechones, cabeza con hocico, orejas y
//  quijada, patas articuladas (paso de marcha con la mano derecha al frente), cola curva con borla. Frente local = +z.
// ============================================================
function leonArco(x, y, z, ang, esc) {
  const enMarco = MARCO.on; MARCO.on = false;   // la malla del león se arma en sus propias coordenadas; el marco local sólo la coloca
  const G = new Geo(), B = col3('#9a7238'), B2 = col3('#7a5626'), B3 = col3('#b88a46'), OS = col3('#4a3418');
  const esf = (n = 12, m = 9) => new THREE.SphereGeometry(1, n, m), cil = (r0, r1, n = 8) => new THREE.CylinderGeometry(r0, r1, 1, n);
  const add = (geo, lx, ly, lz, sx, sy, sz, col = B, rx = 0, ry = 0, rz = 0) => G.agregaGeom(geo, mat4(lx, ly, lz, ry, sx, sy, sz, rx, rz), col);
  const Y = new THREE.Vector3(0, 1, 0);
  const orienta = (geo, c, d, sx, L, col) => { const q = new THREE.Quaternion().setFromUnitVectors(Y, d.clone().normalize()); G.agregaGeom(geo, new THREE.Matrix4().compose(c, q, new THREE.Vector3(sx, L, sx)), col); };
  const seg = (p0, p1, r0, r1, col = B) => { const a = new THREE.Vector3(...p0), b = new THREE.Vector3(...p1), d = b.clone().sub(a); orienta(cil(r1, r0), a.clone().add(b).multiplyScalar(.5), d, 1, d.length(), col); };
  const cono = (p, dir, r, L, col) => { const d = new THREE.Vector3(...dir).normalize(); orienta(new THREE.ConeGeometry(r, 1, 5), new THREE.Vector3(...p).addScaledVector(d, L / 2), d, 1, L, col); };
  // cuerpo: lomo, pecho, vientre recogido, ancas
  add(esf(), 0, 1.06, -.05, .4, .4, .92);
  add(esf(), 0, 1.13, .52, .47, .55, .5);
  add(esf(), 0, .9, -.1, .3, .2, .6, B2);
  for (const s of [-1, 1]) add(esf(), s * .19, 1.02, -.66, .27, .4, .36);
  // melena: base + 3 coronas de mechones que se abren hacia atrás
  add(esf(), 0, 1.47, .84, .56, .62, .46, B2);
  for (let r = 0; r < 3; r++) for (let k = 0; k < 18; k++) {
    const a = k / 18 * Math.PI * 2 + r * .17, rr = .36 + r * .08, L = .38 - r * .06;
    const d = new THREE.Vector3(Math.cos(a), Math.sin(a) * 1.05, -1.1 - r * .3).normalize();   // mechón (gota redonda) que se peina hacia atrás
    orienta(esf(7, 5), new THREE.Vector3(Math.cos(a) * rr, 1.47 + Math.sin(a) * rr * 1.08, .92 - r * .2).addScaledVector(d, L * .35), d, .13 - r * .015, L * .55, r === 1 ? B3 : B2);
  }
  for (let k = 0; k < 10; k++) { const a = k / 10 * Math.PI * 2; add(esf(6, 4), Math.cos(a) * .3, 1.47 + Math.sin(a) * .34, 1.1, .14, .14, .1, B2); }   // rizos alrededor de la cara
  // cabeza
  add(esf(), 0, 1.56, 1.17, .27, .29, .28);
  add(esf(), 0, 1.66, 1.24, .22, .1, .2, B3);                 // frente / ceño
  add(esf(), 0, 1.45, 1.4, .17, .14, .21);                     // hocico
  add(esf(8, 6), 0, 1.51, 1.58, .07, .05, .05, OS);           // nariz
  add(esf(), 0, 1.33, 1.34, .14, .06, .17, B2);                // quijada
  for (const s of [-1, 1]) {
    add(esf(6, 4), s * .1, 1.6, 1.4, .05, .035, .03, OS);     // ojos
    add(esf(8, 6), s * .09, 1.44, 1.48, .09, .07, .08, B3);   // bigoteras
    cono([s * .17, 1.76, 1.08], [s * .5, 1, -.1], .08, .16, B2);   // orejas
  }
  // patas: [x, z del hombro, ángulo de avance del brazo, ángulo del antebrazo]
  for (const [lx, lz, a1, a2, del] of [[.2, .58, -.55, .35, 1], [-.2, .58, .12, -.05, 1], [.18, -.66, .2, -.35, 0], [-.18, -.66, -.25, -.15, 0]]) {
    const y0 = del ? .98 : .95, L1 = del ? .5 : .52, L2 = .42;
    const kz = lz - Math.sin(a1) * L1, ky = y0 - Math.cos(a1) * L1;                       // codo / corvejón (a1 < 0: hacia adelante)
    const fz = kz - Math.sin(a2) * L2, fy = Math.max(.1, ky - Math.cos(a2) * L2);
    seg([lx, y0, lz], [lx, ky, kz], .15, .11); seg([lx, ky, kz], [lx, fy, fz], .1, .085);
    add(esf(8, 6), lx, ky, kz, .12, .12, .12);
    add(esf(8, 6), lx, fy - .03, fz + .06, .12, .07, .17, B2);                               // garra
  }
  // cola: baja desde el anca y remata curvándose hacia arriba, con borla
  let pt = [0, 1.12, -1.0], a = -.75;
  for (let k = 0; k < 9; k++) { const L = .17, q = [0, pt[1] + Math.sin(a) * L, pt[2] - Math.cos(a) * L]; seg(pt, q, .05 - k * .003, .047 - k * .003); pt = q; a += .25; }
  add(esf(8, 6), pt[0], pt[1], pt[2], .1, .15, .1, B2);
  const m = G.malla(new THREE.MeshPhongMaterial({ vertexColors: true, shininess: 55, specular: 0x7a5a2a }), 'leon-arco');
  m.position.set(x, y, z); m.rotation.y = ang; m.scale.setScalar(esc); m.userData.mundo = false; scene.add(m);
  MARCO.on = enMarco;
  return m;
}
