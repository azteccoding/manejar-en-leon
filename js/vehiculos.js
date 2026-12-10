'use strict';
// ============================================================
//  VEHÍCULOS: modelos hechos con código + tráfico con IA sencilla
//  Cada modelo mira hacia +x (frente) mientras se construye.
// ============================================================
const TIPOS = {
  hatch1: { nombre: 'Hatchback compacto', forma: 'hatch', L: 3.8, W: 1.66, H: 1.46, colores: ['#c0392b', '#f1c40f', '#ecf0f1', '#7f8c8d', '#2c3e50', '#16a085', '#e67e22'] },
  hatch2: { nombre: 'Hatchback mediano', forma: 'hatch', L: 4.26, W: 1.79, H: 1.45, colores: ['#2980b9', '#bdc3c7', '#111111', '#8e1e1e', '#ffffff', '#566573'] },
  sedan1: { nombre: 'Sedán clásico', forma: 'sedan', L: 4.3, W: 1.66, H: 1.38, colores: ['#ecf0f1', '#922b21', '#1a5276', '#7d6608', '#a6acaf', '#145a32'] },
  sedan2: { nombre: 'Sedán mediano', forma: 'sedan', L: 4.66, W: 1.78, H: 1.45, colores: ['#17202a', '#d0d3d4', '#7b241c', '#1b4f72', '#ffffff', '#5d6d7e'] },
  sedan3: { nombre: 'Sedán compacto', forma: 'sedan', L: 4.45, W: 1.7, H: 1.5, colores: ['#f8f9f9', '#aab7b8', '#b03a2e', '#2e4053', '#d4ac0d'] },
  narco: { nombre: 'Camioneta polarizada (narcos)', forma: 'pickup', L: 5.9, W: 2.06, H: 2.02, gc: .42, rw: .47, colores: ['#0b0b0b', '#141414', '#1e1e1e'], vidrio: '#050607', cromo: true },
  trabajo: { nombre: 'Camioneta de trabajo', forma: 'pickup', L: 5.3, W: 1.86, H: 1.82, gc: .3, rw: .4, colores: ['#ffffff', '#ececec', '#d6d6d6'], escalera: true },
  lujo: { nombre: 'Camioneta de lujo', forma: 'suv', L: 5.25, W: 2.02, H: 1.9, gc: .3, rw: .45, colores: ['#c8ccd0', '#f4f4f2', '#1c1c1c', '#3b3f44', '#5a4632'], cromo: true },
  taxi: { nombre: 'Taxi verde de León', forma: 'sedan', L: 4.45, W: 1.7, H: 1.5, colores: ['#13883f'], taxi: true },
  camion: { nombre: 'Camión de pasajeros', forma: 'bus', L: 11.5, W: 2.5, H: 3.15, gc: .35, rw: .52, colores: ['#f2f2f2'] },
  optibus: { nombre: 'Optibús (la oruga)', forma: 'bus', L: 18, W: 2.55, H: 3.2, gc: .35, rw: .52, colores: ['#f2f2f2'] },
};
const PESOS = [['hatch1', 14], ['hatch2', 12], ['sedan1', 11], ['sedan2', 11], ['sedan3', 10], ['taxi', 15], ['narco', 5], ['trabajo', 9], ['lujo', 7]];
function tipoAlAzar() { let t = R() * PESOS.reduce((a, b) => a + b[1], 0); for (const [k, w] of PESOS) { t -= w; if (t <= 0) return k; } return 'sedan2'; }

function perfilDe(o) {
  const L = o.L, H = o.H, f = L / 2, r = -L / 2, gc = o.gc ?? .18;
  const Hb = o.forma === 'bus' ? H * .42 : H * (o.forma === 'pickup' || o.forma === 'suv' ? .6 : .56);
  let cuerpo, xA, xB, xC, xD, atrasVidrio;
  if (o.forma === 'hatch') { xA = f - L * .33; xB = f - L * .52; xC = r + L * .1; xD = r + .14; cuerpo = [[r, gc], [f, gc], [f, Hb - .14], [f - .3, Hb], [xA, Hb + .03], [xB, H], [xC, H], [xD, Hb + .18], [r, Hb - .06]]; }
  else if (o.forma === 'sedan') { xA = f - L * .3; xB = f - L * .46; xC = r + L * .34; xD = r + L * .2; cuerpo = [[r, gc], [f, gc], [f, Hb - .14], [f - .25, Hb], [xA, Hb + .03], [xB, H], [xC, H], [xD, Hb + .06], [r + .12, Hb + .02], [r, Hb - .12]]; }
  else if (o.forma === 'suv') { xA = f - L * .25; xB = f - L * .38; xC = r + .22; xD = r + .1; cuerpo = [[r, gc], [f, gc], [f, Hb - .05], [f - .3, Hb + .05], [xA, Hb + .1], [xB, H], [xC, H], [xD, Hb + .2], [r, Hb - .05]]; }
  else if (o.forma === 'pickup') { xA = f - L * .25; xB = f - L * .37; xC = f - L * .57; xD = xC - .02; cuerpo = [[r, gc], [f, gc], [f, Hb - .05], [f - .35, Hb + .06], [xA, Hb + .1], [xB, H], [xC, H], [xC - .04, Hb], [r, Hb], [r, gc + .1]]; }
  else { xA = f - .2; xB = f - .35; xC = r + .1; xD = r; cuerpo = [[r, gc], [f, gc], [f, H - .25], [f - .2, H], [r, H], [r, gc + .1]]; }
  const ventana = o.forma === 'bus' ? [[r + 1.2, Hb + .15], [f - 1.6, Hb + .15], [f - 1.6, H - .35], [r + 1.2, H - .35]]
    : [[xA - .1, Hb + .09], [xB - .05, H - .07], [xC + (o.forma === 'pickup' ? .06 : .05), H - .07], [o.forma === 'pickup' ? xC + .02 : xD + .12, Hb + .09]];
  return { cuerpo, ventana, xA, xB, xC, xD, Hb, gc, f, r };
}
function quadDe(g, p0, p1, z0, z1, col, ofs = .015) { // cuadro sobre una pendiente (parabrisas / medallón)
  const dx = p1[0] - p0[0], dy = p1[1] - p0[1], l = Math.hypot(dx, dy); const nx = dy / l * ofs, ny = -dx / l * ofs;
  const a = [p0[0] + nx, p0[1] + ny], b = [p1[0] + nx, p1[1] + ny];
  g.quad([a[0], a[1], z1], [a[0], a[1], z0], [b[0], b[1], z0], [b[0], b[1], z1], undefined, col);
  g.quad([a[0], a[1], z0], [a[0], a[1], z1], [b[0], b[1], z1], [b[0], b[1], z0], undefined, col);
}
const GEO_RUEDA = new THREE.CylinderGeometry(1, 1, 1, 12).rotateX(Math.PI / 2);
function geoVehiculo(tipo, color, o2 = {}) {
  const o = { ...TIPOS[tipo], ...o2 }; const g = new Geo(); const P = perfilDe(o);
  const W = o.W, C = col3(color), VID = col3(o.vidrio || '#1d2a33'), NEG = col3('#1b1b1b'), CROMO = col3('#d9dde0');
  const ext = (pts, depth, z0, col) => { const sh = new THREE.Shape(pts.map(p => new THREE.Vector2(p[0], p[1]))); g.agregaGeom(new THREE.ExtrudeGeometry(sh, { depth, bevelEnabled: false }), mat4(0, 0, z0), col); };
  ext(P.cuerpo, W, -W / 2, C);
  ext(P.ventana, W + .03, -W / 2 - .015, VID);
  if (o.forma !== 'bus') {
    const z0 = -W / 2 + .1, z1 = W / 2 - .1;
    quadDe(g, [P.xA, P.Hb + .03], [P.xB, o.H], z0, z1, VID);
    if (o.forma === 'pickup') g.quad([P.xC - .045, P.Hb + .2, z0], [P.xC - .045, P.Hb + .2, z1], [P.xC - .045, o.H - .1, z1], [P.xC - .045, o.H - .1, z0], undefined, VID);
    else quadDe(g, [P.xC, o.H], [P.xD, o.forma === 'sedan' ? P.Hb + .06 : P.Hb + .18], z0, z1, VID);
    // poste B
    g.agregaGeom(new THREE.BoxGeometry(.09, o.H - P.Hb - .05, W + .05), mat4((P.xB + P.xC) / 2 + (o.forma === 'hatch' ? .1 : 0), (o.H + P.Hb) / 2, 0), C);
  } else {
    g.agregaGeom(new THREE.BoxGeometry(.05, o.H * .55, W - .3), mat4(P.f + .01, o.H * .62, 0), VID); // parabrisas
    g.agregaGeom(new THREE.BoxGeometry(.05, o.H * .3, W - .5), mat4(P.r - .01, o.H * .7, 0), VID);
    g.agregaGeom(new THREE.BoxGeometry(1.1, o.H * .7, .05), mat4(P.f - 1.1, o.H * .42, W / 2 + .01), VID); // puerta
    for (let x = P.r + 1.8; x < P.f - 2; x += 1.6) g.agregaGeom(new THREE.BoxGeometry(.1, o.H * .27, W + .06), mat4(x, o.H * .58, 0), C);
  }
  // ruedas
  const rw = o.rw || .31, sep = o.forma === 'bus' ? [P.f - 2.3, P.r + 2.6] : [P.f - o.L * .18, P.r + o.L * .19];
  if (o.forma === 'bus' && o.L > 14) sep.push(-1.2);
  if (!o.sinRuedas) for (const x of sep) for (const s of [-1, 1]) {
    g.agregaGeom(GEO_RUEDA, mat4(x, rw, s * (W / 2 - .12), 0, rw, rw, .26), NEG);
    g.agregaGeom(GEO_RUEDA, mat4(x, rw, s * (W / 2 - .0), 0, rw * .55, rw * .55, .03), o.cromo ? CROMO : col3('#9aa0a6'));
  }
  // faros y calaveras
  const yF = P.Hb - (o.forma === 'bus' ? .6 : .2);
  for (const s of [-1, 1]) {
    g.agregaGeom(new THREE.BoxGeometry(.06, .13, .32), mat4(P.f + .01, o.forma === 'bus' ? .9 : yF, s * (W / 2 - .3)), col3('#fdfbe3'));
    g.agregaGeom(new THREE.BoxGeometry(.06, .14, .3), mat4(P.r - .01, o.forma === 'bus' ? 1 : (o.forma === 'pickup' ? P.Hb - .3 : P.Hb - .14), s * (W / 2 - .25)), col3('#c0151b'));
    if (o.forma !== 'bus') g.agregaGeom(new THREE.BoxGeometry(.18, .12, .1), mat4(P.xA - .05, P.Hb + .08, s * (W / 2 + .07)), C); // espejos
  }
  g.agregaGeom(new THREE.BoxGeometry(.08, .22, W * .5), mat4(P.f + .02, (o.forma === 'bus' ? .7 : yF - .18), 0), o.cromo ? CROMO : NEG); // parrilla
  g.agregaGeom(new THREE.BoxGeometry(.12, .2, W + .02), mat4(P.f - .04, (o.gc ?? .18) + .12, 0), NEG); // defensas
  g.agregaGeom(new THREE.BoxGeometry(.12, .2, W + .02), mat4(P.r + .04, (o.gc ?? .18) + .12, 0), NEG);
  g.agregaGeom(new THREE.BoxGeometry(.03, .16, .34), mat4(P.r - .03, (o.gc ?? .18) + .35, 0), col3('#f4f4f4')); // placa
  // extras por tipo
  if (o.taxi) {
    g.agregaGeom(new THREE.BoxGeometry(P.xB - P.xC - .1, .03, W - .25), mat4((P.xB + P.xC) / 2, o.H + .01, 0), col3('#ffffff')); // techo blanco
    g.agregaGeom(new THREE.BoxGeometry(.32, .22, .7), mat4((P.xB + P.xC) / 2, o.H + .12, 0), col3('#f5f5f5')); // copete TAXI
    g.agregaGeom(new THREE.BoxGeometry(.34, .1, .72), mat4((P.xB + P.xC) / 2, o.H + .2, 0), col3('#13883f'));
    g.agregaGeom(new THREE.BoxGeometry(o.L * .55, .1, W + .02), mat4(0, P.Hb - .1, 0), col3('#ffffff')); // franja blanca
  }
  if (tipo === 'narco') {
    g.agregaGeom(new THREE.BoxGeometry(.5, .1, W - .1), mat4((P.xB + P.xC) / 2 + .3, o.H + .06, 0), NEG); // barra de luces
    g.agregaGeom(new THREE.BoxGeometry(P.xC - P.r - .2, .45, W - .25), mat4((P.xC + P.r) / 2, P.Hb + .05, 0), col3('#111')); // lona de la caja
    g.agregaGeom(new THREE.BoxGeometry(.1, .35, W * .8), mat4(P.f + .06, P.Hb - .35, 0), CROMO);
    g.agregaGeom(new THREE.BoxGeometry(.6, .06, .2), mat4(P.f - .8, P.Hb + .08, 0), CROMO);
  }
  if (tipo === 'trabajo') {
    for (const x of [P.xC - .4, P.r + .3]) for (const s of [-1, 1]) g.agregaGeom(new THREE.BoxGeometry(.07, .8, .07), mat4(x, P.Hb + .4, s * (W / 2 - .1)), col3('#666'));
    g.agregaGeom(new THREE.BoxGeometry(P.xC - P.r - .4, .07, W - .1), mat4((P.xC + P.r) / 2, P.Hb + .82, 0), col3('#666')); // burrera
    g.agregaGeom(new THREE.BoxGeometry(P.xC - P.r + 1.4, .08, .5), mat4((P.xC + P.r) / 2 + .6, P.Hb + .9, 0), col3('#c8a200')); // escalera
    g.agregaGeom(new THREE.BoxGeometry(.8, .5, W - .3), mat4(P.xC - .6, P.Hb + .25, 0), col3('#9e1b1b')); // caja de herramientas
    g.agregaGeom(new THREE.BoxGeometry(.6, .45, .6), mat4(P.r + .9, P.Hb + .2, .3), col3('#b07d48'));
    g.agregaGeom(new THREE.BoxGeometry(.3, .14, .3), mat4((P.xB + P.xC) / 2, o.H + .07, 0), col3('#ff8c00')); // torreta
  }
  if (tipo === 'lujo') {
    for (const s of [-1, 1]) g.agregaGeom(new THREE.BoxGeometry(P.xB - P.xC, .05, .05), mat4((P.xB + P.xC) / 2, o.H + .05, s * (W / 2 - .2)), CROMO);
    g.agregaGeom(new THREE.BoxGeometry(o.L * .8, .05, W + .02), mat4(0, P.Hb - .05, 0), CROMO);
  }
  if (o.forma === 'bus') {
    const franja = tipo === 'optibus' ? col3('#1f8a4c') : col3(elige(['#1d4e89', '#c1121f', '#f77f00', '#2a9d8f']));
    g.agregaGeom(new THREE.BoxGeometry(o.L + .02, .35, W + .03), mat4(0, P.Hb - .1, 0), franja);
    g.agregaGeom(new THREE.BoxGeometry(o.L + .02, .12, W + .03), mat4(0, o.H - .2, 0), franja);
    g.agregaGeom(new THREE.BoxGeometry(.06, .35, W * .7), mat4(P.f + .03, o.H - .25, 0), col3('#111')); // letrero de ruta
    g.agregaGeom(new THREE.BoxGeometry(o.L * .5, .25, W * .6), mat4(-o.L * .1, o.H + .12, 0), col3('#d9d9d9')); // clima
  }
  return g;
}
const MAT_AUTO = new THREE.MeshLambertMaterial({ vertexColors: true });
// "Caja de imágenes": si existe arte del vehículo, se usan fotos en 5 caras
function cajaArte(prefijo, L, W, H) {
  if (!hayArte(prefijo + '-lado')) return null;
  const grp = new THREE.Group();
  const M = k => new THREE.MeshLambertMaterial({ map: texRecorte(hayArte(prefijo + '-' + k) ? prefijo + '-' + k : prefijo + '-lado'), alphaTest: .45, side: THREE.DoubleSide });
  const lado = new THREE.PlaneGeometry(L, H);
  const a = new THREE.Mesh(lado, M('lado')); a.position.set(0, H / 2, W / 2); grp.add(a);
  const b = new THREE.Mesh(lado, M('lado')); b.position.set(0, H / 2, -W / 2); b.scale.x = -1; b.rotation.y = Math.PI; b.scale.x = 1; grp.add(b);
  if (hayArte(prefijo + '-frente')) { const f = new THREE.Mesh(new THREE.PlaneGeometry(W, H), M('frente')); f.position.set(L / 2, H / 2, 0); f.rotation.y = Math.PI / 2; grp.add(f); }
  if (hayArte(prefijo + '-atras')) { const f = new THREE.Mesh(new THREE.PlaneGeometry(W, H), M('atras')); f.position.set(-L / 2, H / 2, 0); f.rotation.y = -Math.PI / 2; grp.add(f); }
  if (hayArte(prefijo + '-arriba')) { const f = new THREE.Mesh(new THREE.PlaneGeometry(L, W), M('arriba')); f.position.set(0, H * .97, 0); f.rotation.x = -Math.PI / 2; grp.add(f); }
  return grp;
}
function mallaVehiculo(tipo, color) {
  const o = TIPOS[tipo];
  const arte = cajaArte('auto-' + tipo, o.L, o.W, o.H + (o.taxi ? .25 : 0));
  if (arte) return arte;
  return geoVehiculo(tipo, color).malla(MAT_AUTO);
}
function mallaOptibus() { // dos cuerpos articulados
  const grp = new THREE.Group();
  const arte = hayArte('optibus-lado');
  for (let k = 0; k < 2; k++) {
    const seg = arte ? cajaArte('optibus', 8.8, 2.55, 3.25) : geoVehiculo('optibus', '#f2f2f2', { L: 8.8 }).malla(MAT_AUTO);
    if (!arte) for (const s of [-1, 1]) {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(4, .6), new THREE.MeshBasicMaterial({ map: texLetrero('OPTIBÚS  SIT León', { fondo: '#1f8a4c', borde: false, w: 512, h: 77 }) }));
      m.position.set(-.5, 1.15, s * 1.29); if (s < 0) m.rotation.y = Math.PI; seg.add(m);
    }
    grp.add(seg);
  }
  const fuelle = new THREE.Mesh(new THREE.BoxGeometry(1.1, 2.7, 2.35).translate(0, 1.35, 0), new THREE.MeshLambertMaterial({ color: 0x2a2a2a })); grp.add(fuelle);
  grp.userData.art = true; return grp;
}

// ============================================================
//  TRÁFICO
// ============================================================
const TRAF = [];
let traficoOn = localStorage.getItem('leon-trafico') !== '0';
const SOMBRAS = { mesh: null, n: 0 };
function creaTrafico() {
  const N = LIG ? 55 : 110;
  const normales = CARRILES.filter(l => !l.bus && l.c.tipo !== 'rampa' || (l.c.tipo === 'rampa'));
  const total = normales.reduce((a, l) => a + l.c.L, 0);
  const pick = () => { let t = R() * total; for (const l of normales) { t -= l.c.L; if (t <= 0) return l; } return normales[0]; };
  const nuevo = (tipo, carril, s, extra = {}) => {
    const o = TIPOS[tipo];
    const col = tipo === 'optibus' ? null : elige(o.colores), g = tipo === 'optibus' ? mallaOptibus() : mallaVehiculo(tipo, col);
    scene.add(g);
    const v = { tipo, g, col, carril, s, v: carril.c.vmax * .6, vmax: carril.c.vmax * entre(.8, 1.08) * (tipo === 'narco' ? 1.15 : tipo === 'camion' ? .8 : 1), largo: tipo === 'optibus' ? 18.5 : o.L, ancho: o.W, espera: 0, golpe: 0, x: 0, z: 0, y: 0, hx: 1, hz: 0, ...extra };
    carril.coches.push(v); TRAF.push(v); return v;
  };
  for (let k = 0; k < N; k++) {
    const l = pick(); if (l.bus) continue; const s = entre(10, l.c.L - 10);
    if (l.coches.some(c => Math.abs(c.s - s) < 14)) continue;
    nuevo(tipoAlAzar(), l, s);
  }
  // la glorieta del ovni siempre con autos dando vuelta
  for (const l of CARRILES.filter(l => l.c.cerrado && !l.c.central)) for (let k = 0; k < (LIG ? 2 : 4); k++) nuevo(tipoAlAzar(), l, l.c.L * (k + R() * .3) / (LIG ? 2 : 4));
  // Central de Autobuses: siempre con taxis y camiones dando la vuelta adentro de la media luna (Jorge 10-dic)
  for (const l of CARRILES.filter(l => l.c.central)) { const n = LIG ? 3 : 5; for (let k = 0; k < n; k++) nuevo(k % 3 === 2 ? 'camion' : 'taxi', l, l.c.L * (k + R() * .3) / n, { vmax: 7 }); }
  // calles que SIEMPRE tienen tráfico (Calle del Hambre, Jorge 10-dic): sus autos vuelven a salir al principio de la misma calle
  for (const l of CARRILES.filter(l => l.c.siempre)) { const n = LIG ? 2 : 3; for (let k = 0; k < n; k++) nuevo(tipoAlAzar(), l, l.c.L * (k + .2 + R() * .3) / n, { fijo: true, vmax: 6 }); }
  // camiones de pasajeros (carril derecho de boulevares grandes)
  const derechos = CARRILES.filter(l => !l.bus && ['lm', 'calzada', 'blvd', 'canaveral', 'canaveralSur'].includes(l.c.tipo) && Math.abs(l.off) === Math.max(...l.c.pf.carriles.filter(q => !q[2]).map(q => Math.abs(q[0]))));
  for (let k = 0; k < (LIG ? 4 : 8); k++) { const l = elige(derechos); nuevo('camion', l, entre(20, l.c.L - 20), { paradaCada: 420 }); }
  // Optibús en el carril confinado
  for (const l of CARRILES.filter(l => l.bus)) for (let k = 0; k < (LIG ? 2 : 3); k++) nuevo('optibus', l, l.c.L * (k + .3) / (LIG ? 2 : 3), { vmax: 15 });
  // ---- HORA PICO (Jorge 10-dic): autos extra que solo salen a ciertas horas y se amontonan antes de algunos entronques ----
  const ej = TRAZO.ejes, finCalz = ej.calzada[ej.calzada.length - 1], malecon = TRAZO.lugares.puenteAmor.c;
  const villa = TRAZO.lugares.cruceVilla.c, jat = [oX(3900), oZ(1020)], mil = [oX(5380), oZ(420)];
  const hot = LIG ? [finCalz, ej.vasco[0], mil] : [finCalz, ej.vasco[0], villa, jat, mil, ej.calzada[0], malecon];   // Calzada×Vasco, Vasco×López Mateos, (Francisco Villa×LM), (Juan Alonso×LM), Milenio×Aeropuerto, (Arco), (Calzada×Malecón)
  const cand = [];
  for (const l of CARRILES) { if (l.bus || l.c.tipo === 'rampa' || l.c.cerrado) continue;
    for (const [hx, hz] of hot) { let bi = -1, bd = 1e9; for (let i = 0; i < l.c.n; i++) { const d = Math.hypot(l.c.X[i] - hx, l.c.Z[i] - hz); if (d < bd) { bd = d; bi = i; } }
      if (bd > 30) continue; const sh = l.c.S[bi], ini = sh - l.dir * 260, fin = sh - l.dir * 25;     // tramo ANTES del entronque, en el sentido del carril
      if (Math.min(ini, fin) < 5 || Math.max(ini, fin) > l.c.L - 5) continue; cand.push({ l, a: Math.min(ini, fin), b: Math.max(ini, fin), cab: fin }); } }
  const E = cand.length ? (LIG ? 70 : 150) : 0;
  for (let k = 0; k < E; k++) { const z = cand[k % cand.length]; const v = nuevo(tipoAlAzar(), z.l, entre(z.a, z.b)); v.pico = z; v.vmax *= .7; desactivaPico(v); PICO.extras.push(v); }
  // estacionamiento de Altacia: sus autos también son autos del tráfico (js/estacionamiento.js)
  creaLote();
  // patrullas de la Policía de León (js/policia.js)
  creaPolicia();
  // una vez cada 10 juegos: manifestación por Palestina cerca del Centro (js/manifestacion.js)
  creaManifestacion();
  // sombras redondas (una sola malla instanciada)
  const tx = new THREE.CanvasTexture(lienzo(64, 64, (x) => { const g = x.createRadialGradient(32, 32, 4, 32, 32, 32); g.addColorStop(0, 'rgba(0,0,0,.55)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); }));
  SOMBRAS.mesh = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: tx, transparent: true, depthWrite: false }), TRAF.length + 1);
  SOMBRAS.mesh.frustumCulled = false; scene.add(SOMBRAS.mesh);
  aplicaTraficoVisible();
}
function aplicaTraficoVisible() { for (const v of TRAF) v.g.visible = traficoOn && v.activo !== false; for (const k in EST.inst) EST.inst[k].visible = traficoOn; if (EST.cajaIM) EST.cajaIM.visible = traficoOn; }
// ---- hora pico: cuántos autos extra según la hora del reloj del juego ----
const PICO = { extras: [], t: 0 };
function trapecio(h, a, b, c, d) { return h <= a || h >= d ? 0 : h < b ? (h - a) / (b - a) : h <= c ? 1 : (d - h) / (d - c); }
function factorPico(h) { return Math.max(trapecio(h, 6.33, 6.67, 8, 8.33), .55 * trapecio(h, 13.75, 14, 15, 15.25), .8 * trapecio(h, 17.75, 18, 19.5, 19.75)); }
function desactivaPico(v) { v.activo = false; v.g.visible = false; v.x = v.z = 1e7; v.y = -100; const i = v.carril.coches.indexOf(v); if (i >= 0) v.carril.coches.splice(i, 1); }
function activaPico(v) {
  const z = v.pico, l = z.l;
  for (let q = 0; q < 34; q++) { const s = z.cab - l.dir * q * 7.6; if (s < z.a || s > z.b) break;   // se forman en fila desde el entronque hacia atrás
    if (l.coches.some(c => Math.abs(c.s - s) < 7)) continue;
    const p = l.c.en(s, l.off, {}); if (Math.hypot(p.x - JUG.x, p.z - JUG.z) < 60) continue;
    v.carril = l; v.s = s; v.v = 0; v.activo = true; l.coches.push(v); return true; }
  return false;
}
function actualizaPico(dt) {
  if (!PICO.extras.length || (PICO.t -= dt) > 0) return; PICO.t = .5;
  const meta = Math.round(PICO.extras.length * factorPico(CICLO.hora));
  let act = PICO.extras.filter(v => v.activo).length;
  for (const v of PICO.extras) {
    if (act < meta && !v.activo) { if (activaPico(v)) act++; }
    else if (act > meta && v.activo && Math.hypot(v.x - camera.position.x, v.z - camera.position.z) > 160) { desactivaPico(v); act--; }
  }
}

const _m4 = new THREE.Matrix4(), _q = new THREE.Quaternion(), _v3 = new THREE.Vector3(), _s3 = new THREE.Vector3(), _yUp = new THREE.Vector3(0, 1, 0);
function progreso(v) { return v.s * v.carril.dir; }
function respawn(v) {
  if (v.poli) { poliRespawn(v); return; }
  if (v.esLote || v.lot) { loteRespawn(v); return; }
  if (v.vaLot) { if (v.vaLot.res === v) v.vaLot.res = null; v.vaLot = null; v.vmax = v.vmax0 || v.vmax; }
  if (v.pico) { const i = v.carril.coches.indexOf(v); if (i >= 0) v.carril.coches.splice(i, 1); v.activo = false; v.g.visible = false; if (!activaPico(v)) desactivaPico(v); return; }
  for (let k = 0; k < 6; k++) {
    const l = v.tipo === 'optibus' || v.fijo ? v.carril : (v.tipo === 'camion' ? v.carril : elige(CARRILES.filter(q => !q.bus)));
    const s = l.dir > 0 ? 3 : l.c.L - 3;
    const p = l.c.en(s, l.off, {});
    const lejos = Math.hypot(p.x - JUG.x, p.z - JUG.z) > 180;
    if ((lejos || k === 5) && !l.coches.some(c => Math.abs(c.s - s) < 16)) {
      const i = v.carril.coches.indexOf(v); if (i >= 0) v.carril.coches.splice(i, 1);
      v.carril = l; v.s = s; v.v = l.c.vmax * .5; l.coches.push(v); return;
    }
  }
}
function actualizaTrafico(dt, t) {
  if (!traficoOn) { SOMBRAS.mesh.count = 1; return; }
  actualizaPico(dt);
  for (const l of CARRILES) if (l.coches.length > 1) l.coches.sort((a, b) => progreso(a) - progreso(b));
  const jp = JUG.proy;
  let ns = 0;
  for (const l of CARRILES) {
    const arr = l.coches;
    for (let k = 0; k < arr.length; k++) {
      const v = arr[k], dir = l.dir, c = l.c;
      if (v.lot) continue;   // está entrando o saliendo del estacionamiento de Altacia: lo mueve actualizaLote
      let objetivo = v.vmax;
      // auto de enfrente
      const sig = arr[k + 1];
      if (sig) { const gap = (sig.s - v.s) * dir - (sig.largo + v.largo) / 2; objetivo = Math.min(objetivo, Math.max(0, (gap - 3) * .9)); }
      // el jugador enfrente en el mismo carril
      const pj = jp.get(c);
      v.teEstorbo = false;
      if (pj && Math.abs(pj.lat - l.off) < 2.3 && Math.abs(JUG.y - pj.y) < 2.5) {
        const gap = (pj.s - v.s) * dir - v.largo / 2 - 2.4;
        if (gap > -1 && gap < 45 && !(v.embiste > 0)) objetivo = Math.min(objetivo, Math.max(0, (gap - 2.5) * .8));
        if (gap > -1 && gap < 14 && JUG.kmh < 12) v.teEstorbo = true;   // le estás estorbando
      }
      // te pita si le estorbas un rato
      if (v.teEstorbo && !(v.retro > 0) && !(v.embiste > 0)) { v.bloq = (v.bloq || 0) + dt; if (v.bloq > 2.2 && !(v.pitoT > 0)) { pitazo(v.x, v.z, v.tipo === 'camion' ? 2 : 0); v.pitoT = entre(3.5, 6); } }
      else v.bloq = 0;
      if (v.pitoT > 0) v.pitoT -= dt;
      if (v.embiste > 0) { v.embiste -= dt; objetivo = Math.max(objetivo, 7); }
      // semáforos y cruces
      for (const pa of l.paradas) {
        const d = (pa.s - v.s) * dir; if (d < -2) continue; if (d > 60) break;
        if (pa.cr.semaforo) {
          const st = luz(pa.cr, pa.grupo, t);
          if (st === 'r' || (st === 'a' && d > 9)) objetivo = Math.min(objetivo, Math.sqrt(Math.max(0, d - 1) * 5));
        } else if (pa.cr.cam.some(e => e.c.prio > c.prio)) {
          if (d < 22) objetivo = Math.min(objetivo, 5 + d * .4);
        }
        break;
      }
      // calle cerrada (manifestación): se paran antes de las vallas y, si nadie los ve, se van por otro lado
      if (l.cierre) { const zc = l.cierre, sStop = dir > 0 ? zc.s0 - 3 : zc.s1 + 3, d = (sStop - v.s) * dir;
        if (d > -2 && d < 70) { objetivo = Math.min(objetivo, Math.sqrt(Math.max(0, d - 1) * 4)); if (v.v < .3) { v.tCierre = (v.tCierre || 0) + dt; if (v.tCierre > 10 && Math.hypot(v.x - camera.position.x, v.z - camera.position.z) > 180) { v.tCierre = 0; respawn(v); continue; } } } }
      // Optibús: estaciones; camión: paradas
      if (v.tipo === 'optibus') {
        for (const e of ESTACIONES) { const d = (e.s - v.s) * dir; if (d > 0 && d < 40 && v.ultima !== e) { objetivo = Math.min(objetivo, Math.sqrt(Math.max(0, d - .5) * 3)); if (d < 1.2) { v.espera = 7; v.ultima = e; } } }
      } else if (v.paradaCada && PARADAS_FIJAS.some(pf => pf.c === c)) { // camino con parada fija (Cañaveral: la primaria)
        for (const pf of PARADAS_FIJAS) { if (pf.c !== c) continue; const d = (pf.s - v.s) * dir; if (d > 0 && d < 40 && v.ultima !== pf) { objetivo = Math.min(objetivo, Math.sqrt(Math.max(0, d - .5) * 3)); if (d < 1.2) { v.espera = 6; v.ultima = pf; } } }
      } else if (v.paradaCada) {
        const d = v.paradaCada - ((v.s * dir) % v.paradaCada + v.paradaCada) % v.paradaCada;
        const pS = c.en(v.s + d * dir, 0, {}), cercaOvni = Math.hypot(pS.x - GLO.x, pS.z - GLO.z) < 140; // nunca en la glorieta ni a la entrada
        if (d < 30 && !cercaOvni && v.ultimaP !== Math.floor(v.s * dir / v.paradaCada)) { objetivo = Math.min(objetivo, Math.sqrt(Math.max(0, d - .5) * 3)); if (d < 1.2) { v.espera = 6; v.ultimaP = Math.floor(v.s * dir / v.paradaCada) + 1; } }
      }
      if (v.retro > 0) { v.retro -= dt; v.v = 0; v.s -= 2.6 * dir * dt; objetivo = 0; }   // se echa para atrás para dejarte
      if (v.espera > 0) { v.espera -= dt; objetivo = 0; }
      if (v.golpe > 0 && !(v.embiste > 0)) { v.golpe -= dt; objetivo = 0; }
      v.v += clamp(objetivo - v.v, -9 * dt, 3.2 * dt); if (v.v < 0) v.v = 0;
      v.s += v.v * dir * dt;
      if (c.cerrado) v.s = (v.s % c.L + c.L) % c.L;   // en la glorieta sigue dando vueltas
      else if (v.s > c.L - 1 || v.s < 1) { respawn(v); continue; }
      // posición y orientación
      const p = c.en(v.s, l.off, _pp);
      v.x = p.x; v.z = p.z; v.y = p.y; v.hx = p.tx * dir; v.hz = p.tz * dir;
      const d2 = (p.x - camera.position.x) ** 2 + (p.z - camera.position.z) ** 2;
      const vis = d2 < VISTA * VISTA * .7; v.g.visible = vis;
      if (!vis) continue;
      if (v.tipo === 'optibus') {
        const [a, b] = v.g.children;
        const yaw = Math.atan2(-v.hz, v.hx);
        a.position.set(p.x + v.hx * 4.6, p.y, p.z + v.hz * 4.6); a.rotation.y = yaw;
        const q = c.en(v.s - dir * 4.9, l.off, _pp2); const yaw2 = Math.atan2(-q.tz * dir, q.tx * dir);
        b.position.set(q.x, q.y, q.z); b.rotation.y = yaw2;
        v.g.children[2].position.set(p.x - v.hx * .2, p.y + .35, p.z - v.hz * .2); v.g.children[2].rotation.y = yaw;
      } else {
        v.g.position.set(p.x, p.y, p.z); v.g.rotation.y = Math.atan2(-v.hz, v.hx);
      }
      if (ns < SOMBRAS.mesh.count && d2 < 250 * 250) {
        _q.setFromAxisAngle(_yUp, Math.atan2(-v.hz, v.hx)); _m4.compose(_v3.set(p.x, p.y + .04, p.z), _q, _s3.set(v.largo * 1.15, 1, v.ancho * 1.5));
        SOMBRAS.mesh.setMatrixAt(ns++, _m4);
      }
    }
  }
  ns = actualizaLote(dt, ns);
  // sombra del jugador
  _q.setFromAxisAngle(_yUp, Math.atan2(-JUG.fz, JUG.fx)); _m4.compose(_v3.set(JUG.x, JUG.yPiso + .04, JUG.z), _q, _s3.set(5.2, 1, 2.9));
  SOMBRAS.mesh.setMatrixAt(ns++, _m4);
  SOMBRAS.mesh.count = ns; SOMBRAS.mesh.instanceMatrix.needsUpdate = true;
}
const _pp = {}, _pp2 = {};

// ---------- Cuando TÚ pitas a un auto que te estorba (o al que tú le estorbas) ----------
// 1 de cada 3 se echa para atrás, 1 de cada 3 te pita de vuelta más fuerte, 1 de cada 3 te embiste para pasar él.

function respondePitazo() {
  let mejor = null, md = 30;
  const fx = Math.sin(JUG.h), fz = -Math.cos(JUG.h);
  for (const v of TRAF) {
    if (v.volc || v.tipo === 'optibus' || v.lot || v.activo === false || Math.abs(v.y - JUG.y) > 2.5) continue;
    const dx = v.x - JUG.x, dz = v.z - JUG.z, d = Math.hypot(dx, dz); if (d > md) continue;
    const delante = (dx * fx + dz * fz) > 0 && v.v < 3;                 // el que te estorba enfrente, parado
    if (!(v.teEstorbo || delante)) continue;
    mejor = v; md = d;
  }
  if (!mejor || mejor.reaccionT > 0) return;
  const v = mejor; v.reaccionT = 3; v.bloq = 0;
  const r = Math.floor(Math.random() * 3);   // 1/3 cada reacción
  if (r === 0) { v.retro = 2.2; v.pitoT = 5; aviso('El otro conductor se echa para atrás'); }
  else if (r === 1) { setTimeout(() => pitazo(v.x, v.z, 1), 350); v.pitoT = 5; aviso('¡Te pitan de vuelta más fuerte!'); }
  else { setTimeout(() => { v.embiste = 3.5; v.golpe = 0; v.espera = 0; }, 500); pitazo(v.x, v.z, 1); aviso('¡Se enojó! Te va a aventar el carro para pasar'); }
}
function tickReacciones(dt) { for (const v of TRAF) if (v.reaccionT > 0) v.reaccionT -= dt; }
