'use strict';
// ============================================================
//  TEMPLO EXPIATORIO DEL SAGRADO CORAZÓN DE JESÚS (la joya del juego, junto con el ovni) y PLAZA EXPIATORIO
//  Mapa de Jorge y extracto de OpenStreetMap (10-dic): el templo está sobre la Calle Madero, entre Calle Gral. I. Zaragoza y
//  Calle 13 de Septiembre. Según el contorno real (OSM), el frente ancho de las dos torres da a Madero, la nave corre perpendicular
//  a Madero hacia el norte y el ábside y las Criptas quedan atrás; la Plaza Expiatorio es la explanada del costado poniente,
//  entre Zaragoza y el templo. En el juego (Centro girado: oriente real = +z, norte real = +x): fachada hacia -x (Madero),
//  nave hacia +x, plaza del lado -z. Para girarlo basta cambiar EXP.ang (0 = mira a +z, PI = a -z, -PI/2 = a -x).
//  Todo el templo va en 2 mallas de cantera (cuerpo + detalle fino, que se apaga de lejos) y 1 de vitrales que brillan de noche.
//  Con arte templo-expiatorio-frente/-3-4/-perfil/-3-4-atras/-atras se cambia por el impostor de imágenes.
// ============================================================
const EXP = { x: 11, z: 509, ang: -Math.PI / 2, zZar: 434, z13: 546, largo: 66 };

function ojivaShape(w, h) {   // arco apuntado (ojival) equilátero: ancho w, altura total h
  const sh = new THREE.Shape(), hs = Math.max(.05, h - w * .866);
  sh.moveTo(-w / 2, 0); sh.lineTo(w / 2, 0); sh.lineTo(w / 2, hs);
  sh.absarc(-w / 2, hs, w, 0, Math.PI / 3, false); sh.absarc(w / 2, hs, w, Math.PI * 2 / 3, Math.PI, false);
  sh.closePath(); return sh;
}
// atlas de vitrales (con transparencia fuera del arco): A y B lancetas de colores, R rosetón, K reloj, L vano con persianas del campanario
const VIT = { A: [0, 0, 128, 512], B: [128, 0, 128, 512], R: [256, 0, 256, 256], L: [256, 256, 128, 256], K: [384, 256, 128, 128] };
function texVitrales() {
  const cv = lienzo(512, 512, (x) => {
    const r = rng(7741), pal = [['#1d4fa8', '#2f7fd6', '#b3202a', '#e0a526', '#2d7d46', '#7a3da8', '#e8e2c8'], ['#b3202a', '#e0a526', '#f0c84a', '#1d4fa8', '#d8622a', '#7a3da8', '#f3ead0']];
    const arco = (X, Y, w, h) => { const hs = h - w * .866; x.beginPath(); x.moveTo(X, Y + h); x.lineTo(X, Y + h - hs); x.arc(X + w, Y + h - hs, w, Math.PI, Math.PI * 4 / 3); x.arc(X, Y + h - hs, w, -Math.PI / 3, 0); x.lineTo(X + w, Y + h); x.closePath(); };
    [VIT.A, VIT.B].forEach(([X, Y, W, H], n) => {
      x.save(); arco(X + 4, Y + 4, W - 8, H - 8); x.fillStyle = '#b9b3a6'; x.fill(); x.clip();
      for (const sx of [0, 1]) {                      // dos lancetas gemelas
        const lx = X + 12 + sx * 55, lw = 49, top = Y + 150;
        x.save(); arco(lx, top, lw, H - 162); x.clip();
        for (let j = 0; j < 22; j++) for (let i = 0; i < 3; i++) { x.fillStyle = pal[n][Math.floor(r() * 7)]; x.fillRect(lx + i * lw / 3, top + j * 16, lw / 3, 16); }
        x.fillStyle = pal[n][n ? 2 : 6]; x.beginPath(); x.ellipse(lx + lw / 2, top + 150, 12, 38, 0, 0, 7); x.fill();   // figura al centro
        x.strokeStyle = '#17131c'; x.lineWidth = 1.5; for (let j = 0; j < 22; j++) { x.beginPath(); x.moveTo(lx, top + j * 16); x.lineTo(lx + lw, top + j * 16); x.stroke(); }
        for (let i = 1; i < 3; i++) { x.beginPath(); x.moveTo(lx + i * lw / 3, top); x.lineTo(lx + i * lw / 3, Y + H); x.stroke(); }
        x.restore();
      }
      for (let k = 0; k < 8; k++) { const a = k / 8 * 6.283; x.fillStyle = pal[n][k % 6]; x.beginPath(); x.moveTo(X + 64, Y + 92); x.arc(X + 64, Y + 92, 34, a, a + .7); x.fill(); }   // óculo de tracería
      x.fillStyle = pal[n][2]; x.beginPath(); x.arc(X + 64, Y + 92, 10, 0, 7); x.fill();
      x.strokeStyle = '#b9b3a6'; x.lineWidth = 5; x.beginPath(); x.arc(X + 64, Y + 92, 36, 0, 7); x.stroke();
      x.restore();
    });
    { const [X, Y, W] = VIT.R, c = X + W / 2, cy = Y + W / 2;                                     // rosetón
      x.save(); x.beginPath(); x.arc(c, cy, W / 2 - 3, 0, 7); x.fillStyle = '#c4beb1'; x.fill(); x.clip();
      for (let ring = 3; ring >= 1; ring--) for (let k = 0; k < 16; k++) { x.fillStyle = pal[(k + ring) % 2][(k * 3 + ring) % 6]; x.beginPath(); x.moveTo(c, cy); x.arc(c, cy, ring * 38 + 6, k / 16 * 6.283 + .04, (k + 1) / 16 * 6.283 - .04); x.fill(); }
      for (let k = 0; k < 16; k++) { const a = (k + .5) / 16 * 6.283; x.fillStyle = pal[k % 2][(k + 2) % 6]; x.beginPath(); x.arc(c + Math.cos(a) * 104, cy + Math.sin(a) * 104, 15, 0, 7); x.fill(); }
      x.strokeStyle = '#c4beb1'; x.lineWidth = 5; for (let k = 0; k < 16; k++) { const a = k / 16 * 6.283; x.beginPath(); x.moveTo(c, cy); x.lineTo(c + Math.cos(a) * 126, cy + Math.sin(a) * 126); x.stroke(); }
      for (const q of [44, 82, 122]) { x.beginPath(); x.arc(c, cy, q, 0, 7); x.stroke(); }
      x.fillStyle = '#e0a526'; x.beginPath(); x.arc(c, cy, 16, 0, 7); x.fill(); x.fillStyle = '#b3202a'; x.beginPath(); x.arc(c, cy, 8, 0, 7); x.fill();
      x.restore(); }
    { const [X, Y, W, H] = VIT.L; x.save(); arco(X + 6, Y + 4, W - 12, H - 8); x.fillStyle = '#211d26'; x.fill(); x.clip();   // vano del campanario con persianas
      x.fillStyle = '#4a4550'; for (let j = 0; j < 14; j++) x.fillRect(X, Y + 60 + j * 14, W, 6); x.fillStyle = '#b9b3a6'; x.fillRect(X + W / 2 - 4, Y + 50, 8, H); x.restore(); }
    { const [X, Y, W] = VIT.K, c = X + W / 2, cy = Y + W / 2;                                     // reloj
      x.fillStyle = '#f7f1dc'; x.beginPath(); x.arc(c, cy, W / 2 - 3, 0, 7); x.fill(); x.strokeStyle = '#3a3026'; x.lineWidth = 6; x.stroke();
      x.fillStyle = '#2a221c'; for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; x.fillRect(c + Math.sin(a) * 46 - 3, cy - Math.cos(a) * 46 - 3, 6, 6); }
      x.lineWidth = 6; x.beginPath(); x.moveTo(c, cy); x.lineTo(c - 14, cy - 30); x.stroke(); x.lineWidth = 4; x.beginPath(); x.moveTo(c, cy); x.lineTo(c + 38, cy - 12); x.stroke(); }
  });
  const t = new THREE.CanvasTexture(cv); t.anisotropy = LIG ? 1 : 4; return t;
}

function expiatorio() {
  const { x, z, ang } = EXP, c = Math.cos(ang), s = Math.sin(ang);
  const W = (lx, lz) => [x + lx * c + lz * s, z - lx * s + lz * c];           // local → mundo (lz>0 sale al frente, lx>0 a la derecha de quien mira la fachada)
  const P3 = (lx, y, lz) => { const p = W(lx, lz); return [p[0], y, p[1]]; };
  const C = col3('#dedad1'), C2 = col3('#c6c1b5'), C3 = col3('#efece4'), T = col3('#5b626e'), O = col3('#2b2730'), MAD = col3('#5a3b22'), DOR = col3('#d8b45a');
  // ---- colisión, reserva, marcador, luces y placas (van siempre, con modelo de código o con impostor) ----
  { const q = [W(-21, 3.4), W(21, -67)]; reserva(Math.min(q[0][0], q[1][0]), Math.min(q[0][1], q[1][1]), Math.max(q[0][0], q[1][0]), Math.max(q[0][1], q[1][1])); }
  const col = (lx, lz, hx, hz) => { const p = W(lx, lz); colAgrega({ x: p[0], z: p[1], hx, hz, a: ang }); };
  col(0, -4, 17.6, 6.6); col(0, -24, 16.8, 14); col(0, -43.5, 21, 6); { const p = W(0, -52); colAgrega({ x: p[0], z: p[1], r: 14 }); }
  { const p = W(0, -34); HITOS.push({ n: 'Templo Expiatorio', x: p[0], z: p[1], h: 74, ico: '✝', col: '#6d6a8a' }); }
  const luz = (lx, y, lz) => LUCES_HITO.push(P3(lx, y, lz));
  for (const sx of [-1, 1]) { luz(sx * 11.5, 4, 4); luz(sx * 11.5, 24, 1.5); luz(sx * 11.5, 45, -5); luz(sx * 18, 6, -24); luz(sx * 22, 8, -43.5); }
  luz(0, 5, 5); luz(0, 23, 1); luz(0, 42, -43.5); luz(0, 8, -67);
  // ---- con arte: impostor de 5 vistas (frente, 3-4, perfil, 3-4-atras, atras) ----
  { const p = W(0, -33); if (impostor('templo-expiatorio', 70, p[0], 0, p[1], ang, { perfilNec: true })) return; }

  const G = new Geo(), D = new Geo(), V = new Geo();                         // cuerpo, detalle fino (se apaga de lejos), vitrales
  const caja = (g, lx, y0, lz, w, h, d, cl, da = 0) => { const p = W(lx, lz); g.caja(p[0], y0, p[1], w, h, d, ang + da, cl); };
  const geo = (g, gm, lx, y, lz, cl, ry = 0, sx = 1, sy = 1, sz = 1, rx = 0, rz = 0) => { const p = W(lx, lz); g.agregaGeom(gm, mat4(p[0], y, p[1], ang + ry, sx, sy, sz, rx, rz), cl); };
  const quad = (g, a, b, cc, d, cl) => g.quad(P3(...a), P3(...b), P3(...cc), P3(...d), undefined, cl);
  // vitral: cuadro con textura del atlas; a = hacia dónde mira en el marco local (0 = frente, PI/2 = derecha, PI = atrás)
  const vit = (reg, lx, y0, lz, w, h, a = 0) => {
    const nx = Math.sin(a), nz = Math.cos(a), rx = Math.cos(a), rz = -Math.sin(a), [X, Y, Ww, Hh] = VIT[reg];
    const cx = lx + nx * .07, cz = lz + nz * .07, u0 = X / 512, u1 = (X + Ww) / 512, v1 = 1 - Y / 512, v0 = 1 - (Y + Hh) / 512;
    V.quad(P3(cx - rx * w / 2, y0, cz - rz * w / 2), P3(cx + rx * w / 2, y0, cz + rz * w / 2), P3(cx + rx * w / 2, y0 + h, cz + rz * w / 2), P3(cx - rx * w / 2, y0 + h, cz - rz * w / 2), [u0, v0, u1, v0, u1, v1, u0, v1]);
  };
  const PIR = new THREE.ConeGeometry(1, 1, 4, 1, true);                       // pirámide de 4 caras (pináculos)
  const pin = (g, lx, lz, y0, w, hs, hp, cl = C3) => { if (hs > 0) caja(g, lx, y0, lz, w, hs, w, C2); geo(g, PIR, lx, y0 + hs + hp / 2, lz, cl, Math.PI / 4, w * .78, hp, w * .78); };
  const cruz = (g, lx, y, lz, e = 1) => { caja(g, lx, y, lz, .26 * e, 2.6 * e, .26 * e, DOR); caja(g, lx, y + 1.55 * e, lz, 1.4 * e, .26 * e, .26 * e, DOR); };
  const seg = LIG ? 3 : 5;
  // portada ojival abocinada: n arquivoltas escalonadas que salen del muro, tímpano, puertas de madera, parteluz y gablete con remate
  const portada = (lx, lz, wd, hd, n, t) => {
    for (let k = 0; k < n; k++) {
      const wi = wd + k * 2 * t, hi = hd + k * 1.732 * t, sh = ojivaShape(wi + 2 * t, hi + 1.732 * t);
      sh.holes.push(new THREE.Path(ojivaShape(wi, hi).getPoints(seg)));
      geo(G, new THREE.ExtrudeGeometry(sh, { depth: (k + 1) * .6, bevelEnabled: false, curveSegments: seg }), lx, 0, lz, k % 2 ? C2 : C3);
    }
    const hs = hd - wd * .866;
    geo(G, new THREE.ExtrudeGeometry(ojivaShape(wd, hd), { depth: .15, bevelEnabled: false, curveSegments: seg }), lx, 0, lz, C2);   // tímpano
    caja(G, lx, 0, lz + .2, wd - .2, hs, .12, MAD); caja(G, lx, hs, lz + .2, wd, .35, .3, C3); caja(D, lx, 0, lz + .3, .32, hs, .32, C3);
    for (const sx of [-1, 1]) for (let k = 1; k <= 2; k++) caja(D, lx + sx * wd * .25, hs * k / 3, lz + .27, wd * .4, .1, .04, O);       // herrajes
    const Wo = wd + n * 2 * t, ho = hd + n * 1.732 * t, y0 = ho - Wo * .866, b = Wo / 2 + 1.6, a = Wo * .866 + 3.6;
    const tri = new THREE.Shape(); tri.moveTo(-b, 0); tri.lineTo(b, 0); tri.lineTo(0, a); tri.closePath();
    tri.holes.push(new THREE.Path(ojivaShape(Wo - .02, Wo * .866 + .3).getPoints(seg).map(q => new THREE.Vector2(q.x, q.y + .04))));
    geo(G, new THREE.ExtrudeGeometry(tri, { depth: n * .6 - .12, bevelEnabled: false, curveSegments: seg }), lx, y0, lz, C);
    pin(D, lx, lz + n * .3, y0 + a - .5, .5, .9, 1.7);
    for (const sx of [-1, 1]) { caja(G, lx + sx * (b + .15), 0, lz + n * .3, 1, y0 + 1.6, n * .6 + .3, C2); pin(G, lx + sx * (b + .15), lz + n * .3, y0 + 1.6, .9, 1.2, 2.6); }
    return y0 + a;
  };

  // ================= FACHADA PONIENTE =================
  caja(G, 0, 0, -3, 13.2, 31, 4, C);                                         // paño central entre las torres
  const yP = portada(0, -1, 3.8, 8.2, LIG ? 3 : 4, .55);                     // portada mayor
  caja(G, 0, yP + .4, -.9, 13.2, .5, .5, C2); caja(G, 0, yP + 3.1, -.9, 13.2, .45, .5, C2);                                     // galería de arquitos
  for (let k = -4; k <= 4; k++) { vit('L', k * 1.42, yP + .95, -1, 1.05, 2.1); caja(D, k * 1.42 + .71, yP + .9, -.85, .16, 2.2, .3, C3); }
  geo(G, new THREE.TorusGeometry(4.75, .5, 5, LIG ? 14 : 22), 0, 24.7, -.9, C3);                                                // marco del rosetón
  geo(D, new THREE.TorusGeometry(5.5, .16, 4, LIG ? 14 : 22), 0, 24.7, -.95, C2);
  vit('R', 0, 24.7 - 4.5, -1, 9, 9);
  caja(G, 0, 30.6, -.9, 13.2, .6, .6, C2);
  { const gb = new THREE.Shape(); gb.moveTo(-6.6, 0); gb.lineTo(6.6, 0); gb.lineTo(0, 8.4); gb.closePath();                   // hastial con óculo y cruz
    geo(G, new THREE.ExtrudeGeometry(gb, { depth: 1.4, bevelEnabled: false }), 0, 31, -2.2, C);
    vit('R', 0, 32.2, -.8, 3, 3); cruz(G, 0, 39.2, -1.5, 1.1);
    for (const sx of [-1, 1]) for (let k = 1; k <= 3; k++) pin(D, sx * (6.6 - k * 1.65), -1.5, 31 + k * 2.1 - .2, .4, .5, 1.1); }
  // ---- dos torres gemelas: cuatro cuerpos, contrafuertes en las esquinas, pináculos, linterna octagonal y aguja ----
  for (const sx of [-1, 1]) {
    const tx = sx * 11.5, tz = -5;
    caja(G, tx, 0, tz, 10, 42, 10, C);
    for (const yb of [14, 27, 41.2]) caja(G, tx, yb, tz, 10.7, yb > 40 ? 1 : .55, 10.7, C2);                                   // impostas
    caja(G, tx, 0, tz, 10.5, 1.4, 10.5, C2);                                                                                    // zócalo
    portada(tx, 0, 2.4, 6, 3, .5);                                                                                              // portada lateral
    for (const [a, fx, fz] of [[0, 0, 5], [sx * Math.PI / 2, sx * 5, 0], [Math.PI, 0, -5], [-sx * Math.PI / 2, -sx * 5, 0]]) {
      const frente = a === 0, fuera = a === sx * Math.PI / 2;
      for (const q of [-1, 1]) {
        const ox = Math.cos(a) * q * 1.75, oz = -Math.sin(a) * q * 1.75;
        if (frente || fuera) vit(q > 0 ? 'A' : 'B', tx + fx + ox, 16.2, tz + fz + oz, 2.3, 9.6, a);                             // segundo cuerpo: lancetas de vitral
        vit('L', tx + fx + ox, 28.4, tz + fz + oz, 2.5, 9.2, a);                                                                // campanario: vanos con persianas
      }
      if (fuera) vit('A', tx + fx, 3, tz + fz, 2.4, 8.5, a);
      if (frente || fuera) vit('K', tx + fx, 37.6, tz + fz, 3.1, 3.1, a);                                                       // reloj
      caja(D, tx + fx * 1.01, 14.6, tz + fz * 1.01, frente || a === Math.PI ? .4 : .3, 26.4, frente || a === Math.PI ? .3 : .4, C3);   // baquetón central
    }
    for (const [a, b] of [[-1, -1], [-1, 1], [1, -1], [1, 1]]) {                                                                // contrafuertes de esquina escalonados
      const bx = tx + a * 5.1, bz = tz + b * 5.1;
      caja(G, bx, 0, bz, 1.9, 27.3, 1.9, C2); caja(G, bx, 27.3, bz, 1.45, 14.9, 1.45, C2);
      pin(G, bx, bz, 42.2, 1.15, 4, 5.4);
      pin(D, bx + a * .3, bz + b * .3, 27.3, .7, .4, 2);
    }
    for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2; for (const q of [-1, 0, 1]) caja(D, tx + Math.sin(a) * 5.2 + Math.cos(a) * q * 2.4, 42.2, tz + Math.cos(a) * 5.2 - Math.sin(a) * q * 2.4, .55, 1.5, .55, C3); }   // crestería
    geo(G, new THREE.CylinderGeometry(3.7, 3.7, 7.6, 8), tx, 46, tz, C, Math.PI / 8);                                           // linterna octagonal
    for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4; vit('L', tx + Math.sin(a) * 3.42, 43.2, tz + Math.cos(a) * 3.42, 1.5, 5.6, a); }
    geo(G, new THREE.CylinderGeometry(4.1, 4.1, .6, 8), tx, 50.1, tz, C2, Math.PI / 8);
    for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4 + Math.PI / 8; pin(D, tx + Math.sin(a) * 3.9, tz + Math.cos(a) * 3.9, 50.4, .5, .8, 2.2); }
    geo(G, new THREE.CylinderGeometry(.14, 3.7, 16.5, 8), tx, 58.6, tz, C3, Math.PI / 8);                                       // aguja
    for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2; pin(D, tx + Math.sin(a) * 2.6, tz + Math.cos(a) * 2.6, 50.4, .9, 1.6, 2.4, C2); }   // lucarnas
    geo(G, new THREE.SphereGeometry(.42, 6, 4), tx, 67, tz, DOR); cruz(G, tx, 67.2, tz, 1);
  }

  // ================= NAVES =================
  const z0 = -10, bay = 5.6, zT0 = -38, zT1 = -49, zA = -51;                 // 5 tramos, crucero, cabecera
  caja(G, 0, 0, (z0 + zT0) / 2, 28, 15, zT0 - z0, C); caja(G, 0, 15, (z0 + zT0) / 2, 28.6, .6, zT0 - z0, C2);                  // naves laterales
  caja(G, 0, 0, (-4 + zA) / 2, 12, 27, zA + 4, C); caja(G, 0, 26.6, (-9 + zA) / 2, 12.7, .6, zA + 9, C2);                       // nave mayor (claristorio)
  for (const sx of [-1, 1]) {
    quad(G, [sx * 14, 15.6, z0], [sx * 14, 15.6, zT0], [sx * 6, 19, zT0], [sx * 6, 19, z0], T);                                 // techos de las laterales
    quad(G, [sx * 6.5, 27.2, -4], [sx * 6.5, 27.2, zA], [0, 33.6, zA], [0, 33.6, -4], T);                                       // techo a dos aguas de la nave mayor
    caja(G, sx * 14, 0, (z0 + zT0) / 2, .7, 1.5, zT0 - z0, C2);                                                                 // zócalo
    for (let k = 0; k < 5; k++) {
      const zc = z0 - bay * (k + .5);
      vit(k % 2 ? 'A' : 'B', sx * 14, 3.2, zc, 2.9, 10.4, sx * Math.PI / 2);                                                    // ventanales de las naves
      vit(k % 2 ? 'B' : 'A', sx * 6, 19.6, zc, 2.5, 6.4, sx * Math.PI / 2);                                                     // claristorio
      caja(D, sx * 14.15, 13.3, zc, .3, .4, 3.6, C3);
    }
    for (let k = 1; k <= 4; k++) {                                                                                              // contrafuertes, pináculos y arbotantes
      const zc = z0 - bay * k;
      caja(G, sx * 15.3, 0, zc, 2.8, 16.5, 1.3, C2); caja(G, sx * 15.9, 16.5, zc, 1.5, 5, 1.2, C2); pin(G, sx * 15.9, zc, 21.5, 1.1, 1.2, 4);
      geo(G, new THREE.BoxGeometry(10.4, .75, .7), sx * 10.6, 22.3, zc, C3, 0, 1, 1, 1, 0, -sx * .42);                          // arbotante
      geo(D, new THREE.BoxGeometry(9.2, .3, .5), sx * 10.4, 20.9, zc, C2, 0, 1, 1, 1, 0, -sx * .52);
      caja(G, sx * 6.25, 15.6, zc, .7, 11.6, .9, C2); pin(D, sx * 6.25, zc, 27.2, .7, 1, 2.4);
    }
    for (let k = 0; k <= 8; k++) pin(D, sx * 14.1, z0 - 1.5 - k * 3.05, 15.6, .36, .5, 1);   // crestería de las laterales
  }
  // ---- crucero (transepto) con hastiales, ventanal y rosetón en cada brazo ----
  const zc = (zT0 + zT1) / 2, dT = zT0 - zT1;
  caja(G, 0, 0, zc, 40, 27, dT, C); caja(G, 0, 26.6, zc, 40.7, .6, dT + .7, C2); caja(G, 0, 0, zc, 40.6, 1.5, dT + .6, C2);
  quad(G, [-20, 27.2, zT0 + .35], [20, 27.2, zT0 + .35], [20, 33.6, zc], [-20, 33.6, zc], T); quad(G, [-20, 27.2, zT1 - .35], [20, 27.2, zT1 - .35], [20, 33.6, zc], [-20, 33.6, zc], T);
  for (const sx of [-1, 1]) {
    quad(G, [sx * 20, 27.2, zT0], [sx * 20, 27.2, zT1], [sx * 20, 33.6, zc], [sx * 20, 33.6, zc], C);                           // hastial
    vit('A', sx * 20, 4, zc - 1.9, 3, 13, sx * Math.PI / 2); vit('B', sx * 20, 4, zc + 1.9, 3, 13, sx * Math.PI / 2);
    vit('R', sx * 20, 18.6, zc, 6.4, 6.4, sx * Math.PI / 2); geo(D, new THREE.TorusGeometry(3.4, .3, 4, 14), sx * 20.05, 21.8, zc, C3, Math.PI / 2);
    cruz(G, sx * 20, 33.6, zc, .8);
    for (const q of [zT0, zT1]) { caja(G, sx * 20, 0, q, 2, 28, 2, C2); pin(G, sx * 20, q, 28, 1.5, 2.4, 5.2); }
    for (const q of [zT0, zT1]) vit('A', sx * 17, 4, q, 2.4, 11, q === zT0 ? 0 : Math.PI);
  }
  // ---- cimborrio: tambor octagonal con vitrales y aguja (flecha) sobre el crucero ----
  caja(G, 0, 27, zc, 12.4, 5.2, 12.4, C); caja(G, 0, 32.2, zc, 13, .5, 13, C2);
  for (const [a, b] of [[-1, -1], [-1, 1], [1, -1], [1, 1]]) pin(G, a * 5.8, zc + b * 5.8, 32.7, 1.1, 2.2, 4.2);
  geo(G, new THREE.CylinderGeometry(5.45, 5.45, 7.4, 8), 0, 36.4, zc, C, Math.PI / 8);
  for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4; vit(k % 2 ? 'A' : 'B', Math.sin(a) * 5.04, 33.4, zc + Math.cos(a) * 5.04, 2.3, 6, a); }
  geo(G, new THREE.CylinderGeometry(5.9, 5.9, .55, 8), 0, 40.3, zc, C2, Math.PI / 8);
  for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4 + Math.PI / 8; pin(D, Math.sin(a) * 5.6, zc + Math.cos(a) * 5.6, 40.5, .55, .9, 2.4); }
  geo(G, new THREE.CylinderGeometry(.12, 5.2, 15, 8), 0, 48, zc, T, Math.PI / 8);
  geo(G, new THREE.SphereGeometry(.36, 6, 4), 0, 55.7, zc, DOR); cruz(G, 0, 55.9, zc, .9);
  // ---- cabecera: presbiterio, ábside poligonal, girola y capillas radiales ----
  const nA = LIG ? 6 : 8;
  caja(G, 0, 0, (zT1 + zA) / 2, 26, 15, zT1 - zA, C);
  geo(G, new THREE.CylinderGeometry(6, 6, 27, nA, 1, true, Math.PI / 2, Math.PI), 0, 13.5, zA, C);
  geo(G, new THREE.CylinderGeometry(6.35, 6.35, .6, nA, 1, false, Math.PI / 2, Math.PI), 0, 26.9, zA, C2);
  geo(G, new THREE.ConeGeometry(6.6, 6.4, nA, 1, true, Math.PI / 2, Math.PI), 0, 30.4, zA, T);
  geo(G, new THREE.CylinderGeometry(12.6, 12.6, 15, nA, 1, true, Math.PI / 2, Math.PI), 0, 7.5, zA, C);                         // girola
  geo(G, new THREE.CylinderGeometry(6, 12.9, 3.6, nA, 1, true, Math.PI / 2, Math.PI), 0, 17.2, zA, T);
  geo(G, new THREE.CylinderGeometry(12.9, 12.9, .55, nA, 1, true, Math.PI / 2, Math.PI), 0, 15.2, zA, C2);
  for (let k = 0; k < 5; k++) {
    const a = Math.PI / 2 + (k + .5) / 5 * Math.PI, sx = Math.sin(a), cz = Math.cos(a);
    geo(G, new THREE.CylinderGeometry(2.8, 2.8, 11, 6), sx * 12.3, 5.5, zA + cz * 12.3, C, a + Math.PI / 6);                                  // capilla radial
    geo(G, new THREE.ConeGeometry(3.1, 3.4, 6), sx * 12.3, 12.7, zA + cz * 12.3, T, a + Math.PI / 6);
    vit(k % 2 ? 'A' : 'B', sx * 14.74, 2.4, zA + cz * 14.74, 1.7, 7, a);
    vit(k % 2 ? 'B' : 'A', sx * 6.02, 19.4, zA + cz * 6.02, 2, 6.6, a);                                                           // ventanales altos del ábside
    const b = Math.PI / 2 + k / 5 * Math.PI; if (k) { caja(G, Math.sin(b) * 13, 0, zA + Math.cos(b) * 13, 1.2, 17, 2.2, C2, b); pin(G, Math.sin(b) * 13.4, zA + Math.cos(b) * 13.4, 17, .9, 1, 3.2);
      geo(D, new THREE.BoxGeometry(.6, .6, 8), Math.sin(b) * 9.4, 20.6, zA + Math.cos(b) * 9.4, C3, b, 1, 1, 1, .5); }           // arbotantes del ábside
  }
  cruz(G, 0, 33.4, zA - .5, .7);

  // ================= mallas =================
  const mat = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, emissive: 0x000000 });
  mat.onBeforeCompile = (sh) => {   // de noche la cantera se "baña" de luz cálida desde abajo (como los reflectores reales del templo)
    sh.vertexShader = 'varying float vBano;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n  vBano = position.y;');
    sh.fragmentShader = 'varying float vBano;\n' + sh.fragmentShader.replace('vec3 totalEmissiveRadiance = emissive;', 'vec3 totalEmissiveRadiance = emissive * vColor * (1.25 - .7 * clamp(vBano / 68., 0., 1.));');
  };
  const mG = G.malla(mat, 'expiatorio'), mD = LIG ? null : D.malla(mat, 'expiatorio-detalle');
  const matV = new THREE.MeshBasicMaterial({ map: texVitrales(), alphaTest: .5, side: THREE.DoubleSide });
  const mV = V.malla(matV, 'expiatorio-vitrales');
  for (const m of [mG, mD, mV]) if (m) { scene.add(m); LOSAS.push(m); }
  if (mD) mD.userData.cerca = 430;   // el detalle fino sólo se dibuja de cerca (ver cullLosas)
  ANIMA.push(() => { const n = 1 - CICLO.dia; mat.emissive.setRGB(.62 * n, .5 * n, .34 * n); matV.color.setScalar(.6 + .55 * n); });
  EXP.tri = (G.i.length + D.i.length + V.i.length) / 3;
  // con sólo el frente o el perfil del arte (sin impostor completo) se pegan como antes
  { const p = W(0, 3.2); fachadaArte('templo-expiatorio-frente', 36, p[0], 0, p[1], ang); }
  { const p = W(21.2, -30), q = W(-21.2, -30); fachadaArte('templo-expiatorio-perfil', 66, p[0], 0, p[1], ang + Math.PI / 2); fachadaArte('templo-expiatorio-perfil', 66, q[0], 0, q[1], ang - Math.PI / 2, true); }
}

// ---------- Plaza Expiatorio (explanada al costado poniente del templo), Criptas del Santuario y vecinos de la Calle Madero ----------
function plazaExpiatorio() {
  const g = DEC.vc, x0 = 8.2, x1 = 80, z0 = EXP.zZar + 13, z1 = EXP.z - 22, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
  const CAN = col3('#bdb7ab'), CAN2 = col3('#8f887b'), OSC = col3('#6f695e'), HIE = col3('#23262a'), MADE = col3('#6b4a2b'), VER = col3('#4f7f3a');
  zona55(x0, z0, x1, z1);
  reserva(x0 - .5, z0 - .5, x1 + .5, z1 + 1.5);
  // piso: adoquín de cantera gris (textura que se repite) y, encima, cenefas en retícula
  const tp = new THREE.CanvasTexture(lienzo(256, 256, (x, w, h) => {
    x.fillStyle = '#8f897d'; x.fillRect(0, 0, w, h); const r = rng(331);
    for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) { const v = 168 + Math.floor(r() * 34); x.fillStyle = `rgb(${v},${v - 5},${v - 16})`; x.fillRect(i * 64 + 2 + (j % 2 ? 32 : 0) - (j % 2 && i === 3 ? 256 : 0), j * 64 + 2, 60, 60); if (j % 2 && i === 3) x.fillRect(226, j * 64 + 2, 30, 60), x.fillRect(0, j * 64 + 2, 30, 60); }
    ruido(x, w, h, 900, ['rgba(90,80,70,.07)', 'rgba(255,255,255,.07)'], 1, 3);
  }));
  tp.wrapS = tp.wrapT = THREE.RepeatWrapping; tp.anisotropy = LIG ? 1 : 4;
  const zp = z1 + 8;   // el piso entra hasta el muro del templo
  const piso = new Geo(); piso.quad([x0, .2, zp], [x1, .2, zp], [x1, .2, z0], [x0, .2, z0], [0, 0, (x1 - x0) / 5, 0, (x1 - x0) / 5, (zp - z0) / 5, 0, (zp - z0) / 5]);
  const mp = piso.malla(new THREE.MeshLambertMaterial({ map: tp, color: 0xc9c4ba }), 'plaza-expiatorio'); scene.add(mp); LOSAS.push(mp);
  const banda = (a, b, c, d, col, y = .235) => DEC.vc2.quad([a, y, d], [c, y, d], [c, y, b], [a, y, b], undefined, col);
  banda(x0, z0, x1, z0 + 1.2, CAN2); banda(x0, z1 - .2, x1, z1 + 1, CAN2); banda(x0, z0, x0 + 1.2, z1 + 1, CAN2); banda(x1 - 1.2, z0, x1, z1 + 1, CAN2);   // cenefa perimetral
  for (let zz = z0 + 10; zz < z1 - 4; zz += 11) banda(x0 + 1.2, zz, x1 - 1.2, zz + .5, CAN2);
  for (let xx = x0 + 13; xx < x1 - 6; xx += 14.2) banda(xx, z0 + 1.2, xx + .5, z1 - .2, CAN2);
  // rosa de los vientos de cantera al centro de la plaza
  for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4, R1 = k % 2 ? 3.6 : 6.4, q = (aa, rr) => [cx + Math.sin(aa) * rr, .25, cz + Math.cos(aa) * rr]; DEC.vc2.quad([cx, .25, cz], q(a - Math.PI / 8, 1.6), q(a, R1), q(a + Math.PI / 8, 1.6), undefined, k % 2 ? CAN2 : OSC); }
  // guarnición hacia Zaragoza (con paso libre en la esquina de Madero) y atrio frente a las portadas, sobre Madero
  { const gx = cx + 12, w = x1 - x0 - 24; g.caja(gx, 0, z0 - .25, w, .45, .5, 0, CAN2); colAgrega({ x: gx, z: z0 - .25, hx: w / 2, hz: .25, a: 0 }); }
  g.caja(9.4, 0, EXP.z, 3.6, .22, 38, 0, CAN);
  // faroles de hierro de dos brazos, bancas de cantera y madera, jardineras con laureles y jacarandas
  const farol = (fx, fz) => {
    g.caja(fx, .2, fz, .5, .5, .5, 0, CAN2); g.caja(fx, .7, fz, .16, 4.3, .16, 0, HIE); g.caja(fx, 4.4, fz, 1.7, .1, .1, 0, HIE);
    for (const q of [-.8, .8]) { g.agregaGeom(GEO_FAROL, mat4(fx + q, 4.15, fz, 0, .8, .9, .8), col3('#fff3cf')); g.caja(fx + q, 4.45, fz, .34, .1, .34, 0, HIE); }
    LUCES_HITO.push([fx, 4.3, fz]); colAgrega({ x: fx, z: fz, r: .32 });
  };
  const banca = (bx, bz, a) => { g.caja(bx, .2, bz, 2.4, .42, .7, a, CAN2); g.caja(bx, .62, bz, 2.5, .08, .78, a, MADE); g.caja(bx - Math.sin(a) * .34, .7, bz - Math.cos(a) * .34, 2.5, .5, .08, a, MADE); colAgrega({ x: bx, z: bz, hx: 1.25, hz: .4, a }); };
  const jardinera = (jx, jz, col = '#3f6e2c', forma = 1) => { g.caja(jx, .2, jz, 3.2, .5, 3.2, 0, CAN2); g.caja(jx, .2, jz, 2.7, .56, 2.7, 0, VER); ARBOLES.push([jx, jz, 6.5, 2.7, col, forma]); colAgrega({ x: jx, z: jz, hx: 1.6, hz: 1.6, a: 0 }); };
  for (const fx of [17, 33, 55, 71]) for (const fz of [z0 + 9, z1 - 6]) farol(fx, fz);
  for (const jx of [38, 47, 56, 65, 74]) jardinera(jx, z0 + 4, '#8e6bc7', 0);
  for (const jz of [z0 + 13, z0 + 23, z0 + 33]) jardinera(x1 - 4, jz);
  for (const bx of [24, 36, 52, 64]) { banca(bx, cz + 9, 0); banca(bx, z0 + 9, 0); }                       // bancas mirando al templo
  // placas con el nombre (se leen desde la Calle Madero y desde la plaza)
  placaHito('TEMPLO EXPIATORIO', 10.6, z1 - 4.6, Math.PI / 2, 8);
  placaHito('PLAZA EXPIATORIO', 18, z0 + 2.6, 0, 8);
  HITOS.push({ n: 'Plaza Expiatorio', x: cx, z: cz, h: 10, ico: '♣', col: '#2d8a5a' });
  // ---- jardín atrás del templo (norte real) con el pabellón de acceso a las Criptas del Santuario Expiatorio, y franja verde del costado oriente ----
  reserva(x1 + .5, z0 - .5, 101, EXP.z13 - 7.6); reserva(x0 - .5, EXP.z + 21, x1 + .5, EXP.z13 - 7.6);
  DEC.vc2.quad([x1, .08, EXP.z13 - 8], [100, .08, EXP.z13 - 8], [100, .08, z0], [x1, .08, z0], undefined, col3('#5f8f3e'));
  DEC.vc2.quad([x0, .08, EXP.z13 - 8], [x1, .08, EXP.z13 - 8], [x1, .08, EXP.z + 21.4], [x0, .08, EXP.z + 21.4], undefined, col3('#5f8f3e'));
  for (const [tx, tz, h] of [[86, 450, 9], [95, 462, 8], [86, 476, 9], [95, 490, 8], [86, 528, 9], [95, 520, 8], [20, 534, 7], [38, 534, 8], [56, 534, 7], [72, 534, 8]]) ARBOLES.push([tx, tz, h, 3.2, tx % 3 ? '#4f8a3a' : '#8e6bc7', 0]);
  { const F = marco(90, 501, Math.PI), C = col3('#dedad1'), C2 = col3('#c6c1b5'), T = col3('#5b626e'), O = col3('#1d1a20');
    F.col(0, -6, 7, 6);
    F.caja(0, 0, -6, 13, 7.5, 12, C); F.caja(0, 7.5, -6, 13.6, .5, 12.6, C2); F.caja(0, 0, -6, 13.4, 1, 12.4, C2);
    const gb = new THREE.Shape(); gb.moveTo(-6.8, 0); gb.lineTo(6.8, 0); gb.lineTo(0, 5.4); gb.closePath();
    F.geo(new THREE.ExtrudeGeometry(gb, { depth: 12.4, bevelEnabled: false }), 0, 8, -12.2, T);
    F.geo(new THREE.ExtrudeGeometry(gb, { depth: .5, bevelEnabled: false }), 0, 8, -.3, C);
    F.geo(new THREE.ExtrudeGeometry(ojivaShape(3.4, 5.8), { depth: .3, bevelEnabled: false, curveSegments: 4 }), 0, 0, .02, O);   // boca de la escalera que baja a las criptas
    F.geo(new THREE.ExtrudeGeometry(ojivaShape(4.4, 6.7), { depth: .25, bevelEnabled: false, curveSegments: 4 }), 0, 0, -.05, C2);
    for (const sx of [-1, 1]) { F.geo(new THREE.ExtrudeGeometry(ojivaShape(1.5, 4.2), { depth: .2, bevelEnabled: false, curveSegments: 3 }), sx * 4.3, 1.6, .02, col3('#3d4f7a')); F.caja(sx * 6.6, 0, .1, 1.1, 9, 1.1, C2); F.geo(new THREE.ConeGeometry(.85, 2.6, 4), sx * 6.6, 10.3, .1, C2, Math.PI / 4); F.luz(sx * 2.6, 3.2, .8); }
    cruz(F, 0, 13.4, -.1, .7, '#d8b45a');
    F.placa('CRIPTAS DEL SANTUARIO EXPIATORIO', 9.4, .9, 0, 7.05, .28, { fondo: '#c6c1b5', color: '#3a3430', borde: false, fuente: 'Georgia, serif' });
    DEC.vc2.quad([84, .1, 501], [96, .1, 501], [96, .1, 488], [84, .1, 488], undefined, CAN);   // andador de la plaza al pabellón
    HITOS.push({ n: 'Criptas del Expiatorio', x: 90, z: 507, h: 16, ico: '†', col: '#77738f' }); }
  // ---- vecinos del mapa: Restaurant Bar Jaibol y Casa de los Nacimientos (enfrente, cruzando Madero) y StarLight Café (esquina de Zaragoza) ----
  const local = (lx, lz, w, d, h, ang) => { reserva(lx - (ang ? d : w) / 2 - .5, lz - (ang ? w : d) / 2 - .5, lx + (ang ? d : w) / 2 + .5, lz + (ang ? w : d) / 2 + .5); edificio(lx, lz, w, d, h, ang, 'colonial'); };
  local(-19.6, 497, 18, 22, 8.5, Math.PI / 2); letrero('CASA DE LOS NACIMIENTOS', 11, 1.1, -8.45, 6.4, 497, Math.PI / 2, { fondo: '#5a2d6b', color: '#f6e7c8', fuente: 'Georgia, serif' }, false);
  local(-18.6, 462, 18, 20, 7.5, Math.PI / 2); letrero('RESTAURANT BAR JAIBOL · PARRILLA', 12, 1.1, -8.45, 5.6, 462, Math.PI / 2, { fondo: '#7a2318', color: '#ffe9c2' }, false);
  local(32, EXP.zZar - 19.6, 22, 16, 8, 0); letrero('STARLIGHT CAFÉ · CENTRO EXPIATORIO', 12, 1.1, 32, 5.8, EXP.zZar - 11.45, 0, { fondo: '#2a2018', color: '#f2c14e' }, false);
}
