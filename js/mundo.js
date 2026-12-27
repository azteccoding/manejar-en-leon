'use strict';
// ============================================================
//  MUNDO: trazo de León, suelo, edificios, monumentos
// ============================================================
const MAT_VC = new THREE.MeshLambertMaterial({ vertexColors: true });
const MAT_VC2 = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
const ZONAS = [];   // {n, sub, x, z, r}
// Rectángulos definidos en el mismo marco local que el piso de cada recinto.
// Banquetas modeladas por separado de los perfiles de calle.
const banquetasExtra = [];
function registraBanqueta(x, z, ancho, largo, ang, nombre) {
  banquetasExtra.push({ x, z, hx: ancho / 2, hz: largo / 2, c: Math.cos(ang), s: Math.sin(ang), nombre });
}
function banquetaExtra(x, z) {
  for (const r of banquetasExtra) {
    const dx = x - r.x, dz = z - r.z;
    if (Math.abs(dx * r.c - dz * r.s) <= r.hx && Math.abs(dx * r.s + dz * r.c) <= r.hz) return r.nombre;
  }
  return null;
}

const zonas55 = [];
function zona55(x0, z0, x1, z1) {
  const [x, z] = mW((x0 + x1) / 2, (z0 + z1) / 2);
  zonas55.push({ x, z, hx: Math.abs(x1 - x0) / 2, hz: Math.abs(z1 - z0) / 2,
    c: MARCO.on ? MARCO.c : 1, s: MARCO.on ? MARCO.s : 0 });
}
function enZona55(x, z) {
  for (const r of zonas55) {
    const dx = x - r.x, dz = z - r.z;
    if (Math.abs(dx * r.c - dz * r.s) <= r.hx && Math.abs(dx * r.s + dz * r.c) <= r.hz) return true;
  }
  return false;
}

const LUGARES = {}; // puntos de inicio / "ir a"
const ANIMA = [];   // funciones (dt,t) de cosas que se mueven (rueda de la fortuna, agua…)
const ESTACIONES = []; // paradas del Optibús {s}
const PARADAS_FIJAS = []; // paradas de camión fijas {c, s}: ahí se detienen los camiones de ese camino
const DEC = { vc: new GeoT(), vc2: new GeoT() };
const HITOS = [];   // monumentos y edificios que sirven de referencia: {n, x, z, h, ico, col} → marcador en el minimapa y "guía" flotante visible desde lejos // decoración junta (pocas llamadas de dibujo)

function zEnCamino(c, x) { let best = 0, bd = 1e9; for (let i = 0; i < c.n; i++) { const d = Math.abs(c.X[i] - x); if (d < bd) { bd = d; best = i; } } return { z: c.Z[best], s: c.S[best] }; }
function caminoPorNombre(n) { return CAMINOS.find(c => c.nombre === n); }

// "Mapa de Jorge": todo lo que queda al oriente del trazo real (Altacia, paso elevado, Vía Alta, Puerta del Milenio, Aeropuerto, Milenio,
// Cañaveral, glorieta del ovni, Héroes de León) conserva su dibujo y sus medidas, pero se desplaza completo (ORI.dx, ORI.dz) para colgarse del
// final del López Mateos real, que baja al sureste. Sus coordenadas se siguen escribiendo como antes y pasan por oX / oZ / oP / enOriente.
const ORI = TRAZO.oriente;
const oX = x => x + ORI.dx, oZ = z => z + ORI.dz, oP = pts => pts.map(p => [p[0] + ORI.dx, p[1] + ORI.dz, ...p.slice(2)]);
const enOriente = fn => conMarco(ORI.dx, ORI.dz, 0, fn);   // corre fn con las coordenadas originales del mapa de Jorge (sólo para bloques sin consultas a caminos)
const ALT = { x: 0, z: 0, tx: 1, tz: 0 };
const VAL = { x: 0, z: 0, s: 0 }, RET = { x: 0, z: 0 }, FAR = { x: 0, z: 0 };   // entronque del Boulevard Vicente Valtierra con el Cañaveral (esquina de la primaria)   // cruce de López Mateos con Torres Landa / Silao–León (junto a Altacia), lo llena defineMapa
const GLO = { x: oX(5260), z: oZ(-700), r: 38 }; // glorieta del ovni
const VQ = { x: 1797 };                  // Boulevard Vasco de Quiroga (entre el Forum Cultural y el Estadio León); se ajusta al trazo real en defineMapa
// Coloca una fachada frente a una calle: busca el punto del camino más cercano a 'lugar' ([x, z] o {x, z}) y devuelve el punto a 'dist' metros
// del eje, del mismo lado que el lugar, con el ángulo de una fachada que mira a la calle (ds = corrimiento a lo largo de la calle).
function frenteA(c, lugar, dist, ds = 0) {
  const lx = lugar.x !== undefined ? lugar.x : lugar[0], lz = lugar.z !== undefined ? lugar.z : lugar[1];
  let b = null; for (let i = 0; i < c.n - 1; i++) { const r = proySeg(c, i, lx, lz, {}); if (!b || r.d < b.d) b = r; }
  const lado = b.lat >= 0 ? 1 : -1, p = c.en(b.s + ds, lado * dist, {});
  return { x: p.x, z: p.z, ang: Math.atan2(p.tz * lado, -p.tx * lado), s: b.s + ds, lado, tx: p.tx, tz: p.tz, d: b.d };
}
function defineMapa() {
  // ---- TRAZO REAL (js/trazo.js, generado de OpenStreetMap): todo el mapa usa el mismo marco, oriente real = +x y norte real = -z.
  // El Centro, el Arco, la Calzada, el río, el Forum, el Estadio, la Feria y el Poliforum quedan al SUR de López Mateos (z mayor); la Zona Piel al NORTE.
  // El trazo va a escala 1:1 desde el Centro hasta pasar el Boulevard Paseo de Jerez; de ahí al oriente sigue el mapa de Jorge (desplazado, ver ORI).
  const T = TRAZO, E = T.ejes;
  VQ.x = E.vasco[0][0];
  // ---- Boulevard Adolfo López Mateos (carretera 45, con carril confinado del Optibús): baja en diagonal del noroeste (norte del Centro) al sureste,
  //      pasa el Estadio, la Feria, Francisco Villa, Barrio de Guadalupe, San Pedro y Paseo de Jerez; una curva amplia lo une con el tramo de Altacia ----
  const LM = new Camino('Boulevard Adolfo López Mateos', 'lm', [...E.lm, ...ORI.union, ...oP([[3960, 1014], [5260, 1000], [6760, 990]])]);
  const zLM = x => zEnCamino(LM, x).z;
  // ---- Calles del Centro con su geometría real: Madero (pasa frente al Expiatorio y llega al Arco), 5 de Febrero, Pedro Moreno, Álvaro Obregón,
  //      Hidalgo, Hermanos Aldama, Zaragoza, 13 de Septiembre, Juan Valle, Progreso, Prado… y las de atrás del Forum (San Francisco, La Tota Carbajal) ----
  for (const n in T.calles) new Camino(n, 'calle', T.calles[n]);
  const MADERO = caminoPorNombre('Calle Francisco I. Madero');
  // ---- Calzada de los Héroes: nace en el Arco (donde llegan Madero, Progreso y Dr. Hernández Álvarez) y corre al oriente, paralela a López Mateos
  //      y al SUR de él, con su paseo de cantera al centro; cruza el Malecón por el Puente del Amor y termina en Vasco de Quiroga, junto al Forum ----
  const CZ = new Camino('Calzada de los Héroes', 'calzada', E.calzada, { paso: 5 });
  // ---- Río de los Gómez: canal hundido con un malecón (calle) en cada orilla; cruza López Mateos, corre entre el boulevard y la Calzada y cruza la Calzada ----
  rioDefineCaminos(CZ, LM);
  // ---- Boulevard Vasco de Quiroga: cruza López Mateos; al sur separa el Forum Cultural (poniente) del Estadio León (oriente) ----
  new Camino('Boulevard Vasco de Quiroga', 'blvd', [[1905, 790], [1855, 902], [1818, 962], ...E.vasco]);
  // ---- Boulevard Hilario Medina: sale de López Mateos hacia el NORTE; ahí está la Zona Piel (enfrente de la Calzada y del Forum) ----
  new Camino('Boulevard Hilario Medina', 'blvd', E.hilario);
  // ---- Central de Autobuses: vuelta CIRCULABLE adentro de la media luna (lazo cerrado con dos accesos desde Hilario Medina; Jorge 10-dic).
  //      Mismo marco local que el edificio (ver construyeEdificios): +z local = hacia el boulevard, cuyo eje queda en z = +12 ----
  { const q = frenteA(caminoPorNombre('Boulevard Hilario Medina'), [1560, 470], 12), c = Math.cos(q.ang), sn = Math.sin(q.ang);
    const W = ([lx, lz]) => [q.x + lx * c + lz * sn, q.z - lx * sn + lz * c];
    const lazo = [[-52, -14], [-26, -14], [0, -14], [26, -14], [52, -14], [57, -21]];
    for (const t of [1.2, .8, .4, 0, -.4, -.8, -1.2]) lazo.push([50 * Math.sin(t), -8 - 50 * Math.cos(t)]);
    lazo.push([-57, -21]);
    new Camino('Central de Autobuses', 'calle', lazo.map(W), { cerrado: true, paso: 4 }).central = true;
    for (const lx of [-40, 40]) new Camino('Acceso Central de Autobuses', 'calle', [W([lx, 12]), W([lx, -14])]); }
  // ---- Calles reales al oriente de Vasco de Quiroga: Boulevard Francisco Villa (cruza López Mateos entre la Feria y el Poliforum, y baja hacia Explora),
  //      Paseo de los Niños (continuación de Vasco de Quiroga: rodea la Feria y Explora hasta Francisco Villa), Barrio de Guadalupe / Pradera,
  //      San Pedro y Paseo de Jerez ----
  for (const k of ['guadalupe', 'pradera', 'sanPedro']) { const q = frenteA(LM, E[k][0], 0); E[k][0] = [q.x, q.z]; }   // los entronques en T arrancan justo sobre el eje del boulevard del juego
  for (const k in T.ejesEste) new Camino(T.ejesEste[k][0], T.ejesEste[k][1], E[k], { paso: LIG ? (k === 'ninos' ? 6 : 9) : 5 }).este = true;   // en calidad ligera van con menos tramos, árboles y postes (ver sembrar)
  // Templo Expiatorio: su marco local va sobre Madero, frente al contorno real del templo; Zaragoza y 13 de Septiembre cierran la manzana
  { const q = frenteA(MADERO, T.lugares.expiatorio.c, 0), esquina = n => T.calles[n].reduce((b, p) => { const r = frenteA(MADERO, p, 0); return !b || r.d < b.d ? r : b; }, null).s;
    const sZ = esquina('Calle Gral. I. Zaragoza'), s13 = esquina('Calle 13 de Septiembre'); EXP.s = q.s;
    // Madero se trazó del Arco hacia la Plaza (s crece al poniente): el +z local del templo apunta al oriente (hacia el Arco)
    Object.assign(EXP, { mx: q.x, mz: q.z, mang: Math.atan2(-q.tx, -q.tz), zZar: EXP.z - Math.abs(sZ - q.s), z13: EXP.z + Math.abs(q.s - s13) - 6.5 }); }
  // semáforos: los nodos reales de OpenStreetMap, más las puntas de la Calzada y los entronques del mapa de Jorge
  LUCES_EN.push(...T.semaforos, E.calzada[0], E.calzada[E.calzada.length - 1], E.vasco[0], E.hilario[0],
    ...oP([[3900, 1015], [5260, 1000], [6760, 990], [5380, 420], [6760, 395], [6000, -1035], [6760, -1000], [4400, -660]]));
  // ================= MAPA DE JORGE (desplazado con oX / oZ / oP; GLO ya viene desplazado) =================
  new Camino('Boulevard Juan Alonso de Torres', 'blvd', [[oX(3900), zLM(oX(3900))], ...oP([[3905, 200], [3900, -640]])]);
  // ---- Altacia (trazo real, 10-dic): el López Mateos sigue en diagonal al sureste; en el cruce con el Boulevard Juan José Torres Landa
  //      (llega del poniente-surponiente) y la Carretera Silao–León (sale al norte-nororiente) hay un PASO ELEVADO que brinca el boulevard
  //      junto al estacionamiento de Altacia (desde arriba se ve todo el estacionamiento, como en la foto de Jorge) ----
  { const q = frenteA(LM, [5150, 3410], 0); ALT.x = q.x; ALT.z = q.z; ALT.tx = q.tx; ALT.tz = q.tz;
    const dW = [-.978, -.207], dN = [.335, -.942], I = [q.x, q.z], T = 75, Y = 7.6;
    const en = (d, t) => [I[0] + d[0] * t, I[1] + d[1] * t];
    const sube = t => t >= T + 230 ? 0 : t <= T + 40 ? Y : Y * (.5 + .5 * Math.cos(Math.PI * (t - T - 40) / 190));   // rampa suave de 190 m
    const pa = [], A = en(dW, T), B = en(dN, T);
    for (const t of [T + 260, T + 230, T + 190, T + 150, T + 110, T + 70, T + 40, T + 15]) pa.push([...en(dW, t), sube(t)]);
    for (let k = 0; k <= 6; k++) { const u = k / 6, a = (1 - u) * (1 - u), b = 2 * u * (1 - u), c = u * u; pa.push([a * A[0] + b * I[0] + c * B[0], a * A[1] + b * I[1] + c * B[1], Y]); }
    for (const t of [T + 15, T + 40, T + 70, T + 110, T + 150, T + 190, T + 230, T + 260]) pa.push([...en(dN, t), sube(t)]);
    new Camino('Paso elevado de Altacia', 'rampa', pa, { paso: 3 });
    // Jorge (10-dic): desde Mulza / Boulevard Delta (~1 km pasando Altacia) la carretera 45 ya no se llama López Mateos sino BOULEVARD AEROPUERTO, hasta Silao
    const sDelta = q.s + 980; LM.sDelta = sDelta;
    LM.nombreEn = (x, z, s) => (s !== undefined ? s : frenteA(LM, [x, z], 0).s) > sDelta ? 'Boulevard Aeropuerto' : 'Boulevard Adolfo López Mateos';
    ALT.oeste = en(dW, T + 260); ALT.norte = en(dN, T + 260);
    new Camino('Boulevard Juan José Torres Landa', 'blvd', [en(dW, 1500), en(dW, 900), ALT.oeste]);
    new Camino('Carretera Silao–León', 'blvd', [ALT.norte, en(dN, 900), en(dN, 1500)]); }
  // ---- Glorieta del Ovni de agua (Cañaveral / Calle San Nicolás): centro GLO, radio 38 m, sentido antihorario ----
  const pts = []; for (let k = 0; k < 24; k++) { const a = k / 24 * Math.PI * 2; pts.push([GLO.x + Math.cos(a) * GLO.r, GLO.z - Math.sin(a) * GLO.r]); }
  new Camino('Glorieta del Ovni', 'glorieta', pts, { cerrado: true, paso: 4 });
  // Boulevard Aeropuerto: sale de la carretera 45 (López Mateos) junto a la Puerta del Milenio y llega al Boulevard Milenio;
  // del Milenio sale el Cañaveral en diagonal hasta la glorieta del ovni (mapas de Jorge, 9-dic)
  new Camino('Boulevard Aeropuerto', 'blvd', oP([[5260, 1000], [5272, 760], [5330, 520], [5380, 420]]));
  new Camino('Boulevard Milenio', 'blvd', oP([[4700, 450], [5380, 420], [6000, 405], [6760, 395]]));
  new Camino('Eje Metropolitano', 'blvd', oP([[6760, 1300], [6760, -1000], [6740, -2400]]));
  // ---- Zona del ovni calcada del mapa de Google de Jorge (10-dic): glorieta con 4 brazos principales ----
  //   Boulevard Cañaveral: NE (hacia el Eje Metropolitano) y SO (hacia el Milenio) · Calle San Nicolás: NO y SE
  const d45 = GLO.r * Math.SQRT1_2;
  new Camino('Calle San Nicolás', 'calle', [[GLO.x - d45, GLO.z - d45], ...oP([[5150, -810], [5040, -920]])]);
  new Camino('Calle San Nicolás', 'calle', [[GLO.x + d45, GLO.z + d45], ...oP([[5380, -580], [5500, -460]])]);
  // ---- Boulevard Cañaveral (inaugurado 18-ago-2026): 1.5 km, 3 carriles por sentido, concreto hidráulico, ciclovía bidireccional ----
  const CAN = new Camino('Boulevard Cañaveral', 'canaveral', [[GLO.x + d45, GLO.z - d45], ...oP([[5400, -840], [5520, -950], [5640, -1015], [6000, -1035], [6760, -1000]])]);
  new Camino('Boulevard Cañaveral', 'canaveralSur', [...oP([[5380, 420], [5360, 0], [5300, -420]]), [GLO.x, GLO.z + GLO.r]]).sur = true; // tramo sur: del Milenio a la glorieta, con andador para correr en el camellón
  // ---- Boulevard Vicente Valtierra: NO llega a la glorieta; entronca con el Cañaveral más adelante (yendo desde el ovni), en la esquina de la
  //      Escuela Primaria Miguel Hidalgo, que queda a la IZQUIERDA del Cañaveral antes del cruce (mapa de Jorge, 10-dic) ----
  { const xV = oX(5560), pV = [xV, zEnCamino(CAN, xV).z]; VAL.x = pV[0]; VAL.z = pV[1]; VAL.s = zEnCamino(CAN, xV).s;
    new Camino('Boulevard Vicente Valtierra', 'blvd', [...oP([[3900, -640], [4600, -660], [4880, -990], [5200, -1170], [5430, -1190]]), pV]); }
  // ---- Entronque y RETORNO del Cañaveral (mapa de Jorge, 10-dic): unos 440 m después de Valtierra (yendo desde el ovni), a la derecha
  //      sale la Calle Héroes de Izúcar y a la izquierda la Calle Héroes Bélicos (junto a la Taquería Arandas Jalisco);
  //      ahí mismo el camellón está abierto para dar la vuelta en U ----
  { const sJ = zEnCamino(CAN, oX(6000)).s, J = CAN.en(sJ, 0, {});
    CAN.andador = [sJ - 10, Math.min(CAN.L - 30, sJ + 650)];   // Jorge (10-dic): desde la taquería hacia el nororiente el camellón también lleva andador
    // Héroes de Izúcar (mapa de Jorge, 10-dic): avenida con camellón que baja del entronque hasta Vicente Valtierra; a medio camino la cruza el
    // Camino a Pirules (sale del Cañaveral) y en esa esquina está la Farmacia Guadalajara. Valtierra CRUZA el Cañaveral y sigue hasta Izúcar.
    const ang = a => { const c0 = Math.cos(a), s0 = Math.sin(a); return [J.tx * c0 - J.tz * s0, J.tx * s0 + J.tz * c0]; };   // rumbo girado respecto al Cañaveral
    const dI = ang(2.58), M = [J.x + dI[0] * 505, J.z + dI[1] * 505], PI = [J.x + dI[0] * 233, J.z + dI[1] * 233];
    new Camino('Calle Héroes de Izúcar', 'avenida', [[J.x, J.z], PI, M]);
    new Camino('Boulevard Vicente Valtierra', 'blvd', [[VAL.x, VAL.z], [(VAL.x + M[0]) / 2, (VAL.z + M[1]) / 2], M]);
    const K = CAN.en(sJ - 228, 0, {}), dP = [PI[0] - K.x, PI[1] - K.z], lP = Math.hypot(dP[0], dP[1]);
    new Camino('Camino a Pirules', 'terraceria', [[K.x, K.z], PI, [PI[0] + dP[0] / lP * 220, PI[1] + dP[1] / lP * 220]]);   // de terracería (Jorge)
    FAR.kx = K.x; FAR.kz = K.z;
    FAR.x = PI[0]; FAR.z = PI[1]; FAR.ux = dP[0] / lP; FAR.uz = dP[1] / lP; FAR.ix = dI[0]; FAR.iz = dI[1];
    const nx = J.tz, nz = -J.tx;   // normal hacia la izquierda (norte)
    new Camino('Calle Héroes Bélicos', 'calle', [[J.x, J.z], [J.x + nx * 60 - J.tx * 50, J.z + nz * 60 - J.tz * 50], [J.x + nx * 140 - J.tx * 170, J.z + nz * 140 - J.tz * 170]]);
    const R0 = CAN.en(sJ - 32, -9, {}), R1 = CAN.en(sJ - 32, 9, {});
    new Camino('Retorno del Cañaveral', 'calle', [[R0.x, R0.z], [R1.x, R1.z]]); RET.x = (R0.x + R1.x) / 2; RET.z = (R0.z + R1.z) / 2; }
  // ---- Colonia Héroes de León (al norte del Cañaveral) ----
  const calles = ['Calle Héroes de Chapultepec', 'Calle Héroes de Nacozari', 'Calle Héroes del 47', 'Calle Héroes de la Reforma', 'Calle Héroes de Puebla'];
  [-1250, -1500, -1750, -2000, -2250].forEach((z, k) => new Camino(calles[k], 'colonia', oP([[5260, z], [6760, z]])));
  new Camino('Calle Héroes de Chihuahua', 'colonia', oP([[5260, -1250], [5260, -2250]]));
  // Calle del Hambre (= Héroes de la Alhóndiga, tramo con puestos): sale del Cañaveral del MISMO lado que el GYM 360 y la 3B
  // (a la derecha yendo desde el ovni); del otro lado del Cañaveral la calle sigue, pero son puras casas. Es cortita.
  new Camino('Calle del Hambre', 'calle', oP([[5400, -840], [5490, -800], [5580, -762]])).siempre = true;
  new Camino('Calle Héroes de la Alhóndiga', 'colonia', oP([[5400, -840], [5310, -880], [5220, -915]]));
  ['Calle Mártires del 2 de Enero', 'Calle Batallón de San Patricio', 'Calle Defensores de León', 'Calle Insurgentes'].forEach((n, k) => {
    const x = oX(5560 + k * 300); new Camino(n, 'colonia', [[x, zEnCamino(CAN, x).z], [x, oZ(-2250)]]);
  });

  const L = (n, s, off, dir) => ({ c: caminoPorNombre(n), s, off, dir });
  const enLM = (x, off) => ({ c: LM, s: zEnCamino(LM, x).s, off, dir: 1 });
  Object.assign(LUGARES, {
    centro: { c: MADERO, s: MADERO.L - 75, off: 2.25, dir: 1 },          // por Madero, llegando a la Plaza Principal
    expiatorio: { c: MADERO, s: EXP.s - 125, off: 2.25, dir: 1 },        // por Madero desde el Arco: el templo queda a la derecha
    arco: { c: MADERO, s: 78, off: -2.25, dir: -1 },                     // por Madero hacia el Arco
    puente: { c: CZ, s: RIO.sCalz - 135, off: 12, dir: 1 },
    forum: { c: CZ, s: CZ.L - 330, off: 12, dir: 1 },
    stadium: enLM(1690, 10.75),                                           // llegando a Vasco de Quiroga: el Estadio queda adelante a la derecha
    piel: enLM(1230, 10.75),
    feria: enLM(2010, 10.75),                                             // frente al Estadio: adelante a la derecha la entrada de la Feria y luego Francisco Villa (Poliforum)
    explora: L('Boulevard Paseo de los Niños', 150, 3.25, 1),
    altacia: enLM(ALT.x - 420, 10.75),
    milenio: enLM(oX(4350), 14.25),
    canaveral: L('Boulevard Cañaveral', 60, 7.25, 1),
    hambre: L('Calle del Hambre', 150, -2.25, -1),
  });
  const U = T.lugares, zn = (n, sub, c, r) => ({ n, sub, x: c[0], z: c[1], r }), pCZ = s => { const p = CZ.en(s, 0, {}); return [p.x, p.z]; }, rm = RIO.S[Math.floor(RIO.S.length * .45)];
  ZONAS.push(
    zn('Palacio Municipal', 'Presidencia de León', U.palacio.c, 40),
    zn('Plaza Fundadores', 'Fuente de los Leones', U.fundadores.c, 42),
    zn('Centro Histórico de León', 'Plaza Principal · kiosco y laureles', U.plaza.c, 95),
    zn('Mercado Aldama', 'Centro de León', U.mercadoAldama.c, 70),
    zn('Catedral Basílica', 'Álvaro Obregón esquina Hidalgo', U.catedral.c, 70),
    zn('Teatro Manuel Doblado', 'Pedro Moreno esquina Hermanos Aldama', U.teatroDoblado.c, 60),
    zn('Plaza Expiatorio', 'Calle Madero y Gral. I. Zaragoza', U.plazaExpiatorio.c, 36),
    zn('Templo Expiatorio', 'Sagrado Corazón de Jesús · Calle Madero', U.expiatorio.c, 62),
    zn('Arco de la Calzada', 'Arco Triunfal de León (1893)', pCZ(44), 60),
    zn('Puente del Amor', 'Calzada de los Héroes sobre el Malecón del Río de los Gómez', U.puenteAmor.c, 70),
    zn('Calzada de los Héroes', 'Paseo de cantera con jacarandas', pCZ(330), 110),
    zn('Malecón del Río de los Gómez', 'Río de los Gómez', [rm.x, rm.z], 110),
    zn('Zona Piel', 'Calzado, chamarras y bolsas · Boulevard Hilario Medina', [1440, 720], 210),
    zn('Central de Autobuses', 'Estación Central de Autobuses · Boulevard Hilario Medina', [1560, 450], 110),
    zn('Forum Cultural Guanajuato', 'Museo de Arte e Historia (MAHG) · Teatro del Bicentenario', [1640, 1210], 190),
    zn('Calzada de los Héroes', 'Tramo oriente, hacia Vasco de Quiroga y el Estadio', pCZ(CZ.L * .7), 80),
    zn('Boulevard Vasco de Quiroga', 'Entre el Forum Cultural y el Estadio León', [1772, 1060], 45),
    zn('Estadio León (Nou Camp)', 'Boulevard López Mateos y Vasco de Quiroga', U.estadio.c, 150),
    zn('Feria Estatal de León', 'Entrada principal · Domo de la Feria', U.feria.c, 80),
    zn('Feria de León', 'Juegos mecánicos · Palenque', [(U.feriaJuegos.c[0] + U.palenque.c[0]) / 2, (U.feriaJuegos.c[1] + U.palenque.c[1]) / 2], 150),
    zn('Poliforum León', 'Centro de exposiciones · Boulevard Francisco Villa', U.poliforum.c, 150),
    zn('Parque Explora', 'Centro de Ciencias · Boulevard Paseo de los Niños', U.explora.c, 150),
    zn('Boulevard Francisco Villa', 'Cruce con López Mateos · Poliforum', U.cruceVilla.c, 70),
    zn('Avenida Barrio de Guadalupe', 'Cruce con López Mateos · Avenida Pradera', U.cruceGuadalupe.c, 70),
    zn('Boulevard Paseo de Jerez', 'Cruce con López Mateos', U.cruceJerez.c, 80),
    zn('Altacia', 'Centro comercial · Boulevard López Mateos', [frenteA(LM, [5223, 3746], 120).x, frenteA(LM, [5223, 3746], 120).z], 200),
    { n: 'Vía Alta', sub: 'Centro comercial y torres', x: oX(4450), z: oZ(870), r: 150 },
    { n: 'Puerta del Milenio', sub: 'Monumento y puente peatonal · Boulevard Aeropuerto', x: oX(5190), z: oZ(950), r: 110 },
    zn('Paso elevado de Altacia', 'Torres Landa ↔ Carretera Silao–León', [ALT.x, ALT.z], 110),
    { n: 'Ovni de agua', sub: 'Glorieta del Cañaveral · Héroes de León', x: GLO.x, z: GLO.z, r: 75 },
    { n: 'Calle del Hambre', sub: 'Héroes de la Alhóndiga · puestos de comida', x: oX(5490), z: oZ(-800), r: 70 },
    { n: 'GYM 360', sub: 'Glorieta del Cañaveral', x: oX(5336), z: oZ(-700), r: 22 },
    { n: 'Boulevard Cañaveral', sub: 'Inaugurado en agosto de 2026', x: oX(6000), z: oZ(-730), r: 420 },
    { n: 'Universidad de Guanajuato', sub: 'Campus León · Boulevard Cañaveral y Milenio', x: oX(5660), z: oZ(290), r: 170 },
    { n: 'Hospital Regional de Alta Especialidad del Bajío', sub: 'Boulevard Milenio', x: oX(5140), z: oZ(280), r: 140 },
    { n: 'Hospital General de León', sub: 'Boulevard Milenio', x: oX(6230), z: oZ(290), r: 170 },
    { n: 'Héroes de León', sub: 'Colonia', x: oX(6000), z: oZ(-1600), r: 700 },
  );
}

// ---------- Suelo con variaciones de color (evita el "mosaico" repetido) ----------
function construyeSuelo() {
  const x0 = -1600, x1 = oX(7900), z0 = Math.min(-1500, oZ(-3200)), z1 = Math.max(2300, oZ(1600)), nx = LIG ? 95 : 150, nz = LIG ? 55 : 90;
  const g = new THREE.PlaneGeometry(x1 - x0, z1 - z0, nx, nz); g.rotateX(-Math.PI / 2); g.translate((x0 + x1) / 2, -.06, (z0 + z1) / 2);
  const p = g.attributes.position, uv = g.attributes.uv, col = [], c = new THREE.Color();
  const n2 = (x, z) => Math.sin(x * .0021 + Math.sin(z * .0017) * 2) * .5 + Math.sin(z * .0031 + x * .0007) * .3 + Math.sin(x * .011 + z * .009) * .2;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i); const v = n2(x, z);
    const urb = (x > -1200 && x < 450 && z > 0 && z < 950) ? .6 : 0;
    c.setRGB(.95 + v * .1 - urb * .1, .95 + v * .12 - urb * .12, .9 + v * .05 - urb * .05); col.push(c.r, c.g, c.b);
    uv.setXY(i, x / 40, z / 40);
  }
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  const mat = new THREE.MeshLambertMaterial({ map: TX.pasto(), vertexColors: true });
  // el canal del Río de los Gómez es un hueco: el suelo no se dibuja donde la máscara del río marcó el esténcil (ver rio.js)
  mat.stencilWrite = true; mat.stencilFunc = THREE.NotEqualStencilFunc; mat.stencilRef = 1;
  const m = new THREE.Mesh(g, mat); m.name = 'suelo'; scene.add(m);
}

// ============================================================
//  Fachadas (texturas dibujadas con código; el arte las reemplaza)
// ============================================================
function ventana(x, X, Y, w, h, vidrio, marco) { x.fillStyle = marco; x.fillRect(X - 3, Y - 3, w + 6, h + 6); x.fillStyle = vidrio; x.fillRect(X, Y, w, h); x.fillStyle = 'rgba(255,255,255,.18)'; x.fillRect(X + 2, Y + 2, w * .35, h - 4); }
const ESTILOS = {
  colonial: { uv: [12, 10], gen: () => lienzo(512, 512, (x, w, h) => { // 3 vanos × 2 pisos
    x.fillStyle = '#f4efe6'; x.fillRect(0, 0, w, h); ruido(x, w, h, 3500, ['rgba(0,0,0,.05)', 'rgba(255,255,255,.08)'], 2, 6);
    x.fillStyle = 'rgba(120,90,70,.5)'; x.fillRect(0, 0, w, 14); x.fillRect(0, h / 2 - 8, w, 10); // cornisas
    const r = rng(5);
    for (let k = 0; k < 3; k++) {
      const cx = k * w / 3 + w / 6;
      // planta alta: balcón con herrería
      ventana(x, cx - 28, 50, 56, 150, '#2a2f36', '#c9b49a'); x.fillStyle = '#6b4a2b'; x.fillRect(cx - 28, 50, 12, 150); x.fillRect(cx + 16, 50, 12, 150);
      x.strokeStyle = '#1b1b1b'; x.lineWidth = 3; x.strokeRect(cx - 40, 170, 80, 34); for (let i = 0; i < 9; i++) { x.beginPath(); x.moveTo(cx - 40 + i * 10, 170); x.lineTo(cx - 40 + i * 10, 204); x.stroke(); }
      // planta baja: puerta o local con cortina
      if (r() < .5) { x.fillStyle = '#c9b49a'; x.fillRect(cx - 36, 300, 72, 212); x.fillStyle = '#5a3b22'; x.fillRect(cx - 30, 306, 60, 206); x.fillStyle = '#4a3018'; x.fillRect(cx - 2, 306, 4, 206); }
      else { x.fillStyle = '#c9b49a'; x.fillRect(cx - 40, 300, 80, 212); x.fillStyle = '#8d9399'; x.fillRect(cx - 34, 306, 68, 206); x.fillStyle = 'rgba(0,0,0,.25)'; for (let i = 0; i < 20; i++) x.fillRect(cx - 34, 306 + i * 10, 68, 2); }
    }
  }) },
  comercial: { uv: [16, 12.8], gen: () => lienzo(512, 512, (x, w, h) => { // 4 vanos × 4 pisos
    x.fillStyle = '#e9e6df'; x.fillRect(0, 0, w, h); const r = rng(9);
    for (let f = 0; f < 4; f++) for (let k = 0; k < 4; k++) {
      const X = k * 128 + 14, Y = f * 128 + 26; const lit = r();
      ventana(x, X, Y, 100, 76, lit < .15 ? '#d9c98a' : lit < .5 ? '#3d5566' : '#2e3e4a', '#9aa0a4');
      if (r() < .18) { x.fillStyle = '#ddd'; x.fillRect(X + 60, Y + 80, 34, 20); } // minisplit
    }
    x.fillStyle = 'rgba(0,0,0,.12)'; for (let f = 0; f < 4; f++) x.fillRect(0, f * 128, w, 8);
  }) },
  vidrio: { uv: [16, 16], gen: () => lienzo(256, 256, (x, w, h) => {
    x.fillStyle = '#3e6f8c'; x.fillRect(0, 0, w, h); const r = rng(11);
    for (let f = 0; f < 4; f++) for (let k = 0; k < 4; k++) { x.fillStyle = `rgba(${150 + r() * 60},${190 + r() * 40},${220 + r() * 30},${.25 + r() * .3})`; x.fillRect(k * 64 + 2, f * 64 + 2, 60, 60); }
    x.strokeStyle = '#cfd6da'; x.lineWidth = 3; for (let i = 0; i <= 4; i++) { x.beginPath(); x.moveTo(i * 64, 0); x.lineTo(i * 64, h); x.stroke(); x.beginPath(); x.moveTo(0, i * 64); x.lineTo(w, i * 64); x.stroke(); }
  }) },
  casa: { uv: [10, 6], gen: () => lienzo(512, 512, (x, w, h) => { // casa de 2 pisos
    x.fillStyle = '#f2ede4'; x.fillRect(0, 0, w, h); ruido(x, w, h, 2500, ['rgba(0,0,0,.05)'], 2, 5);
    ventana(x, 40, 60, 110, 110, '#34414c', '#ddd'); ventana(x, 300, 60, 160, 110, '#34414c', '#ddd');
    x.strokeStyle = '#222'; x.lineWidth = 4; for (let i = 0; i < 7; i++) { x.beginPath(); x.moveTo(300 + i * 26, 60); x.lineTo(300 + i * 26, 170); x.stroke(); }
    x.fillStyle = '#3d3d3d'; x.fillRect(30, 300, 200, 212); x.fillStyle = 'rgba(255,255,255,.12)'; for (let i = 0; i < 18; i++) x.fillRect(30, 304 + i * 12, 200, 3); // portón
    x.fillStyle = '#6b4a2b'; x.fillRect(300, 320, 80, 192); ventana(x, 400, 330, 80, 80, '#34414c', '#ddd');
    x.fillStyle = 'rgba(0,0,0,.18)'; x.fillRect(0, h / 2 - 6, w, 8);
  }) },
  duplex: { uv: [11, 8.7], gen: () => lienzo(512, 512, (x, w, h) => { // dúplex blanco de 3 pisos de Héroes de León
    x.fillStyle = '#fbfbf8'; x.fillRect(0, 0, w, h); ruido(x, w, h, 1500, ['rgba(0,0,0,.035)'], 2, 5);
    for (let p = 0; p < 3; p++) { const y = p * 171; x.fillStyle = 'rgba(0,0,0,.10)'; x.fillRect(0, y + 165, w, 6);
      if (p < 2) { ventana(x, 40, y + 40, 150, 90, '#34414c', '#e8e8e8'); ventana(x, 300, y + 40, 170, 90, '#34414c', '#e8e8e8'); }
      else { x.fillStyle = '#5a3d28'; x.fillRect(60, y + 40, 70, 125); x.fillStyle = '#5a3d28'; x.fillRect(380, y + 40, 70, 125); ventana(x, 200, y + 50, 120, 70, '#34414c', '#e8e8e8'); } }
  }) },
  local: { uv: [12, 4.5], gen: () => lienzo(512, 192, (x, w, h) => { // locales de planta baja
    x.fillStyle = '#d8d2c6'; x.fillRect(0, 0, w, h); const r = rng(13);
    const cols = ['#c0392b', '#1f6fb2', '#e2a400', '#2e8b57', '#8e44ad', '#d35400'];
    for (let k = 0; k < 3; k++) {
      const X = k * w / 3 + 8, W = w / 3 - 16; x.fillStyle = cols[Math.floor(r() * cols.length)]; x.fillRect(X, 6, W, 40); // letrero
      x.fillStyle = 'rgba(255,255,255,.85)'; x.font = 'bold 26px Arial'; x.textAlign = 'center'; x.fillText(['ABARROTES', 'FARMACIA', 'TACOS', 'PAPELERÍA', 'ZAPATERÍA', 'CELULARES', 'ÓPTICA', 'PANADERÍA', 'ESTÉTICA'][Math.floor(r() * 9)], X + W / 2, 36);
      x.fillStyle = '#2c3a44'; x.fillRect(X + 6, 56, W - 12, h - 56); x.fillStyle = 'rgba(255,255,255,.2)'; x.fillRect(X + 10, 60, W * .3, h - 64);
    }
  }) },
  piel: { uv: [12, 4.5], gen: () => lienzo(512, 192, (x, w, h) => { // tiendas de la Zona Piel
    x.fillStyle = '#e6dccb'; x.fillRect(0, 0, w, h); const r = rng(17);
    const txt = ['PIEL', 'CALZADO', 'CHAMARRAS', 'BOLSAS', 'BOTAS', 'CINTURONES', 'ZAPATOS', 'TALABARTERÍA'];
    for (let k = 0; k < 2; k++) {
      const X = k * w / 2 + 8, W = w / 2 - 16; x.fillStyle = ['#5a3416', '#7b4a20', '#2b1a0e', '#9b2d20'][Math.floor(r() * 4)]; x.fillRect(X, 6, W, 46);
      x.fillStyle = '#f3d9a0'; x.font = 'bold 32px Georgia'; x.textAlign = 'center'; x.fillText(txt[Math.floor(r() * txt.length)], X + W / 2, 40);
      x.fillStyle = '#2a2a2a'; x.fillRect(X + 4, 60, W - 8, h - 60);
      for (let i = 0; i < 6; i++) { x.fillStyle = ['#6b3a1a', '#3b2312', '#8a5a2b', '#1c1c1c'][Math.floor(r() * 4)]; x.fillRect(X + 14 + i * (W - 28) / 6, 110 + r() * 30, (W - 28) / 6 - 8, 40 + r() * 20); }
    }
  }) },
};
const MAT_EST = {};
function matEstilo(e) {
  if (MAT_EST[e]) return MAT_EST[e];
  return MAT_EST[e] = new THREE.MeshLambertMaterial({ map: tex('fachada-' + e, ESTILOS[e].gen), vertexColors: true });
}
const GEO_EST = {}; const geoE = e => GEO_EST[e] || (GEO_EST[e] = new GeoT());
const TECHOS = new GeoT();
const PAL = {
  colonial: ['#f1d6a3', '#e7a77c', '#d98a6a', '#f4e6c8', '#c9dbe8', '#e9c46a', '#f2b5a3', '#b8d8be', '#ffffff', '#e3b9d3'],
  casa: ['#f4a261', '#e9c46a', '#8ecae6', '#ffb4a2', '#cdb4db', '#a7c957', '#ffffff', '#f6bd60', '#90be6d', '#e76f51'],
  comercial: ['#ffffff', '#ece8e1', '#dcd6cc', '#cfd4d8', '#e8ddd0', '#f1eee8'],
  piel: ['#efe2cf', '#ffffff', '#e2d2bb'],
};
function tinte(e) { const t = col3(elige(PAL[e] || PAL.comercial)); return hayArte('fachada-' + e) ? t.map(v => .75 + v * .25) : t; }
// Un edificio orientado; base en (x,z), ancho w (frente), fondo d, alto h, ángulo
// fachada colonial en 3D, alineada con la textura (vanos cada 4 m): cornisa alta y pretil, cornisa de entrepiso, zócalo, pilastras,
// marcos de cantera, balcones con herrería en la planta alta (Jorge: que se vean preciosos). No usa números al azar.
function decoColonial(x, z, w, d, h, ang, t, cercaFund, sinPuertas = false) {
    // pilastras en las orillas, balcones con herrería en la planta alta y marcos de cantera en los vanos (Jorge: que se vean preciosos)
    const c = Math.cos(ang), sn = Math.sin(ang), hw = w / 2, hd = d / 2, Q = (lx, lz) => [x + lx * c + lz * sn, z - lx * sn + lz * c];
    const CAN = col3(cercaFund ? '#e6d3b8' : '#ddd0bc'), CAN2 = col3('#c4ad90'), HI = col3('#1c1c1c');
    { const q = Q(0, hd + .2); TECHOS.caja(q[0], h - .45, q[1], w + .3, .45, .45, ang, CAN, null, false); TECHOS.caja(q[0], h, q[1], w + .1, .7, .3, ang, t, null, false); TECHOS.caja(q[0], h + .7, q[1], w + .2, .12, .4, ang, CAN2, null, false); }
    if (h > 5.6) { const q = Q(0, hd + .12); TECHOS.caja(q[0], 4.9, q[1], w + .1, .25, .3, ang, CAN, null, false); }
    if (!sinPuertas) { const q = Q(0, hd + .1); TECHOS.caja(q[0], 0, q[1], w + .12, .7, .22, ang, CAN2, null, false); }
    for (const e of [-1, 1]) { const q = Q(e * (hw - .25), hd + .14); TECHOS.caja(q[0], sinPuertas ? 4.6 : 0, q[1], .55, h - .45 - (sinPuertas ? 4.6 : 0), .28, ang, CAN, null, false); }
    for (let lx = -hw + 2; lx < hw - 1.2; lx += 4) {
      const qv = Q(lx, hd + .05);
      if (!sinPuertas) { TECHOS.caja(qv[0], 4.15, qv[1], 1.95, .18, .12, ang, CAN, null, false);                                  // dintel de la puerta
      for (const e of [-1, 1]) { const qj = Q(lx + e * .9, hd + .05); TECHOS.caja(qj[0], 0, qj[1], .18, 4.15, .12, ang, CAN, null, false); } }
      if (h >= 8.4) {
        const qb = Q(lx, hd + .38), qr = Q(lx, hd + .72);
        TECHOS.caja(qb[0], 5.95, qb[1], 1.9, .14, .8, ang, CAN, null, false);                                  // losa del balcón
        TECHOS.caja(qr[0], 6.09, qr[1], 1.84, .07, .04, ang, HI, null, false); TECHOS.caja(qr[0], 7.0, qr[1], 1.84, .05, .05, ang, HI, null, false);
        for (let k = -4; k <= 4; k++) { const qk = Q(lx + k * .22, hd + .72); TECHOS.caja(qk[0], 6.09, qk[1], .03, .92, .03, ang, HI, null, false); }
        for (const e of [-1, 1]) { const qs = Q(lx + e * .92, hd + .38); TECHOS.caja(qs[0], 6.09, qs[1], .04, .92, .7, ang, HI, null, false); }
        const qm = Q(lx, hd + .05); TECHOS.caja(qm[0], 9.05, qm[1], 1.5, .3, .14, ang, CAN, null, false);    // cornisa sobre la ventana
        for (const e of [-1, 1]) { const qj = Q(lx + e * .66, hd + .05); TECHOS.caja(qj[0], 6.09, qj[1], .16, 2.96, .1, ang, CAN, null, false); }
      }
    }
  }
// Marco colonial de la Plaza Fundadores (Fuente de los Leones): casonas de dos pisos en rojo, rosa y ocre con PORTALES (arcos en la
// planta baja) y balcones de herrería, de frente a la plaza, donde no haya calle ni otro edificio (fotos reales). Sin números al azar.
function marcoFundadores(cx, cz, ang, m) {
  const PALC = ['#b8453f', '#d6826f', '#c4554c', '#e3b98f', '#a8403c', '#cf7a6a', '#e8cfa6', '#b8453f'];
  const CAN = col3('#e6d3b8'), PISO = col3('#d9c6ad'); let n = 0;
  const arco = (() => { const sh = new THREE.Shape(); sh.moveTo(-1.75, 0); sh.lineTo(1.75, 0); sh.lineTo(1.75, 4.6); sh.lineTo(-1.75, 4.6); sh.closePath();
    const ho = new THREE.Path(); ho.moveTo(-1.3, 0); ho.lineTo(1.3, 0); ho.lineTo(1.3, 2.75); ho.absarc(0, 2.75, 1.3, 0, Math.PI, false); ho.lineTo(-1.3, 0); sh.holes.push(ho);
    return new THREE.ExtrudeGeometry(sh, { depth: .55, bevelEnabled: false, curveSegments: 8 }); })();
  for (let k = 0; k < 4; k++) {
    const a = ang + k * Math.PI / 2, fx = Math.sin(a), fz = Math.cos(a), rx = Math.cos(a), rz = -Math.sin(a);
    for (let tt = -m + 6; tt <= m - 6; tt += 12.5) {
      const w = 12, d = 13, h = n % 3 === 1 ? 9.6 : 8.9, dist = m + 3.5 + d / 2;
      const X = cx + fx * dist + rx * tt, Z = cz + fz * dist + rz * tt, ba = Math.atan2(-fx, -fz);   // local +z = hacia la fuente
      const c = Math.cos(ba), sn = Math.sin(ba), Q = (lx, lz) => [X + lx * c + lz * sn, Z - lx * sn + lz * c];
      let ok = true, x0 = 1e9, z0 = 1e9, x1 = -1e9, z1 = -1e9;
      for (const [lx, lz] of [[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2], [0, 0], [0, d / 2], [0, -d / 2]]) { const q = Q(lx, lz);
        x0 = Math.min(x0, q[0]); z0 = Math.min(z0, q[1]); x1 = Math.max(x1, q[0]); z1 = Math.max(z1, q[1]); if (sobreCamino(q[0], q[1], .5)) { ok = false; break; } }
      const celdas = [], fondo = []; for (let lx = -w / 2 + 1.5; lx <= w / 2 - 1.5; lx += 2) for (let lz = -d / 2 + 1.5; lz <= d / 2 - 1.5; lz += 2) { const q = Q(lx, lz); celdas.push(q); if (lz < d / 2 - 5) fondo.push(q); }   // muestreo del rectángulo girado (el frente pisa la orilla reservada de la plaza)
      if (!ok || fondo.some(q => !ocupaLibre(q[0], q[1], q[0], q[1]))) continue;
      for (const q of celdas) ocupaMarca(q[0] - 1, q[1] - 1, q[0] + 1, q[1] + 1);
      const t = col3(PALC[n++ % PALC.length]).map(v => .2 + v * .8), P4 = 4.2;   // P4 = fondo del portal
      { const q = Q(0, -P4 / 2); geoE('colonial').caja(q[0], 0, q[1], w, h, d - P4, ba, t, ESTILOS.colonial.uv, true); }
      { const q = Q(0, d / 2 - P4 / 2); geoE('colonial').caja(q[0], 4.6, q[1], w, h - 4.6, P4, ba, t, ESTILOS.colonial.uv, true); }
      { const A = Q(-w / 2, d / 2), B = Q(w / 2, d / 2), C = Q(w / 2, -d / 2), D = Q(-w / 2, -d / 2); TECHOS.quad([A[0], h, A[1]], [B[0], h, B[1]], [C[0], h, C[1]], [D[0], h, D[1]], undefined, col3('#8f877e')); }
      for (let i = 0; i < 3; i++) { const q = Q(-w / 2 + 2 + i * 4, d / 2 - .55); TECHOS.agregaGeom(arco, mat4(q[0], 0, q[1], ba, 4 / 3.5, 1, 1), t); }   // portales
      { const q = Q(0, d / 2 - P4 / 2); TECHOS.caja(q[0], .02, q[1], w, .06, P4, ba, PISO, null, false); TECHOS.caja(q[0], 4.45, q[1], w - .2, .1, P4 - .2, ba, col3('#efe6d8'), null, false); }   // piso y plafón del portal
      for (let i = 0; i < 3; i++) { const q = Q(-w / 2 + 2 + i * 4, -P4 / 2 + (d - P4) / 2 + .05); TECHOS.caja(q[0], 0, q[1], 1.6, 3, .1, ba, col3('#4a3018'), null, false); }   // puertas al fondo del portal
      { const q = Q(0, d / 2 - .25); TECHOS.caja(q[0], 4.55, q[1], w + .1, .22, .6, ba, CAN, null, false); }
      { const q = Q(0, d / 2 + 1.9); registraBanqueta(q[0], q[1], w + .6, 3.8, ba, 'Plaza Fundadores'); TECHOS.caja(q[0], .02, q[1], w + .6, .2, 3.8, ba, PISO, null, false); }   // banqueta de cantera hasta la plaza
      decoColonial(X, Z, w, d, h, ba, t, true, true);
      colAgrega({ x: X, z: Z - 0, hx: w / 2, hz: d / 2, a: ba });
    }
  }
}
function edificio(x, z, w, d, h, ang, est) {
  if (est === 'duplex') {   // dúplex blanco de 3 pisos; enfrente (local +z = hacia la calle) sus cajones con raya y a veces un auto
    geoE('duplex').caja(x, 0, z, w, h, d, ang, [1, 1, 1], ESTILOS.duplex.uv, true);
    const c = Math.cos(ang), s = Math.sin(ang), hw = w / 2, hd = d / 2, P = (lx, lz, y = h) => [x + lx * c + lz * s, y, z - lx * s + lz * c];
    TECHOS.quad(P(-hw, hd), P(hw, hd), P(hw, -hd), P(-hw, -hd), undefined, col3('#c9c6c0'));
    if (R() < .7) { const q = P(entre(-hw + 1, hw - 1), entre(-hd + 1, -1)); TECHOS.agregaGeom(GEO_TINACO, mat4(q[0], h + .55, q[2]), col3('#1d1d1d')); }
    const m = P(0, hd + 2.7, 0); TECHOS.caja(m[0], 0, m[2], w, .06, 5.4, ang, col3('#9a9a96'), null, false);   // cochera de concreto
    for (let lx = -hw + .1; lx <= hw; lx += w / 2 - .1) { const r = P(lx, hd + 2.7, 0); TECHOS.caja(r[0], .06, r[2], .15, .02, 5.2, ang, col3('#f2f2f2'), null, false); }
    for (const lx of [-w / 4, w / 4]) if (R() < .5) { const q = P(lx, hd + 2.7, 0); autoEstacionado(TECHOS, q[0], q[2], ang, elige(['#c0392b', '#ecf0f1', '#2c3e50', '#7f8c8d', '#2980b9', '#bdc3c7', '#111']), true); }
    colAgrega({ x, z, hx: w / 2, hz: d / 2, a: ang });
    return;
  }
  const fu = TRAZO.lugares.fundadores.c, cercaFund = est === 'colonial' && Math.hypot(x - fu[0], z - fu[1]) < 95;
  const t = cercaFund ? col3(elige(['#b8453f', '#c4554c', '#cf7a6a', '#d99a7c', '#e3b98f', '#b8453f', '#a8403c', '#e8cfa6'])).map(v => .3 + v * .7)
    : tinte(est === 'piel' ? 'piel' : est === 'vidrio' ? 'comercial' : est);
  const banda = (est === 'comercial' || est === 'piel') && h > 6 ? 4.5 : 0;
  if (banda) { geoE(est === 'piel' ? 'piel' : 'local').caja(x, 0, z, w, banda, d, ang, [1, 1, 1], ESTILOS.local.uv, true); }
  const eArriba = est === 'piel' ? 'comercial' : est;
  geoE(eArriba).caja(x, banda, z, w, h - banda, d, ang, eArriba === 'vidrio' ? [1, 1, 1] : t, ESTILOS[eArriba].uv, true);
  const ct = col3(est === 'casa' ? elige(['#9a9188', '#b06a4f', '#8d8a84']) : elige(['#8b8782', '#9c958c', '#7b7772']));
  if (est === 'colonial') decoColonial(x, z, w, d, h, ang, t, cercaFund);
  const c = Math.cos(ang), s = Math.sin(ang), hw = w / 2, hd = d / 2;
  const P = (lx, lz) => [x + lx * c + lz * s, h, z - lx * s + lz * c];
  TECHOS.quad(P(-hw, hd), P(hw, hd), P(hw, -hd), P(-hw, -hd), undefined, ct);
  if (est === 'casa' && R() < .7) { const q = P(entre(-hw + 1, hw - 1), entre(-hd + 1, hd - 1)); TECHOS.agregaGeom(GEO_TINACO, mat4(q[0], h + .55, q[2]), col3('#1d1d1d')); }
  else if (h > 9 && R() < .4) { const q = P(entre(-hw + 2, hw - 2), entre(-hd + 2, hd - 2)); TECHOS.caja(q[0], h, q[2], 3, 2.2, 3, ang, col3('#a4a09a'), null, false); }
  colAgrega({ x, z, hx: w / 2, hz: d / 2, a: ang });
}
const GEO_TINACO = new THREE.CylinderGeometry(.55, .55, 1.1, 6);

function estiloEn(x, z) {
  if (x < 1797) {                                         // poniente de Vasco de Quiroga: trazo real
    const sur = z > .4113 * x + 337.8 + 24;               // al sur de López Mateos (recta del boulevard entre el Centro y el Forum)
    if (sur && x < 560) return 'colonial';                // Centro histórico, barrio del Expiatorio y el Arco: casonas bajas, nada que tape las torres
    if (sur && x < 1000 && z < 1060) return R() < .6 ? 'colonial' : 'comercial';   // la Calzada hasta el Malecón
    if (!sur && x > 1150 && z > 330) return 'piel';       // Zona Piel: al norte del boulevard, alrededor de Hilario Medina
    return R() < .22 ? 'casa' : 'comercial';              // el resto del poniente: casas y comercios bajos (sin torres de vidrio)
  }
  if (x < ORI.union[0][0]) {                              // de Vasco de Quiroga a Paseo de Jerez (trazo real): hoteles altos sólo junto al cruce con Francisco Villa; lo demás, comercios y casas
    const fv = TRAZO.lugares.cruceVilla.c, cerca = Math.hypot(x - fv[0], z - fv[1]) < 240;
    return cerca && R() < .22 ? 'vidrio' : R() < .25 ? 'casa' : 'comercial';
  }
  x -= ORI.dx; z -= ORI.dz;                               // mapa de Jorge: sus reglas van en sus coordenadas originales
  if (x > 4850 && z < 380) {   // Héroes de León: casi todo dúplex de 3 pisos, blancos, con cajones de estacionamiento enfrente (Jorge);
    const hx = x - 5400, hz = z + 840, t = Math.max(0, Math.min(1, (hx * 180 + hz * 78) / (180 * 180 + 78 * 78)));   // en la Calle del Hambre no
    if (Math.hypot(hx - 180 * t, hz - 78 * t) < 30) return 'casa';
    return R() < .85 ? 'duplex' : 'casa';
  }   // Héroes de León y alrededores del ovni: puras casas de 1-2 pisos (solo el hospital y la universidad son altos)
  if (x > 4200 && x < 4700 && z < 1000 && z > 700) return 'vidrio';
  return R() < .18 ? 'casa' : R() < .08 ? 'vidrio' : 'comercial';
}
function alturaPara(est, x, z) {
  switch (est) {
    case 'colonial': return entre(6.5, 10);
    case 'casa': return R() < .55 ? 6 : 3.2;
    case 'duplex': return 8.7;
    case 'piel': return elige([4.5, 9, 9, 13]);
    case 'vidrio': return entre(25, 60);
    default: return R() < .1 ? entre(20, 38) : entre(5, 16);
  }
}
const QUITA = []; // casas que no deben dibujarse (sin alterar el resto del barrio)
function construyeEdificios() {
  const tmp = {};
  // Jorge: al paso elevado de Altacia (y a cualquier rampa) no lo debe tapar ningún edificio y desde arriba se debe ver todo
  for (const c of CAMINOS) if (c.tipo === 'rampa') for (let i = 0; i < c.n; i++) ocupaMarca(c.X[i] - 12, c.Z[i] - 12, c.X[i] + 12, c.Z[i] + 12);
  for (const c of CAMINOS) {
    if (c.tipo === 'rampa') continue;
    for (const lado of [1, -1]) {
      let s = 6;
      while (s < c.L - 6) {
        const est0 = (c.en(s, 0, tmp), estiloEn(tmp.x, tmp.z));
        const w = est0 === 'duplex' ? entre(10, 13) : est0 === 'casa' ? entre(7, 11) : est0 === 'colonial' ? entre(8, 16) : entre(12, 30);
        const hueco = est0 === 'colonial' ? .03 : est0 === 'casa' || est0 === 'duplex' ? .08 : (LIG ? .45 : .3);
        if (R() < hueco) { s += w * .8; continue; }
        const d = est0 === 'duplex' ? entre(10, 13) : est0 === 'casa' ? entre(9, 14) : est0 === 'colonial' ? entre(14, 22) : entre(14, 34);
        const ret = c.medioTot + (est0 === 'duplex' ? 5.7 : est0 === 'colonial' || est0 === 'casa' ? .3 : entre(1, 7));
        const p = c.en(s + w / 2, lado * (ret + d / 2), {});
        const ang = Math.atan2(p.tx, p.tz) + (lado > 0 ? 0 : Math.PI) + Math.PI / 2;
        // revisar esquinas
        const cs = Math.cos(ang), sn = Math.sin(ang); let ok = true; let bx0 = 1e9, bx1 = -1e9, bz0 = 1e9, bz1 = -1e9;
        for (const [lx, lz] of [[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2], [0, 0], [0, d / 2], [0, -d / 2], [-w / 2, 0], [w / 2, 0], [-w / 4, 0], [w / 4, 0]]) {
          const X = p.x + lx * cs + lz * sn, Z = p.z - lx * sn + lz * cs;
          bx0 = Math.min(bx0, X); bx1 = Math.max(bx1, X); bz0 = Math.min(bz0, Z); bz1 = Math.max(bz1, Z);
          if (sobreCamino(X, Z, .2)) { ok = false; break; }
        }
        if (ok && ocupaLibre(bx0 + 1, bz0 + 1, bx1 - 1, bz1 - 1)) {
          let est = estiloEn(p.x, p.z); if (est === 'duplex' && est0 !== 'duplex') est = 'casa';
          const fant = QUITA.some(q => p.x > q[0] && p.x < q[2] && p.z > q[1] && p.z < q[3]);
          if (fant) {   // se calcula igual (mismos números al azar para las demás casas) pero no se dibuja ni choca
            const sm = TECHOS.m, sg = Object.assign({}, GEO_EST); TECHOS.m = new Map(); for (const k in GEO_EST) GEO_EST[k] = new GeoT(); FANTASMA = true;
            edificio(p.x, p.z, w, d, alturaPara(est, p.x, p.z), ang, est);
            FANTASMA = false; TECHOS.m = sm; for (const k in GEO_EST) delete GEO_EST[k]; Object.assign(GEO_EST, sg);
          } else edificio(p.x, p.z, w, d, alturaPara(est, p.x, p.z), ang, est);
          ocupaMarca(bx0 + 1, bz0 + 1, bx1 - 1, bz1 - 1);
        }
        s += w + (est0 === 'colonial' ? .05 : entre(.3, 3));
      }
    }
  }
  for (const e in GEO_EST) scene.add(GEO_EST[e].mallas(matEstilo(e), 'edif-' + e));
  scene.add(TECHOS.mallas(MAT_VC, 'techos'));
}

// ============================================================
//  Árboles y postes (instanciados = muy baratos de dibujar)
// ============================================================
const LOSAS_I = []; // árboles instanciados por losa
const ARBOLES = []; // [x,z,altura,radio,color,forma]  forma: 0 copa, 1 laurel recortado, 2 palmera
const POSTES = [];  // [x,z,ang]
const POSTES_COL = []; // colisión de cada poste (para apagar su luz si lo tumbas)
function vedado(x, z) { const r = rioLat(x, z); if (!r.fuera && r.d < 15.5) return true; for (const q of RESERVA) if (x > q[0] && x < q[2] && z > q[1] && z < q[3]) return true; return false; }
function sembrar() {
  const tmp = {};
  for (const c of CAMINOS) {
    if (c.tipo === 'rampa') continue;
    const ralo = LIG && c.este ? 2 : 1;
    // camellones
    const med = c.pf.tiras.find(t => t[0] === 'camellon' || t[0] === 'cantera');
    if (med) {
      const ancho = med[2] - med[1];
      const paso = c.tipo === 'calzada' ? 11 : c.tipo === 'lm' ? 24 : 16;
      for (let s = 8; s < c.L - 8; s += paso * ralo * (LIG ? 1.5 : 1) * (c.tipo === 'calzada' && s > RIO.sCalz + 190 ? 2 : 1)) {   // pasando el Puente del Amor el camellón lleva menos árboles
        const lats = c.tipo === 'calzada' ? [-6.5, 6.5] : c.tipo === 'canaveralSur' ? [] : [0];   // Cañaveral sur: el centro es el andador (lleva sus propios postes verdes)
        for (const lat of lats) {
          if (c.andador && s > c.andador[0] - 6 && s < c.andador[1] + 6) continue;   // tramo con andador: sin árboles al centro
          c.en(s, lat, tmp); if (sobreAsf(tmp.x, tmp.z, 0, c)) continue;
          if (vedado(tmp.x, tmp.z)) continue;   // ni sobre el canal del río ni dentro de un monumento
          if (caminosCerca(tmp.x, tmp.z).some(r => r.c.elevada && r.y > 2 && r.d < r.c.medioTot + 6)) continue;
          if (c.tipo === 'calzada') ARBOLES.push([tmp.x, tmp.z, entre(7, 10), entre(3.2, 4.2), R() < .55 ? '#8e6bc7' : '#5f8f3a', 0]);
          else if (c.tipo === 'lm') ARBOLES.push([tmp.x, tmp.z, entre(8, 11), 1.6, '#4f7f35', 2]);
          else ARBOLES.push([tmp.x, tmp.z, entre(5, 8), entre(2, 3), '#5b8a3a', 0]);
        }
      }
    }
    // banquetas (algunos árboles) y postes de luz
    const banq = c.pf.tiras.filter(t => t[0] === 'banq' && !(t[1] < 0 && t[2] > 0));   // el andador del camellón no lleva postes ni árboles de banqueta
    for (const b of banq) {
      const lat = (b[1] + b[2]) / 2;
      for (let s = 12 + R() * 10; s < c.L - 8; s += (c.tipo === 'colonia' ? 45 : 38) * ralo) {
        c.en(s, lat, tmp); if (sobreAsf(tmp.x, tmp.z, 0, c) || tmp.y > .5) continue;
        if (c.tipo !== 'calle' && R() < .35 && ralo === 1 && !vedado(tmp.x, tmp.z)) ARBOLES.push([tmp.x, tmp.z, entre(5, 8), entre(2, 3), elige(['#5b8a3a', '#6e9a45', '#4c7a30']), 0]);
        if (c.tipo !== 'colonia' || R() < .5) POSTES.push([tmp.x, tmp.z, Math.atan2(tmp.tx, tmp.tz) + (lat > 0 ? Math.PI : 0)]);
      }
    }
  }
}
function construyeArboles() {
  if (LIG) for (let i = ARBOLES.length - 1; i >= 0; i--) if (i % 3 === 1) ARBOLES.splice(i, 1);
  const geoT = new THREE.CylinderGeometry(.16, .26, 1, 5).translate(0, .5, 0), geoC = new THREE.IcosahedronGeometry(1, LIG ? 0 : 1);
  const matT = new THREE.MeshLambertMaterial({ color: 0x6b4f35 }), matC = new THREE.MeshLambertMaterial({ color: 0xffffff });
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), c = new THREE.Color();
  const grupos = new Map(); for (const a of ARBOLES) { const k = Math.floor((a[0] - LOSA0.x) / 700) + ',' + Math.floor((a[1] - LOSA0.z) / 700); if (!grupos.has(k)) grupos.set(k, []); grupos.get(k).push(a); }
  for (const lista of grupos.values()) {
    const n = lista.length, tronco = new THREE.InstancedMesh(geoT, matT, n), copa = new THREE.InstancedMesh(geoC, matC, n);
    lista.forEach((a, i) => {
      const [x, z, h, r, colr, forma] = a;
      if (forma === 2) { m.compose(new THREE.Vector3(x, 0, z), q, new THREE.Vector3(.9, h, .9)); tronco.setMatrixAt(i, m); m.compose(new THREE.Vector3(x, h, z), q, new THREE.Vector3(r * 1.6, .7, r * 1.6)); copa.setMatrixAt(i, m); }
      else if (forma === 1) { m.compose(new THREE.Vector3(x, 0, z), q, new THREE.Vector3(1.6, 2.2, 1.6)); tronco.setMatrixAt(i, m); m.compose(new THREE.Vector3(x, 2.2 + r, z), q, new THREE.Vector3(r, r * .9, r)); copa.setMatrixAt(i, m); }
      else { m.compose(new THREE.Vector3(x, 0, z), q, new THREE.Vector3(1, h * .45, 1)); tronco.setMatrixAt(i, m); m.compose(new THREE.Vector3(x, h * .45 + r * .7, z), q, new THREE.Vector3(r, r * .85, r)); copa.setMatrixAt(i, m); }
      c.set(colr).offsetHSL(entre(-.02, .02), 0, entre(-.06, .04)); copa.setColorAt(i, c);
      colAgrega({ x, z, yMax: 3, r: forma === 1 ? .6 : .35, tumba: { piezas: [[tronco, i], [copa, i]], umbral: forma === 1 ? 15 : forma === 2 ? 10 : 9 } });
    });
    const bs = new THREE.Sphere(); const box = new THREE.Box3(); lista.forEach(a => box.expandByPoint(new THREE.Vector3(a[0], 5, a[1]))); box.getBoundingSphere(bs); bs.radius += 12;
    for (const im of [tronco, copa]) { im.frustumCulled = false; im.userData.bs = bs; scene.add(im); LOSAS_I.push(im); }
  }
  // postes de luz
  const np = POSTES.length;
  const gp = new Geo(); gp.caja(0, 0, 0, .18, 9, .18, 0, col3('#5c6166')); gp.caja(0, 8.8, -1.2, .12, .12, 2.6, 0, col3('#5c6166')); gp.caja(0, 8.6, -2.4, .4, .2, .9, 0, col3('#e9e6d8'));
  const gpm = gp.malla(MAT_VC);
  const postes = new THREE.InstancedMesh(gpm.geometry, MAT_VC, np); postes.frustumCulled = false;
  POSTES.forEach((p, i) => { m.compose(new THREE.Vector3(p[0], 0, p[1]), q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), p[2]), new THREE.Vector3(1, 1, 1)); postes.setMatrixAt(i, m); const o = { x: p[0], z: p[1], r: .25, yMax: 4, tumba: { piezas: [[postes, i]], umbral: 6 } }; POSTES_COL[i] = o; colAgrega(o); });
  scene.add(postes);
}

// ============================================================
//  Utilidades para monumentos
// ============================================================
const CANTERA = '#c99a84', CANTERA2 = '#b5826d', BRONCE = '#5b4a32';
function planoArte(key, w, h, x, y, z, ang, doble = false) { // pega una imagen del arte si existe
  if (!hayArte(key)) return null;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshLambertMaterial({ map: texRecorte(key), transparent: false, alphaTest: .45, side: doble ? THREE.DoubleSide : THREE.FrontSide }));
  m.position.set(x, y, z); m.rotation.y = ang; scene.add(m); return m;
}
// ---------- Impostores: monumento con 3 vistas (frente, 3/4, perfil) que cambia según desde dónde lo miras ----------
const IMPOSTORES = [];
function impostor(clave, H, x, y0, z, angFrente, o = {}) {
  // angFrente: hacia dónde mira el frente (0 = sur/+z, PI = norte/-z). Devuelve null si no hay arte (se queda el modelo de código).
  if (!hayArte(clave + '-frente') || (o.perfilNec && !hayArte(clave + '-perfil'))) return null;
  // vistas: 0 frente, 1 3-4 (frente + lado izquierdo), 2 perfil (lado izquierdo), 3 3-4-atras (atrás + lado izquierdo), 4 atras
  const vistas = ['frente', '3-4', 'perfil', '3-4-atras', 'atras'].map(v => hayArte(clave + '-' + v) ? texRecorte(clave + '-' + v) : null);
  const mat = new THREE.MeshBasicMaterial({ map: vistas[0], alphaTest: .45, side: THREE.DoubleSide, color: 0xf2f2f2 });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), mat); m.position.set(x, y0 + H / 2, z); m.name = 'impostor-' + clave; scene.add(m);
  const imp = { m, vistas, H, x, z, y0, ang: angFrente, inv: o.inv ? -1 : 1, k: -1, esp: 0 };
  IMPOSTORES.push(imp); return imp;
}
function actualizaImpostores(cam) {
  for (const o of IMPOSTORES) {
    const dx = cam.position.x - o.x, dz = cam.position.z - o.z;
    if (dx * dx + dz * dz > VISTA * VISTA) { o.m.visible = false; continue; }
    o.m.visible = true;
    const av = Math.atan2(dx, dz); o.m.rotation.y = av;           // el plano siempre de cara a la cámara (gira sobre su eje vertical)
    let rel = av - o.ang; rel = Math.atan2(Math.sin(rel), Math.cos(rel)); // 0 = de frente, ±PI = por detrás
    const a = Math.abs(rel), q = a > Math.PI / 2 ? Math.PI - a : a;     // por detrás se usa la misma vista en espejo
    let k = q < .39 ? 0 : q < 1.18 ? 1 : 2;
    if (!o.vistas[k]) k = (k === 2 && o.vistas[1]) ? 1 : (k === 1 && o.vistas[2] && q > .8) ? 2 : 0;
    const s = (rel >= 0 ? 1 : -1) * o.inv;
    let esp = s;
    if (a > Math.PI / 2) {                                       // por detrás: usa las vistas de atrás si existen
      const kb = q < .39 ? 4 : q < 1.18 ? 3 : 2;
      if (kb !== 2 && o.vistas[kb]) k = kb;
      else if (k !== 2) esp = -s;                                // sin vista de atrás: la de frente en espejo
    }
    const t = o.vistas[k];
    if (k !== o.k) { o.m.material.map = t; o.m.material.needsUpdate = true; o.k = k; }
    const asp = (t.userData && t.userData.asp) || .66;
    o.m.scale.set(o.H * asp * (k === 0 || k === 4 ? 1 : esp), o.H, 1);
  }
}
// pega una imagen sobre una cara de un edificio: ancho fijo, alto según la proporción de la imagen, apoyada en yBase
function fachadaArte(key, w, x, yBase, z, ang, espejo = false) {
  if (!hayArte(key)) return null;
  const t = texRecorte(key), sx = espejo ? -1 : 1;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshLambertMaterial({ map: t, alphaTest: .45, side: espejo ? THREE.DoubleSide : THREE.FrontSide }));
  m.position.set(x, yBase + w * .33, z); m.rotation.y = ang; m.scale.set(w * sx, w * .66, 1); scene.add(m);
  const ajusta = () => { const asp = t.userData.asp || 1.5; m.scale.set(w * sx, w / asp, 1); m.position.y = yBase + w / asp / 2; };
  if (t.userData.asp) ajusta(); else (t.userData.cb = t.userData.cb || []).push(ajusta);
  return m;
}
function letrero(txt, w, h, x, y, z, ang, o = {}, conPostes = true) {
  let geo = new THREE.PlaneGeometry(w, h);
  if (o.dosCaras) {   // placa que se lee por los dos lados en UNA sola malla: dos caras espalda con espalda, separadas o.dosCaras metros
    const a = geo.clone().translate(0, 0, o.dosCaras), b = geo.clone().rotateY(Math.PI).translate(0, 0, -o.dosCaras), g2 = new THREE.BufferGeometry();
    for (const k of ['position', 'normal', 'uv']) g2.setAttribute(k, new THREE.BufferAttribute(new Float32Array([...a.attributes[k].array, ...b.attributes[k].array]), a.attributes[k].itemSize));
    g2.setIndex([...a.index.array, ...Array.from(b.index.array, i => i + 4)]); geo = g2;
  }
  const m = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ map: texLetrero(txt, { w: 1024, h: Math.round(1024 * h / w), ...o }), side: o.dosCaras ? THREE.FrontSide : THREE.DoubleSide }));
  m.position.set(x, y, z); m.rotation.y = ang; scene.add(m);
  m.userData.cerca = Math.min(VISTA, Math.max(LIG ? 260 : 380, w * (LIG ? 40 : 60))); LETREROS.push(m);   // distancia a la que se deja de dibujar, según su tamaño
  if (conPostes) { const c = Math.cos(ang), s = Math.sin(ang); for (const k of [-.4, .4]) DEC.vc.caja(x + c * w * k, 0, z - s * w * k, .2, y - h / 2, .2, ang, col3('#555')); }
  return m;
}
function leon(g, x, y, z, ang, esc, col) { // león estilizado (cuerpo, melena, cabeza, patas, cola)
  const C = col3(col); const c = Math.cos(ang), s = Math.sin(ang);
  const L = (lx, ly, lz) => [x + (lx * c + lz * s) * esc, y + ly * esc, z + (-lx * s + lz * c) * esc];
  const add = (geo, lx, ly, lz, sx, sy, sz) => { const p = L(lx, ly, lz); g.agregaGeom(geo, mat4(p[0], p[1], p[2], ang, sx * esc, sy * esc, sz * esc), C); };
  const esf = new THREE.SphereGeometry(1, 8, 6), cil = new THREE.CylinderGeometry(1, 1, 1, 6);
  add(esf, 0, 1.25, -.2, .55, .55, 1.05);      // cuerpo
  add(esf, 0, 1.6, .75, .72, .72, .55);        // melena
  add(esf, 0, 1.65, 1.15, .36, .36, .4);       // cabeza / hocico
  for (const [lx, lz] of [[-.32, .55], [.32, .55], [-.32, -.9], [.32, -.9]]) add(cil, lx, .55, lz, .15, 1.1, .15); // patas
  add(cil, 0, 1.3, -1.45, .06, .9, .06);       // cola
}

// ============================================================
//  CENTRO: Plaza Principal, Fuente de los Leones, Palacio, Catedral, Mercado
// ============================================================
function centro() {
  const U = TRAZO.lugares, calle = caminoPorNombre;
  // Plaza Principal (Plaza de los Mártires) con el Palacio y los portales, en un marco local: +z local = rumbo de Madero hacia el oriente
  // (el lado largo del contorno real de la plaza), +x local = norte; el Palacio queda al poniente, como en el mapa.
  const k = U.plaza.contorno, ang = Math.atan2(k[1][0] - k[0][0], k[1][1] - k[0][1]);
  conMarco(U.plaza.c[0], U.plaza.c[1], ang, plazaPrincipal);
  // Plaza Fundadores con la Fuente de los Leones: al norponiente de la Plaza Principal
  conMarco(U.fundadores.c[0], U.fundadores.c[1], ang, () => plazaFundadores(0, 0, 30));
  marcoFundadores(U.fundadores.c[0], U.fundadores.c[1], ang, 30);
  // Catedral: sobre Álvaro Obregón, pasando la esquina de Hidalgo, del lado norte (fachada a Obregón)
  { const q = frenteA(calle('Calle Álvaro Obregón'), U.catedral.c, 24, 12); catedralBasilica(q.x, q.z, q.ang); }
  // Teatro Manuel Doblado: Pedro Moreno esquina Hermanos Aldama, del lado sur (fachada a Pedro Moreno)
  { const q = frenteA(calle('Calle Pedro Moreno'), U.teatroDoblado.c, 17.5, 22); teatroDoblado(q.x, q.z, q.ang); plazaQuijote(q); }
  // Mercado Aldama: al poniente del Centro, junto a Belisario Domínguez (la entrada da a la calle)
  { const q = frenteA(calle('Calle Belisario Domínguez'), U.mercadoAldama.c, 53); conMarco(q.x, q.z, q.ang + Math.PI, () => { reserva(-45, -45, 45, 45); mercadoAldama(0, 0); }); }
  // Templo Expiatorio y su plaza: sobre la Calle Madero, entre Zaragoza y 13 de Septiembre (js/expiatorio.js); marco local sobre Madero
  conMarco(EXP.mx, EXP.mz, EXP.mang, () => { expiatorio(); plazaExpiatorio(); }, 0, EXP.z);
  hitosExtras();
}
// Coordenadas de la plaza: +x hacia Portal Aldama, +z hacia Madero.
function jardinPrincipal() {
  const g = DEC.vc, centro = 5;
  const piedra = col3('#c8aa91'), hierro = col3('#26493d');
  // La cantera queda a la vista en los andadores y en la glorieta del kiosco.
  // Cada sector se recorta contra los dos ejes y el sendero diagonal del plano.
  function cesped(borde, color, inicio, fin) {
    const forma = new THREE.Shape();
    borde.forEach(([x, z], i) => {
      if (i) forma.lineTo(x, -z);
      else forma.moveTo(x, -z);
    });
    // La separación entre lados opuestos es de seis metros, incluso al llegar al anillo.
    for (let i = 0; i <= 12; i++) {
      const t = fin + (inicio - fin) * i / 12;
      forma.lineTo(11 * Math.cos(t), -11 * Math.sin(t));
    }
    g.agregaGeom(new THREE.ShapeGeometry(forma), mat4(0, .26, centro, 0, 1, 1, 1, -Math.PI / 2), col3(color));
  }
  const cuarto = Math.PI / 2, margen = Math.asin(3 / 11), diagonalNO = -Math.atan2(26, 21);
  cesped([[21, 3], [21, 26], [3, 26]], '#74984e', margen, cuarto - margen);
  cesped([[-3, 26], [-21, 26], [-21, 3]], '#699347', cuarto + margen, Math.PI - margen);
  cesped([[-21, -3], [-21, -26], [-3, -26]], '#769d51', -Math.PI + margen, -cuarto - margen);
  cesped([[3, -26], [17.5, -26]], '#71964a', -cuarto + margen, diagonalNO - .2);
  cesped([[21, -22], [21, -3]], '#679044', diagonalNO + .2, -margen);

  // Laureles alternados con arbustos bajos. Las copas dejan libre la vista del kiosco.
  const tonos = ['#476e2f', '#638733', '#385f32', '#77933b'];
  const mata = new THREE.SphereGeometry(1, 8, 5);
  for (const lado of [-1, 1]) for (const fondo of [-1, 1]) {
    const diagonal = lado > 0 && fondo < 0;
    const puntos = [[6, 14], [6, 22], [13, 6], [18, 11], [12, 23], [18, 5]];
    if (!diagonal) puntos.push([12, 15], [18, 22]);
    puntos.forEach(([u, v], i) => {
      const x = lado * u, z = centro + fondo * v, r = 2 + (i * 7 % 5) * .23;
      ARBOLES.push([x, z, 6, r, tonos[(i + (lado + fondo + 2) / 2) % 4], 1]);
      g.agregaGeom(mata, mat4(x, .32, z, 0, 1.65, .58, 1.45), col3('#42632d'));
    });
    // Bancas a los costados del paseo central.
    const x = lado * 3.1, z = centro + fondo * 17;
    g.caja(x, .65, z, .65, .12, 3, 0, hierro);
    for (const dz of [-1.15, 1.15]) g.caja(x, .22, z + dz, .5, .44, .1, 0, hierro);
    for (const y of [.86, 1.09]) g.caja(x + lado * .29, y, z, .1, .16, 3, 0, hierro);
  }
  // Setos recortados en tramos, con pasos abiertos hacia los portales.
  function seto(x, z, ancho, largo) {
    g.caja(x, .22, z, ancho, 1.45, largo, 0, col3('#35562c'));
    g.caja(x, 1.67, z, ancho - .28, .24, largo - .28, 0, col3('#537737'));
  }
  for (const lado of [-1, 1]) {
    for (const z of [-17, -2, 15, 29]) seto(lado * 28, z, 3.4, 10);
    seto(lado * 13, 38, 18, 3);
  }
  // Asta en la explanada del Palacio y anillo de cantera alrededor del kiosco.
  g.agregaGeom(new THREE.CylinderGeometry(3.2, 3.5, .34, 8), mat4(-13, .38, -33, Math.PI / 8), piedra);
  bandera(-13, -33, .55);
  colAgrega({ x: -13, z: -33, r: .3 });
  g.agregaGeom(new THREE.RingGeometry(10.35, 10.85, 48), mat4(0, .255, centro, 0, 1, 1, 1, -Math.PI / 2), piedra);
  kiosco(0, centro);
  HITOS.push({ n: 'Plaza Principal', x: 0, z: centro, h: 14, ico: '★', col: '#2d7a4a' });
}

function plazaPrincipal() {
  const g = DEC.vc;
  reserva(-39, -48, 39, 48);
  // Cantera continua, sin barda ni colisión perimetral.
  const piso = new Geo(); piso.quad([-35, .22, 44], [35, .22, 44], [35, .22, -44], [-35, .22, -44], [0, 0, 17.5, 0, 17.5, 22, 0, 22]);   // la plaza real mide unos 70 m de norte a sur y 104 de oriente a poniente
  scene.add(piso.malla(new THREE.MeshLambertMaterial({ map: tex('piso-plaza-principal', () => TX.cantera().image) }), 'plaza'));
  zona55(-35, -44, 35, 44);
  jardinPrincipal();
  const f = DEC.vc;
  // ---- Palacio Municipal (al poniente, mira al jardín) ----
  reserva(-46, -148, 46, -55);
  const pm = new Geo(), z0 = -58;
  pm.caja(0, 0, -96, 80, 17, 76, 0, [1, 1, 1], [16, 17], true);
  scene.add(pm.malla(new THREE.MeshLambertMaterial({ map: tex('palacio-municipal-fachada', genPalacio), color: 0xffffff }), 'palacio'));
  colAgrega({ x: 0, z: -96, hx: 40, hz: 38, a: 0 });
  TECHOS.quad([-40, 17, -58], [40, 17, -58], [40, 17, -134], [-40, 17, -134], undefined, col3('#8f6f5c'));
  g.caja(0, 17, -96, 81, .8, 77, 0, col3(CANTERA2)); // cornisa
  const artePM = fachadaArte('palacio-municipal-frente', 82, 0, 0, z0 + 1.7, 0);
  fachadaArte('palacio-municipal-perfil', 76, 40.3, 0, -96, Math.PI / 2); fachadaArte('palacio-municipal-perfil', 76, -40.3, 0, -96, -Math.PI / 2, true);
  if (!artePM) {
  // cuerpo central con columnas y frontón
  g.caja(0, 0, z0 - 2, 22, 21, 4, 0, col3(CANTERA));
  for (let k = -2; k <= 2; k++) f.agregaGeom(new THREE.CylinderGeometry(.55, .6, 15, 10), mat4(k * 4.5, 7.5, z0 + .8), col3('#e3c3ae'));
  const fr = new THREE.Shape(); fr.moveTo(-12, 0); fr.lineTo(12, 0); fr.lineTo(0, 5); fr.closePath();
  g.agregaGeom(new THREE.ExtrudeGeometry(fr, { depth: 4.6, bevelEnabled: false }), mat4(0, 21, z0 - 4.2), col3(CANTERA2));
  // torre del reloj
  g.caja(0, 21, z0 - 8, 7, 8, 7, 0, col3(CANTERA)); g.agregaGeom(new THREE.CylinderGeometry(0, 4.4, 4, 4), mat4(0, 31, z0 - 8, Math.PI / 4), col3('#7a5c49'));
  const reloj = new THREE.Mesh(new THREE.CircleGeometry(2, 24), new THREE.MeshBasicMaterial({ map: texReloj() })); reloj.position.set(0, 25.5, z0 - 4.45); scene.add(reloj);
  letrero('PRESIDENCIA MUNICIPAL', 14, 1.4, 0, 18.4, z0 + .1, 0, { fondo: '#e3c3ae', color: '#5b3a28', borde: false }, false);
  bandera(-30, z0 - 2, 17);
  planoArte('palacio-municipal-centro', 24, 36, 0, 18, z0 + .2, 0);
  }
  // ---- Portales a los lados de la plaza ----
  for (const lado of [-1, 1]) portal(lado * 41, 0, lado);
  palacioExtras();
}
function genPalacio() {
  return lienzo(512, 544, (x, w, h) => {
    x.fillStyle = '#d9ae96'; x.fillRect(0, 0, w, h); ruido(x, w, h, 3000, ['rgba(120,70,50,.08)', 'rgba(255,255,255,.08)'], 2, 6);
    for (let k = 0; k < 4; k++) {
      const cx = k * 128 + 64;
      for (const [y0, hh] of [[60, 170], [320, 190]]) {
        x.fillStyle = '#b5826d'; x.fillRect(cx - 36, y0 - 6, 72, hh + 12);
        x.fillStyle = '#2d2a2c'; x.beginPath(); x.moveTo(cx - 28, y0 + hh); x.lineTo(cx - 28, y0 + 28); x.arc(cx, y0 + 28, 28, Math.PI, 0); x.lineTo(cx + 28, y0 + hh); x.fill();
        x.fillStyle = 'rgba(255,255,255,.15)'; x.fillRect(cx - 24, y0 + 30, 14, hh - 34);
      }
      x.fillStyle = '#b5826d'; x.fillRect(k * 128, 0, 10, h);
    }
    x.fillStyle = '#a8735e'; x.fillRect(0, 262, w, 18); x.fillRect(0, 0, w, 14);
  });
}
function texReloj() { return new THREE.CanvasTexture(lienzo(128, 128, (x) => { x.fillStyle = '#f7f3e8'; x.beginPath(); x.arc(64, 64, 62, 0, 7); x.fill(); x.strokeStyle = '#222'; x.lineWidth = 4; x.stroke(); for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; x.fillStyle = '#222'; x.fillRect(64 + Math.sin(a) * 50 - 2, 64 - Math.cos(a) * 50 - 2, 5, 5); } x.lineWidth = 5; x.beginPath(); x.moveTo(64, 64); x.lineTo(64, 26); x.stroke(); x.beginPath(); x.moveTo(64, 64); x.lineTo(92, 70); x.stroke(); })); }
function bandera(x, z, y0) {
  DEC.vc.agregaGeom(new THREE.CylinderGeometry(.09, .12, 12, 6), mat4(x, y0 + 6, z), col3('#ccc'));
  const t = tex('bandera-mexico', () => lienzo(300, 171, (c, w, h) => { c.fillStyle = '#006847'; c.fillRect(0, 0, w / 3, h); c.fillStyle = '#fff'; c.fillRect(w / 3, 0, w / 3, h); c.fillStyle = '#ce1126'; c.fillRect(2 * w / 3, 0, w / 3, h); c.fillStyle = '#8a6a2a'; c.beginPath(); c.arc(w / 2, h / 2, 18, 0, 7); c.fill(); }));
  const g = new THREE.PlaneGeometry(5, 2.85, 10, 1); const m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ map: t, side: THREE.DoubleSide }));
  m.position.set(x + 2.5, y0 + 10.5, z); scene.add(m);
  const p0 = g.attributes.position.array.slice();
  ANIMA.push((dt, t) => { const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const u = p0[i * 3] + 2.5; p.setZ(i, Math.sin(u * 1.3 - t * 4) * .22 * u / 5); } p.needsUpdate = true; });
}
function portal(x, z, lado) { // portal con arcos (frente a la plaza)
  const g = DEC.vc, d = 16, L = 86;
  const cx = x + lado * (d / 2 + 4);
  reserva(Math.min(x, cx + lado * d / 2) - 2, -46, Math.max(x, cx + lado * d / 2) + 2, 46);
  edificio(cx, z, d, L, 11, 0, 'colonial');
  // arcada
  for (let k = -10; k <= 10; k++) {
    const zz = z + k * 4.1; g.caja(x + lado * 1.2, 0, zz, .9, 5.2, .9, 0, col3(CANTERA));
    colAgrega({ x: x + lado * 1.2, z: zz, r: .6 });
  }
  g.caja(x + lado * 2.4, 5.2, z, 3.4, 1.6, L, 0, col3(CANTERA2)); g.caja(x + lado * 2.6, 6.8, z, 3.8, .4, L + .5, 0, col3('#a87a66'));
  letrero(lado < 0 ? 'PORTAL ALDAMA' : 'PORTAL GUERRERO', 9, 1.1, x + lado * .7, 6, z, -lado * Math.PI / 2, { fondo: '#e3c3ae', color: '#5b3a28', borde: false }, false);
}
// agua de la fuente (partículas)
function chorros(x, z, r) {
  const N = LIG ? 120 : 320, pos = new Float32Array(N * 3), vel = [];
  for (let i = 0; i < N; i++) vel.push({ k: i % 5, t: Math.random() * 1.2 });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const pts = new THREE.Points(g, new THREE.PointsMaterial({ color: 0xdff3ff, size: .28, transparent: true, opacity: .85 })); scene.add(pts);
  ANIMA.push((dt) => {
    for (let i = 0; i < N; i++) {
      const v = vel[i]; v.t += dt; if (v.t > 1.2) v.t -= 1.2; const t = v.t;
      if (v.k < 4) { const a = v.k * Math.PI / 2 + Math.PI / 4, d = r - .3 - t * 2.4; pos[i * 3] = x + Math.sin(a) * d; pos[i * 3 + 2] = z + Math.cos(a) * d; pos[i * 3 + 1] = 2.2 + t * 1.2 - t * t * 2.6; }
      else { const a = i * 2.4; const d = t * 1.6; pos[i * 3] = x + Math.sin(a) * d; pos[i * 3 + 2] = z + Math.cos(a) * d; pos[i * 3 + 1] = 6.2 + t * 2.2 - t * t * 4.9; }
    }
    g.attributes.position.needsUpdate = true;
  });
}

// ============================================================
//  CALZADA, ARCO Y PUENTE DEL AMOR
// ============================================================
function calzadaArco() {
  const g = DEC.vc, CZ = caminoPorNombre('Calzada de los Héroes'), sA = 46, tmp = {};
  // ---- Calzada de los Héroes: el paseo peatonal de cantera es la franja central del camino (ver perfil 'calzada'); aquí van
  //      las estatuas, los bolardos que lo separan del arroyo y el Panteón Taurino. El río se construye antes para no sembrar encima.
  construyeRio();
  const libre = s => Math.abs(s - RIO.sCalz) > 66 && ![0, 9, -9].some(lat => { CZ.en(s, lat, tmp); return sobreAsf(tmp.x, tmp.z, 0, CZ); });
  for (let s = sA + 30, n = 0; s < RIO.sCalz + 190; s += 24, n++) for (const sx of [-1, 1]) { // estatuas de héroes sobre pedestales, del Arco hasta pasar el Puente del Amor
    if (!libre(s)) continue;
    const p = CZ.en(s, sx * 2.6, {}); estatuaHeroe(p.x, p.z, Math.atan2(sx * p.tz, -sx * p.tx), n * 2 + (sx > 0 ? 1 : 0));   // de cara al paseo
  }
  for (const sx of [-1, 1]) for (let s = 12; s < RIO.sCalz + 190; s += 8) { // bolardos de cantera: el paseo es peatonal (del Arco hasta pasar el Puente del Amor)
    const p = CZ.en(s, sx * 10.25, {}), q = CZ.en(s, sx * 9, {}), r = CZ.en(s, sx * 10.6, {});
    if (sobreAsf(r.x, r.z, 0, CZ) || sobreAsf(q.x, q.z, 0, CZ) || Math.abs(rioLat(r.x, r.z).d) < RIO.M + 1) continue;
    g.caja(p.x, .2, p.z, .34, .7, .34, Math.atan2(p.tx, p.tz), col3(CANTERA2)); colAgrega({ x: p.x, z: p.z, r: .42 });
  }
  // El Arco y el Panteón Taurino van en un marco local alineado con la recta de la Calzada: origen local (0, 660) = el Arco,
  // +z local = la Calzada hacia el oriente, -x local = acera sur (ahí queda el Panteón Taurino con su jardín, junto al Arco).
  const A = CZ.en(sA, 0, {}), B = CZ.en(sA + 60, 0, {}), angA = Math.atan2(B.x - A.x, B.z - A.z);
  conMarco(A.x, A.z, angA, panteonTaurino, 0, 660);
  conMarco(A.x, A.z, angA, arcoCalzada, 0, 660);
}
function arcoCalzada() {   // en su marco local: el Arco en (0, 660); frente norte local (-z) = hacia el Centro, por donde llega Madero
  const g = DEC.vc, zA = 660;
  reserva(-12, zA - 9, 12, zA + 9);
  letrero('CALZADA DE LOS HÉROES', 9, 1.1, 0, 3.4, zA + 24, 0, { fondo: '#c99a84', color: '#5b3a28', borde: false, fuente: 'Georgia, serif' });
  for (const s of [-1, 1]) colAgrega({ x: s * 8.5, z: zA, hx: 1.6, hz: 3.6, a: 0 });
  if (!impostor('arco-calzada', 33, 0, .2, zA, Math.PI, { perfilNec: true })) {
    const sh = new THREE.Shape(); const W = 10, Hh = 21, ab = 7, ah = 13;
    sh.moveTo(-W, 0); sh.lineTo(-ab, 0); sh.lineTo(-ab, ah); sh.absarc(0, ah, ab, Math.PI, 0, true); sh.lineTo(ab, 0); sh.lineTo(W, 0); sh.lineTo(W, Hh); sh.lineTo(-W, Hh); sh.closePath();
    const geoA = new THREE.ExtrudeGeometry(sh, { depth: 6, bevelEnabled: false, curveSegments: 16 });
    g.agregaGeom(geoA, mat4(0, .2, zA - 3), col3(CANTERA));
    for (const s of [-1, 1]) { // pilastras y columnas adosadas
      for (const zf of [zA - 3.4, zA + 3.4]) { g.caja(s * 8.5, .2, zf, 2.2, 21, .8, 0, col3(CANTERA2)); g.agregaGeom(new THREE.CylinderGeometry(.45, .5, 15, 10), mat4(s * 8.5, 8, zf + Math.sign(zf - zA) * .6), col3('#e0bba6')); }
    }
    g.caja(0, 21.2, zA, 21.4, 1, 7.2, 0, col3(CANTERA2));   // cornisa
    g.caja(0, 22.2, zA, 16, 4.2, 5.6, 0, col3(CANTERA));    // ático
    g.caja(0, 26.4, zA, 17, .6, 6, 0, col3(CANTERA2));
    g.caja(0, 27, zA, 7.4, .5, 4.6, 0, col3(CANTERA2)); g.caja(0, 27.5, zA, 6.6, 1.8, 3.9, 0, col3(CANTERA)); g.caja(0, 29.3, zA, 7.2, .4, 4.4, 0, col3(CANTERA2));   // pedestal del león
    leonArco(0, 29.7, zA, Math.PI, 3.1);                       // el león (bronce) mira hacia el centro (norte): el símbolo de León
    LUCES_HITO.push([0, 31, zA - 4], [0, 31, zA + 4]);
    for (const zf of [zA - 2.85, zA + 2.85]) letrero('LEÓN', 6, 1.6, 0, 24.3, zf + Math.sign(zf - zA) * .02, zf < zA ? Math.PI : 0, { fondo: '#c99a84', color: '#5b3a28', borde: false, fuente: 'Georgia, serif' }, false);
    planoArte('arco-calzada-frente', 22, 34, 0, 17.2, zA - 3.65, Math.PI);
    planoArte('arco-calzada-frente', 22, 34, 0, 17.2, zA + 3.65, 0);
  }
  HITOS.push({ n: 'Arco de la Calzada', x: 0, z: zA, h: 36, ico: '∩', col: '#c9773f' });
  LUCES_HITO.push([-8.5, 9, zA - 5], [8.5, 9, zA - 5], [-8.5, 9, zA + 5], [8.5, 9, zA + 5], [0, 31, zA]);
}

// ============================================================
//  BOULEVARD LÓPEZ MATEOS: Estadio, Plaza Stadium, Zona Piel, Poliforum, Feria, Altacia, Vía Alta
// ============================================================
function lopezMateos() {
  const g = DEC.vc, LM = caminoPorNombre('Boulevard Adolfo López Mateos'), U = TRAZO.lugares;
  // ---- Estaciones del Optibús en el camellón central ----
  const nombres = [[-838, 'Estación Hermanos Aldama'], [-500, 'Estación Centro'], [60, 'Estación Expiatorio'], [718, 'Estación Trigo'], [1320, 'Estación Zona Piel'], [1962, 'Estación Estadio'], [U.cruceVilla.c[0] - 95, 'Estación Poliforum'], [U.cruceGuadalupe.c[0] - 85, 'Estación Barrio de Guadalupe'], [U.cruceSanPedro.c[0] - 85, 'Estación San Pedro'], [U.cruceJerez.c[0] - 85, 'Estación Paseo de Jerez'],
    [ALT.x + 330, 'Estación Altacia'], [oX(4700), 'Estación Vía Alta'], [oX(5700), 'Estación Milenio'], [oX(6400), 'Estación Eje Metropolitano']];   // OpenStreetMap no trae las estaciones: van antes de cada cruce real
  for (const [x, n] of nombres) {
    const s = zEnCamino(LM, x).s; ESTACIONES.push({ s, n });
    for (let k = -1; k <= 1; k++) {
      const p = LM.en(s + k * 12, 0, {}), a = Math.atan2(p.tx, p.tz);
      g.caja(p.x, 0, p.z, 2.9, .9, 12.2, a, col3('#cfcac0'));
      DEC.vc.caja(p.x, 3.4, p.z, 3.6, .25, 12.6, a, col3('#2c7a4b'));
      for (const e of [-5.5, 5.5]) g.caja(p.x + p.tx * e * 0, .9, p.z, .2, 2.5, .2, a, col3('#777'));
      colAgrega({ x: p.x, z: p.z, hx: 1.45, hz: 6.1, a });
    }
    const p = LM.en(s, 0, {}); const a = Math.atan2(p.tx, p.tz);
    letrero('OPTIBÚS\n' + n.replace('Estación ', ''), 3.4, 1.3, p.x, 4.4, p.z, a + Math.PI / 2, { fondo: '#2c7a4b' }, false);
  }
  // ---- Estadio León, Plaza Stadium, Feria y Poliforum, en su lugar real ----
  // Mapa real: pasando el Boulevard Vasco de Quiroga, del lado SUR de López Mateos (a mano derecha yendo hacia Héroes de León), está el Hotel
  // Plaza Stadium en la esquina y enseguida el Estadio; luego el Domo y la entrada principal de la Feria; los juegos mecánicos y el Palenque
  // quedan atrás del Estadio, hasta Paseo de los Niños; y en la esquina con Francisco Villa, el Poliforum, que da su fachada a ese boulevard.
  // Marco local sobre el boulevard: origen = cruce con Vasco de Quiroga, +x = López Mateos hacia el sureste, +z = alejándose del boulevard (al sur).
  const pv = TRAZO.ejes.vasco[0], sV = frenteA(LM, pv, 0).s, pA = LM.en(sV + 30, 0, {}), pB = LM.en(sV + 430, 0, {}), lAB = Math.hypot(pB.x - pA.x, pB.z - pA.z);
  const ux = (pB.x - pA.x) / lAB, uz = (pB.z - pA.z) / lAB, angLM = Math.atan2(-uz, ux);
  const loc = c => [(c[0] - pv[0]) * ux + (c[1] - pv[1]) * uz, -(c[0] - pv[0]) * uz + (c[1] - pv[1]) * ux];   // punto real → (a lo largo del boulevard, fondo)
  // el Estadio va con su eje largo perpendicular al boulevard (como el real): su +x local apunta a López Mateos
  conMarco(U.estadio.c[0], U.estadio.c[1], angLM + Math.PI / 2, () => estadio(0, 0, 1, { alBoulevard: true }));
  conMarco(pv[0], pv[1], angLM, () => {   // Plaza Stadium y Hotel Plaza Stadium: esquina de Vasco de Quiroga (mismas medidas de antes; local = x - 1776, z - 1008)
    reserva(1800, 1028, 1868, 1136);
    edificio(1834, 1052, 60, 30, 9, 0, 'comercial');
    letrero('PLAZA STADIUM', 26, 3.4, 1834, 11.4, 1036.6, Math.PI, { fondo: '#0c3b6e', color: '#ffd23f' }, false);
    edificio(1836, 1112, 34, 26, 26, 0, 'vidrio'); letrero('HOTEL PLAZA STADIUM', 18, 2, 1836, 23, 1098.6, Math.PI, { fondo: '#0c3b6e' }, false);
    planoArte('plaza-stadium-entrada', 24, 16, 1834, 8, 1036.4, Math.PI);
  }, 1776, 1008);
  conMarco(pv[0], pv[1], angLM, () => feria({ entrada: loc(U.feria.c), domo: loc(U.domoFeria.c), juegos: loc(U.feriaJuegos.c), palenque: loc(U.palenque.c), bares: loc(U.feriaBares.c) }));
  { const q = frenteA(caminoPorNombre('Boulevard Francisco Villa'), U.poliforum.c, 104, 70);   // 70 m al sur del centroide: la esquina con López Mateos es del hotel
    conMarco(q.x, q.z, q.ang, () => poliforum(0, 0, 1, { alBoulevard: true })); }
  // ---- Chedraui (al sur de López Mateos, pasando Francisco Villa), con su estacionamiento hacia el boulevard ----
  { const q0 = frenteA(LM, U.chedraui.c, 0), q = frenteA(LM, U.chedraui.c, Math.max(120, q0.d));
    conMarco(q.x, q.z, q.ang, () => { const fr = Math.max(120, q0.d) - 26;
      reserva(-62, -38, 62, fr); edificio(0, 0, 112, 68, 11, 0, 'comercial');
      g.caja(0, 0, 35.5, 40, 14, 3, 0, col3('#f47b20')); letrero('CHEDRAUI', 30, 4.4, 0, 11, 37.2, 0, { fondo: '#f47b20', color: '#ffffff', borde: false }, false);
      estacionamiento(-56, 42, 56, fr - 2); }); }
  // ---- Forum Cultural Guanajuato (al sur de la Calzada, entre la Calzada de las Artes y Vasco de Quiroga) y restaurantes de la Calzada ----
  forumCultural(); restaurantesCalzada();
  // ---- Parque Explora: sobre el Boulevard Paseo de los Niños (entre Vasco de Quiroga y Francisco Villa), al sur de la Feria ----
  { const q = frenteA(caminoPorNombre('Boulevard Paseo de los Niños'), U.explora.c, 80); explora(q.x, q.z, q.ang); }
  // ---- Zona Piel (al NORTE de López Mateos, sobre Hilario Medina): arco de entrada, bota gigante y Plaza del Zapato ----
  const HM = caminoPorNombre('Boulevard Hilario Medina');
  { const pe = HM.en(110, 0, {});
    conMarco(pe.x, pe.z, Math.atan2(-pe.tx, -pe.tz), () => {   // +z local = hacia López Mateos (por donde se llega)
      for (const s of [-1, 1]) { g.caja(s * 18.5, 0, 0, 2, 9, 2, 0, col3('#6b4423')); colAgrega({ x: s * 18.5, z: 0, r: 1.4 }); }
      g.caja(0, 9, 0, 39, 2.6, 1.6, 0, col3('#6b4423'));
      letrero('ZONA PIEL · LEÓN', 30, 2.2, 0, 10.3, -.85, Math.PI, { fondo: '#5a3416', color: '#f3d9a0', fuente: 'Georgia, serif' }, false);
      letrero('ZONA PIEL · LEÓN', 30, 2.2, 0, 10.3, .85, 0, { fondo: '#5a3416', color: '#f3d9a0', fuente: 'Georgia, serif' }, false);
      planoArte('zona-piel-arco', 39, 26, 0, 13, 1, 0);
    }); }
  // bota gigante de piel (icono de la zona), en la esquina de Hilario Medina con López Mateos, de frente al boulevard
  { const q = frenteA(LM, [U.plazaPiel.c[0] - 16, U.plazaPiel.c[1]], 27); conMarco(q.x, q.z, q.ang, () => bota(0, 0)); }
  { const q = frenteA(LM, U.plazaZapato.c, 40, 12);   // Plaza del Zapato: al oriente de Hilario Medina, fachada a López Mateos
    conMarco(q.x, q.z, q.ang, () => { reserva(-33, -17, 33, 19); edificio(0, 0, 60, 30, 9, 0, 'piel');
      letrero('PLAZA DEL ZAPATO', 30, 3, 0, 11, 15.4, 0, { fondo: '#5a3416', color: '#f3d9a0', fuente: 'Georgia, serif' }, false); }); }
  // ---- Central de Autobuses de León: edificio en MEDIA LUNA CÓNCAVA abierto hacia Hilario Medina (foto y mapa de Jorge, 10-dic),
  //      al oriente del boulevard, entre Blvd. La Luz y C. Españita; adentro de la curva, la vuelta de los taxis con su estacionamiento ----
  { const q = frenteA(HM, [1560, 470], 12);
    conMarco(q.x, q.z, q.ang, () => {   // local: +z = hacia Hilario Medina; el centro de la curva queda junto al boulevard
      const C = [0, -8], R = 78, A = 1.42, N = 26, H = 12, D = 20;
      const BL = col3('#f1f1ee'), BL2 = col3('#dcdcd8'), ROJO = col3('#b3262e'), VID = col3('#3d5566'), GRIS = col3('#9a9da0'), ASF = col3('#55585b');
      reserva(-100, -100, 140, -2);
      const P = (t, r) => [C[0] + Math.sin(t) * r, C[1] - Math.cos(t) * r];
      for (let k = 0; k < N; k++) {
        const t0 = -A + 2 * A * k / N, t1 = -A + 2 * A * (k + 1) / N, tm = (t0 + t1) / 2, L = 2 * (R + D / 2) * Math.sin(A / N) + .4;
        const ang = tm, m = P(tm, R + D / 2);
        g.caja(m[0], 0, m[1], L, H, D, ang, BL2);                                       // cuerpo (3 pisos)
        const f = P(tm, R + .3);
        for (const y of [0, 4.1, 8.2]) { g.caja(f[0], y + .9, f[1], L - .3, 2.4, .3, ang, VID); g.caja(f[0], y + 3.3, f[1], L, .8, .5, ang, BL); }   // ventanales y losas blancas
        if (k % 2 === 0) g.caja(f[0], 4.9, f[1], L, .35, .7, ang, ROJO);               // barandal rojo
        g.caja(f[0], H, f[1], L + .2, 1.4, .9, ang, BL);                                // pretil donde va el letrero
        const c = P(tm, R - 9);                                                          // marquesina curva sobre el andén de taxis
        g.caja(c[0], 5, c[1], L * (R - 9) / R + .3, .35, 9, ang, BL);
        if (k % 3 === 0) { const pc = P(tm, R - 13); g.caja(pc[0], 0, pc[1], .45, 5, .45, 0, GRIS); }
        colAgrega({ x: m[0], z: m[1], hx: L / 2, hz: D / 2, a: ang });
      }
      // letrero ESTACIÓN CENTRAL DE AUTOBUSES en letras sobre la curva, de cara al boulevard
      const pal = ['ESTACIÓN', 'CENTRAL', 'DE', 'AUTOBUSES'];
      pal.forEach((w, k) => { const t = -.62 + k * .41, f = P(t, R - .4); letrero(w, w.length * 1.7, 2, f[0], H + 1.1, f[1], t + Math.PI, { fondo: '#f1f1ee', color: '#1d4e89', borde: false }, false); });
      // patio de la vuelta: piso, isletas naranjas y estacionamiento
      DEC.vc2.quad([-70, .04, -10], [70, .04, -10], [70, .04, -80], [-70, .04, -80], undefined, ASF);
      for (const lx of [-14, 14]) { g.caja(lx, 0, -32, 1.4, .3, 16, 0, col3('#e39b2d')); }   // isletas naranjas adentro de la vuelta
      for (let k = 0; k < 5; k++) { const lx = [-28, -21, -7, 7, 21][k];   // fuera de las isletas naranjas
        const col = ['#13883f', '#f4f4f2', '#13883f', '#2c3e50', '#13883f'][k]; autoEstacionado(g, lx, -32, 0, col, { tipo: col === '#13883f' ? 'taxi' : 'sedan2', tMax: 1200 }); }   // taxis esperando adentro de la vuelta
      // estacionamiento de varios pisos en la punta norte, con barandales rojos (como en la foto)
      { const e = [120, -34]; g.caja(e[0], 0, e[1], 30, 13, 40, 0, BL); for (const y of [3.2, 6.6, 10]) g.caja(e[0], y, e[1], 30.4, .9, 40.4, 0, ROJO); colAgrega({ x: e[0], z: e[1], hx: 15, hz: 20, a: 0 }); }   // detrás de la banqueta, sin invadir Hilario Medina
      // andenes de autobuses foráneos detrás de la media luna
      const COLS = ['#f4f4f2', '#d62828', '#1d4e89', '#2a9d8f', '#e9c46a', '#6c757d'];
      for (let k = 0; k < 14; k++) { const t = -1.2 + k * .185, b = P(t, R + D + 9); autoEstacionado(g, b[0], b[1], t, COLS[k % COLS.length], { tipo: 'camion', tMax: 1200 }); }   // autobuses de verdad (js/estacionamiento.js): se mueven si los chocas
      placaHito('CENTRAL DE AUTOBUSES', -30, 4, 0, 10);
      LUCES_HITO.push(...[-.8, 0, .8].map(t => { const f = P(t, R - 3); return [f[0], 14, f[1]]; }));
    });
    HITOS.push({ n: 'Central de Autobuses', x: q.x, z: q.z, h: 22, ico: '🚌', col: '#1d4e89' }); }
  // ---- Fiscalía (Jorge 10-dic: si te arrestan por delito apareces aquí). Al poniente de Hilario Medina, frente a la Central ----
  { const q = frenteA(HM, [1440, 560], 22);
    conMarco(q.x, q.z, q.ang, () => {   // local +z = hacia Hilario Medina
      const CON = col3('#d9d4ca'), CON2 = col3('#bdb7ab'), VID = col3('#33495a'), AZ = col3('#173a6b'), GR = col3('#8d8f91');
      reserva(-30, -22, 30, 14);
      g.caja(0, 0, -6, 52, 15, 22, 0, CON); colAgrega({ x: 0, z: -6, hx: 26, hz: 11, a: 0 });          // cuerpo de 4 pisos
      for (const y of [1.2, 4.8, 8.4, 12]) g.caja(0, y, 5.1, 50, 2.2, .3, 0, VID);                       // franjas de ventanas
      for (const lx of [-24, -12, 0, 12, 24]) g.caja(lx, 0, 5.3, 1.2, 15.2, .6, 0, CON2);                // pilastras
      g.caja(0, 0, 9, 16, 4.6, 7, 0, CON2); g.caja(0, 4.6, 9, 18, .5, 8, 0, AZ);                          // pórtico de entrada
      for (const lx of [-7, 7]) g.caja(lx, 0, 12.4, .6, 4.6, .6, 0, GR);
      g.caja(0, 15, -6, 53, 1, 23, 0, CON2);                                                             // pretil
      letrero('FISCALÍA GENERAL DEL ESTADO DE GUANAJUATO', 34, 2.4, 0, 16.9, 5.4, 0, { fondo: '#173a6b', color: '#ffffff', borde: false }, false);
      letrero('FISCALÍA REGIONAL LEÓN', 13, 1.4, 0, 5.6, 13.1, 0, { fondo: '#173a6b', color: '#ffffff', borde: false }, false);
      g.caja(-20, 0, 11, .25, 9, .25, 0, GR); g.caja(20, 0, 11, .25, 9, .25, 0, GR);                     // astas
    });
    FISCALIA.c = HM; FISCALIA.s = q.s; FISCALIA.lado = q.lado; FISCALIA.x = q.x; FISCALIA.z = q.z;
    HITOS.push({ n: 'Fiscalía', x: q.x, z: q.z, h: 20, ico: '⚖', col: '#173a6b' }); }
  // ---- Centro Comercial Altacia (trazo real: 21°5'33" N, 101°37'34" O): al SURPONIENTE de López Mateos, pegado al paso elevado de
  //      Torres Landa / Silao–León; fachada de frente al boulevard con un estacionamiento enorme en medio (fotos de Jorge, 10-dic):
  //      gran marquesina blanca ondulada en voladizo, terrazas de 3 niveles con barandal de vidrio, muro curvo color cobre con las letras
  //      ALTACIA detrás de palmeras, cubo de vidrio oscuro, carril de ascenso con franjas naranja y negro; Liverpool en la punta sureste ----
  { const q = frenteA(LM, [5223, 3746], 215);
    conMarco(q.x, q.z, q.ang, () => {   // local: +z = hacia López Mateos (el eje del boulevard queda en z = 215), x = a lo largo del boulevard
      const BL = col3('#f3f2ee'), BL2 = col3('#e2dfd8'), GR = col3('#8d8f90'), COB = col3('#9a5a36'), VID = col3('#2e3d45'), VC = col3('#a9cbd6'),
        NAR = col3('#e8892c'), NEG = col3('#26282a'), ASF = col3('#4d5052'), TRONCO = col3('#8a6d4b'), HOJA = col3('#3f7a34'), HOJA2 = col3('#4f8f3c');
      reserva(-275, -175, 275, 190);
      // cuerpo principal (3 niveles) y azotea
      g.caja(0, 0, -78, 330, 19, 150, 0, BL2); TECHOS.quad([-165, 19.02, -3], [165, 19.02, -3], [165, 19.02, -153], [-165, 19.02, -153], undefined, col3('#a19c93'));
      colAgrega({ x: 0, z: -78, hx: 165, hz: 75, a: 0 });
      // terrazas abiertas: losas blancas que salen 7 m con barandal de vidrio, y locales al fondo
      for (const y of [0, 6.3, 12.6]) {
        if (y > 0) g.caja(-10, y - .7, 3.5, 250, .7, 7, 0, BL);
        g.caja(-10, y + .1, 6.8, 250, 1.1, .12, 0, VC);
        g.caja(-10, y, -2.6, 250, 4.6, .3, 0, VID);                       // aparadores
        for (let x = -130; x <= 110; x += 16) g.caja(x, y + 4.6, -2.4, 15.4, .9, .35, 0, col3(['#6b2e1f', '#1f3b57', '#2a2a2a', '#7a5a2a'][(x / 16 & 3 + 4) % 4]));   // letreros de los locales
      }
      for (let x = -130; x <= 110; x += 20) g.caja(x, 0, 6.5, .7, 19, .7, 0, GR);   // columnas delgadas
      // marquesina blanca ondulada en voladizo (la "ola" de la foto)
      { const yk = k => 21.5 + Math.sin(k * .28) * 1.6, dk = k => 26 + Math.sin(k * .21 + 1) * 6, xk = k => -175 + k * 8, BLc = [.96, .96, .95], SOM = [1, 1, 1];
        for (let k = 0; k < 40; k++) { const a = [xk(k), yk(k)], b = [xk(k + 1), yk(k + 1)], za = -6 + dk(k), zb = -6 + dk(k + 1);
          g.quad([a[0], a[1], za], [b[0], b[1], zb], [b[0], b[1], -6], [a[0], a[1], -6], undefined, BLc);                 // cara de arriba
          g.quad([a[0], a[1] - .6, -6], [b[0], b[1] - .6, -6], [b[0], b[1] - .6, zb], [a[0], a[1] - .6, za], undefined, SOM);   // cara de abajo
          g.quad([a[0], a[1] - .6, za], [b[0], b[1] - .6, zb], [b[0], b[1], zb], [a[0], a[1], za], undefined, BLc); } }   // canto
      for (const [x, z] of [[-150, 14], [-60, 18], [30, 16], [120, 14]]) g.caja(x, 0, z, 1, 22, 1, 0, GR);
      // muro curvo color cobre con las letras ALTACIA (poniente de la fachada) y cubo de vidrio oscuro
      for (let k = 0; k < 10; k++) { const t = -1.1 + k * .22, cx = -150 + Math.sin(t) * 26, cz = 2 + Math.cos(t) * 12; g.caja(cx, 0, cz, 6, 18, 2.5, t, COB); }
      letrero('ALTACIA', 26, 5, -150, 11, 16.6, 0, { fondo: '#9a5a36', color: '#ffffff', borde: false, fuente: 'Georgia, serif' }, false);
      g.caja(-92, 0, 6, 20, 20, 13, 0, VID); for (const y of [4, 8, 12, 16]) g.caja(-92, y, 12.6, 20.2, .25, .2, 0, GR);
      // palmeras frente a la fachada (tapan parte del letrero, como en la foto)
      const palma = (x, z, h) => { g.caja(x, 0, z, .7, h, .7, 0, TRONCO); for (let a = 0; a < 7; a++) { const t = a * 2 * Math.PI / 7, c = Math.cos(t), s = Math.sin(t); for (const [r, y, l] of [[1.4, h - .1, 2.6], [3.2, h - .7, 2], [4.6, h - 1.6, 1.6]]) g.caja(x + s * r, y, z + c * r, .7 - r * .08, .3, l, t, a % 2 ? HOJA : HOJA2); } g.caja(x, h - .9, z, 1.4, 1.2, 1.4, 0, HOJA); colAgrega({ x, z, r: .5 }); };
      for (const [x, z] of [[-172, 19], [-160, 22], [-146, 19], [-132, 23], [-120, 19], [-74, 20], [-40, 20], [0, 20], [40, 20], [80, 20], [118, 20]]) palma(x, z, 10 + (x * 7 & 3));
      // carril de ascenso y descenso con franjas naranja y negro, y conos
      DEC.vc2.quad([-180, .04, 34], [180, .04, 34], [180, .04, 12], [-180, .04, 12], undefined, ASF);
      for (let k = 0; k < 16; k++) g.caja(-60 + k * 2.4, 0, 23, 1.2, .06, 20, 0, k % 2 ? NEG : NAR);
      for (let k = 0; k < 7; k++) g.caja(-66 + k * 4.5, 0, 31, .4, .75, .4, 0, NAR);
      // Liverpool: tienda ancla en la punta sureste (bloque rojo óxido + bloque blanco con el logotipo)
      g.caja(212, 0, -70, 80, 22, 130, 0, BL); g.caja(195, 0, -4, 46, 24, 4, 0, col3('#8f3b2b'));
      letrero('liverpool', 28, 5, 232, 16, 3.2, 0, { fondo: '#ffffff', color: '#e10098', borde: false, fuente: 'Arial, sans-serif' }, false);
      colAgrega({ x: 212, z: -70, hx: 40, hz: 65, a: 0 });
      // estacionamiento enorme entre el centro comercial y López Mateos: filas de cajones con camellones y arbolitos
      zona55(-250, 34, 250, 182);
      zona55(-262.5, 34, -249.6, 199);
      LOTE.m = { x: q.x, z: q.z, ang: q.ang };
      for (let z = 40; z < 182; z += 24) { estacionamiento(-250, z, 250, z + 16, LOTE); if (z + 20 < 182) { g.caja(0, 0, z + 20, 480, .25, 3, 0, col3('#b9b4a6')); for (let x = -230; x <= 230; x += 46) ARBOLES.push([x, z + 20, 4.5, 2, '#5f9a45', 0]); } }
      // acceso poniente con casetas y PLUMAS (Jorge 10-dic): carril de entrada (x≈-252.6) y de salida (x≈-259.4) entre el estacionamiento y López Mateos;
      // las plumas se mueven en js/estacionamiento.js (una para entrar y otra para salir, auto por auto)
      { const p = new Geo(); p.quad([-262.5, .035, 199], [-249.6, .035, 199], [-249.6, .035, 34], [-262.5, .035, 34], [0, 0, 1.6, 0, 1.6, 20.6, 0, 20.6]); scene.add(p.malla(matPiso('asf'), 'acceso-altacia'));
        const AM = col3('#f2c230'), BLc = col3('#ffffff'), CAS = col3('#e9e6df'), VIDc = col3('#5d7f8c');
        g.caja(-256, 0, 184, 1.5, .18, 11, 0, AM);                                                     // isla con guarnición amarilla
        g.caja(-256, .18, 182.6, 1.3, 2.3, 2.2, 0, CAS); g.caja(-256, 2.48, 182.6, 1.9, .16, 2.8, 0, BL);   // caseta
        for (const sx of [-1, 1]) g.caja(-256 + sx * .66, 1.1, 182.6, .04, .9, 1.6, 0, VIDc);
        g.caja(-255.05, .18, 185, .42, 1.05, .42, 0, AM); g.caja(-256.95, .18, 185, .42, 1.05, .42, 0, AM);   // gabinetes de las plumas
        g.caja(-255.05, .18, 186.2, .3, 1.2, .3, 0, col3('#3a3d40')); g.caja(-256.95, .18, 183.8, .3, 1.2, .3, 0, col3('#3a3d40'));   // boleteras
        g.caja(-252.6, 0, 188.4, 4.4, .02, .3, 0, BLc); g.caja(-259.4, 0, 181.6, 4.4, .02, .3, 0, BLc);   // líneas de alto
        for (let k = 0; k < 6; k++) g.caja(-252.6, 0, 160 - k * 22, .5, .02, 3, 0, BLc);   // flechas simples del carril
        colAgrega({ x: -256, z: 184, hx: .8, hz: 5.5, a: 0 });
        letrero('ENTRADA', 3.6, .9, -252.6, 3.6, 189.6, 0, { fondo: '#1f6f3a', color: '#ffffff' }, false);
        letrero('SALIDA', 3.6, .9, -259.4, 3.6, 189.6, 0, { fondo: '#9b1c1c', color: '#ffffff' }, false);
        for (const x of [-254.4, -250.8, -261.2, -257.6]) g.caja(x, 0, 189.6, .15, 3.2, .15, 0, GR); }
      // tótem junto al boulevard
      g.caja(150, 0, 186, 5, 16, 2, 0, BL); letrero('ALTACIA', 4.6, 2.2, 150, 12, 187.1, 0, { fondo: '#ffffff', color: '#9a5a36', borde: false, fuente: 'Georgia, serif' }, false);
      colAgrega({ x: 150, z: 186, hx: 2.6, hz: 1.2, a: 0 });
      fachadaArte('altacia-frente', 330, 0, 0, 8, 0);   // arte de ChatGPT (si existe): fachada completa vista de frente
      LUCES_HITO.push([-150, 16, 22], [0, 20, 20], [150, 14, 188]);
      HITOS.push({ n: 'Altacia', x: 0, z: -40, h: 40, ico: 'A', col: '#9a5a36' });
    }); }
  enOriente(() => {
  // ---- Vía Alta (norte del boulevard) ----
  reserva(4300, 760, 4640, 975);
  edificio(4470, 880, 300, 120, 15, 0, 'comercial');
  for (const [x, h] of [[4360, 62], [4580, 48]]) edificio(x, 800, 34, 30, h, 0, 'vidrio');
  g.caja(4470, 0, 943, 50, 22, 6, 0, col3('#2d2f33'));
  letrero('VÍA ALTA', 30, 5.5, 4470, 17, 946.2, 0, { fondo: '#2d2f33', color: '#ffffff', borde: false }, false);
  for (const [x0, x1] of [[4320, 4440], [4500, 4630]]) {
    zona55(x0, 946, x1, 975);
    estacionamiento(x0, 946, x1, 975, 0);
  }
  planoArte('via-alta-entrada', 45, 30, 4470, 15, 946.4, 0);
  });
  // ---- letreros elevados (señalamiento verde) ----
  // (se leen yendo hacia el oriente: → = lado sur del boulevard, ← = lado norte)
  for (const [x, txt] of [[-80, '→ Centro Histórico · Templo Expiatorio\n↑ Malecón del Río · Zona Piel'], [1040, '↑ Estadio León · Feria · Poliforum\n← Boulevard Hilario Medina · Zona Piel'], [1600, '→ Boulevard Vasco de Quiroga · Forum Cultural\n↑ Estadio León · Feria · Poliforum'],
    [U.cruceVilla.c[0] - 190, '→ Boulevard Francisco Villa · Poliforum · Explora\n↑ Altacia · Boulevard Aeropuerto'], [U.cruceGuadalupe.c[0] - 200, '← Avenida Barrio de Guadalupe · → Avenida Pradera\n↑ Altacia · Boulevard Aeropuerto'],
    [U.cruceJerez.c[0] - 200, '← → Boulevard Paseo de Jerez\n↑ Altacia · Vía Alta · Puerta del Milenio'], [ALT.x - 520, '→ Altacia · Torres Landa\n↑ Vía Alta · Puerta del Milenio'], [ALT.x - 330, '↗ Paso elevado: Carretera Silao–León\n↑ Boulevard Aeropuerto'], [oX(4400), '↑ Puerta del Milenio · Boulevard Aeropuerto\n↑ Eje Metropolitano'], [oX(5900), '↑ Eje Metropolitano\n← Boulevard Cañaveral (por Eje)']]) {
    const s = zEnCamino(LM, x).s; const p = LM.en(s, 10.75, {}), a = Math.atan2(p.tx, p.tz);
    letrero(txt, 11, 3, p.x, 7.4, p.z, a + Math.PI, { fondo: '#0b6b3a' }, false);
    const pa = LM.en(s, 16.5, {}), pb = LM.en(s, 5, {});
    g.caja(pa.x, 0, pa.z, .35, 9, .35, a, col3('#888')); g.caja(pb.x, 0, pb.z, .35, 9, .35, a, col3('#888'));
    const pm = LM.en(s, 10.75, {}); g.caja(pm.x, 8.9, pm.z, 12, .3, .3, a + Math.PI / 2, col3('#888'));
    colAgrega({ x: pa.x, z: pa.z, r: .4 });
  }
  puertaMilenio(oX(5190), oZ(945));
  // ---- Paso elevado de Altacia: letreros en el parapeto ----
  const PM = caminoPorNombre('Paso elevado de Altacia');
  for (const s of [PM.L * .42, PM.L * .55]) for (const lado of [-1, 1]) {
    const p = PM.en(s, lado * 4.85, {}), a = Math.atan2(p.tx, p.tz) + Math.PI / 2;
    letrero('PASO ELEVADO ALTACIA', 12, 1.2, p.x, p.y + .2, p.z, lado > 0 ? a : a + Math.PI, { fondo: '#d9d4ca', color: '#1d4e89', borde: false }, false);
  }
  // luces de colores de noche (Jorge): focos a distancias regulares en los dos costados del puente; todos del MISMO color, que cambia cada 3 s
  { const geo = new Geo(), HI = col3('#2b2b2b');
    for (let s = 6; s < PM.L - 6; s += 11) for (const lado of [-1, 1]) {
      const p = PM.en(s, lado * 5.05, {}); if (p.y < 2.2) continue;
      const nx = -p.tz * lado, nz = p.tx * lado, ux = p.tx, uz = p.tz, y = p.y;   // n = hacia afuera del puente
      const q = (a, b) => [p.x + nx * .05 + ux * a, y + b, p.z + nz * .05 + uz * a];
      geo.quad(lado > 0 ? q(-2.6, -2.4) : q(2.6, -2.4), lado > 0 ? q(2.6, -2.4) : q(-2.6, -2.4), lado > 0 ? q(2.6, 1.6) : q(-2.6, 1.6), lado > 0 ? q(-2.6, 1.6) : q(2.6, 1.6), [0, 0, 1, 0, 1, 1, 0, 1]);   // resplandor en la cara del puente
      DEC.vc.caja(p.x + nx * .25, y - .35, p.z + nz * .25, .35, .25, .4, Math.atan2(ux, uz), HI);                                // foco
    }
    const tx = new THREE.CanvasTexture(lienzo(64, 64, (x) => { const gr = x.createRadialGradient(32, 40, 2, 32, 40, 30); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(.35, 'rgba(255,255,255,.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = gr; x.fillRect(0, 0, 64, 64); }));
    const mat = new THREE.MeshBasicMaterial({ map: tx, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
    const m = geo.malla(mat, 'luces-puente-altacia'); m.visible = false; scene.add(m);
    const COLS = ['#ff2a2a', '#ff8c00', '#ffd400', '#22d36b', '#1fa2ff', '#7a3cff', '#ff3fbf', '#ffffff'].map(c => new THREE.Color(c));
    let t = 0, k = 0; mat.color.copy(COLS[0]);
    ANIMA.push((dt) => { m.visible = CICLO.dia < .45; t += dt; if (t >= 3) { t -= 3; k = (k + 1) % COLS.length; mat.color.copy(COLS[k]); } });
  }
}
// auto estacionado con forma de auto (carrocería, cabina con vidrios oscuros, llantas), no una caja de color
// Enfrente del Teatro Doblado, cruzando Pedro Moreno: placita empedrada (sin pasto) con la estatua de Don Quijote en la esquina (Jorge)
function plazaQuijote(q) {
  const fx = Math.sin(q.ang), fz = Math.cos(q.ang), rx = Math.cos(q.ang), rz = -Math.sin(q.ang), g = DEC.vc;
  const W = (f, r) => [q.x + fx * f + rx * r, q.z + fz * f + rz * r];
  const libre = (f, r) => { const w = W(f, r); return !sobreCamino(w[0], w[1], .3); };
  let f0 = 18; while (f0 < 60 && !libre(f0, 0)) f0 += .5;                 // banqueta de enfrente de Pedro Moreno
  let sg = 1, rE = 0; for (const s of [1, -1]) { let r = 0; while (r < 70 && libre(f0 + 12, s * r)) r += .5; if (r < 70 && (rE === 0 || r < rE)) { rE = r; sg = s; } }
  if (!rE) rE = 30;
  const f1 = f0 + 14, r0 = sg * (rE - .5), r1 = sg * (rE - 26);   // solo el lote de la casa que señaló Jorge (≈ 26 × 14 m)
  const A = W(f0 + .3, r0), B = W(f0 + .3, r1), C = W(f1 - .3, r1), D = W(f1 - .3, r0);
  QUITA.push([Math.min(A[0], B[0], C[0], D[0]), Math.min(A[1], B[1], C[1], D[1]), Math.max(A[0], B[0], C[0], D[0]), Math.max(A[1], B[1], C[1], D[1])]);   // quita SOLO esa casa sin mover ni cambiar las demás
  DEC.vc2.quad([A[0], .07, A[1]], [B[0], .07, B[1]], [C[0], .07, C[1]], [D[0], .07, D[1]], undefined, col3('#cdb79a'));
  // losas en retícula (juntas) y bancas de cantera, algunos árboles en jardinera
  const fm = (f0 + f1) / 2, rm = (r0 + r1) / 2, lf = f1 - f0, lr = Math.abs(r1 - r0);
  for (let k = 1; k < lf / 3; k++) { const p = W(f0 + k * 3, rm); g.caja(p[0], .07, p[1], .06, .02, lr - .6, q.ang + Math.PI / 2, col3('#b9a283')); }
  for (let k = 1; k < lr / 3; k++) { const p = W(fm, r0 - sg * k * 3); g.caja(p[0], .07, p[1], .06, .02, lf - .6, q.ang, col3('#b9a283')); }
  for (const [u, v] of [[.3, .35], [.7, .35], [.3, .75], [.7, .75]]) { const p = W(f0 + lf * u, r0 - sg * lr * v);
    g.caja(p[0], 0, p[1], 2.4, .5, 2.4, q.ang, col3(CANTERA2)); ARBOLES.push([p[0], p[1], 7, 2.7, '#4f8a3a', 0]); colAgrega({ x: p[0], z: p[1], r: 1.3 }); }
  for (const [u, v, a] of [[.5, .35, 0], [.5, .75, 0], [.15, .55, Math.PI / 2], [.85, .55, Math.PI / 2]]) { const p = W(f0 + lf * u, r0 - sg * lr * v);
    g.caja(p[0], 0, p[1], 2.2, .45, .6, q.ang + a, col3(CANTERA)); colAgrega({ x: p[0], z: p[1], hx: 1.1, hz: .3, a: q.ang + a }); }
  // Don Quijote en la esquina (foto de Jorge): figura DE PIE, alta y flaca, bronce con pátina verde, gorguera, barba de candado, jubón,
  // calzas abombadas, piernas largas, capa recogida en el brazo izquierdo y la mano derecha sobre el muslo; pedestal de cantera clara
  const E = W(f0 + 3.2, r0 - sg * 3.2), aQ = q.ang + Math.PI + sg * Math.PI / 4;   // mira hacia el cruce
  conMarco(E[0], E[1], aQ, () => {
    const V = col3('#8fb9a3'), V2 = col3('#6e9884'), V3 = col3('#acd0bb'), CA = col3('#e2d6c5'), CA2 = col3('#cbbca7');
    // pedestal: zócalo, dado con tablero rehundido, cornisa
    g.caja(0, 0, 0, 1.7, .3, 1.7, 0, CA2); g.caja(0, .3, 0, 1.45, .18, 1.45, 0, CA); g.caja(0, .48, 0, 1.2, 1.25, 1.2, 0, CA);
    for (const [x, z, a] of [[0, .6, 0], [0, -.6, 0], [.6, 0, Math.PI / 2], [-.6, 0, Math.PI / 2]]) { g.caja(x, .7, z, .8, .85, .04, a, CA2); g.caja(x * 1.02, .76, z * 1.02, .66, .73, .03, a, CA); }
    g.caja(0, 1.73, 0, 1.42, .14, 1.42, 0, CA); g.caja(0, 1.87, 0, 1.55, .13, 1.55, 0, CA2);
    letrero('DON QUIJOTE', .62, .2, 0, 1.12, .64, 0, { fondo: '#e2d6c5', color: '#4a3026', borde: false, fuente: 'Georgia, serif' }, false);
    const Y = 2.0, M = new THREE.Matrix4(), up = new THREE.Vector3(0, 1, 0);
    const pon = (geo, x, y, z, col, ry = 0, sx = 1, sy = 1, sz = 1, rx = 0, rz = 0) => g.agregaGeom(geo, mat4(x, Y + y, z, ry, sx, sy, sz, rx, rz), col);
    const seg = (a, b, r0, r1, col, n = 8) => {   // cilindro de a a b (miembros del cuerpo)
      const va = new THREE.Vector3(a[0], Y + a[1], a[2]), vb = new THREE.Vector3(b[0], Y + b[1], b[2]), d = vb.clone().sub(va), L = d.length();
      M.compose(va.clone().add(vb).multiplyScalar(.5), new THREE.Quaternion().setFromUnitVectors(up, d.normalize()), new THREE.Vector3(1, 1, 1));
      g.agregaGeom(new THREE.CylinderGeometry(r1, r0, L, n), M.clone(), col);
    };
    const S = (r, w = 8, h = 6) => new THREE.SphereGeometry(r, w, h);
    pon(new THREE.CylinderGeometry(.42, .42, .05, 14), 0, .025, 0, V2);                                   // plinto de bronce
    for (const s of [-1, 1]) {
      pon(S(.09), s * .14, .09, .1, V, 0, 1, .7, 1.9);                                                    // zapatos
      seg([s * .14, .12, .02], [s * .14, .62, 0], .065, .075, V);                                         // espinillas
      pon(S(.085), s * .14, .64, .01, V3);                                                                // rodillas
      seg([s * .14, .66, 0], [s * .15, 1.12, 0], .08, .1, V);                                             // muslos
      pon(S(.06), s * .14, .17, .02, V2, 0, 1.2, .5, 1.2);                                                // tobillo / polaina
    }
    pon(S(.3, 10, 8), 0, 1.22, 0, V, 0, 1.15, .72, .85);                                                  // calzas abombadas
    for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2; pon(new THREE.BoxGeometry(.04, .3, .04), Math.sin(a) * .31, 1.22, Math.cos(a) * .24, V2, a); }   // cuchilladas de las calzas
    seg([0, 1.36, 0], [0, 1.98, 0], .23, .2, V, 12);                                                       // jubón
    pon(new THREE.CylinderGeometry(.245, .245, .07, 12), 0, 1.42, 0, V2, 0, 1, 1, .85);                   // cinturón
    for (let k = 0; k < 5; k++) pon(S(.025, 5, 4), 0, 1.5 + k * .1, .2, V3);                              // botonadura
    pon(new THREE.CylinderGeometry(.25, .22, .1, 16), 0, 2.03, 0, V3); pon(new THREE.TorusGeometry(.2, .055, 6, 18), 0, 2.03, 0, V3, 0, 1, 1, 1, Math.PI / 2);   // gorguera
    for (let k = 0; k < 14; k++) { const a = k / 14 * Math.PI * 2; pon(S(.045, 5, 4), Math.sin(a) * .24, 2.03, Math.cos(a) * .24, V); }
    seg([0, 2.06, 0], [0, 2.14, .01], .06, .06, V);                                                       // cuello
    pon(S(.12, 10, 8), 0, 2.27, .01, V, 0, .92, 1.12, 1);                                                 // cabeza alargada
    pon(new THREE.ConeGeometry(.075, .2, 8), 0, 2.1, .08, V2, 0, 1, 1, 1, Math.PI);                       // barba de candado
    pon(S(.03, 5, 4), 0, 2.26, .12, V3); for (const s of [-1, 1]) pon(new THREE.BoxGeometry(.09, .02, .03), s * .05, 2.2, .11, V2, 0, 1, 1, 1, 0, s * -.3);   // nariz y bigote
    pon(S(.125, 10, 6), 0, 2.33, -.01, V2, 0, 1, .55, 1);                                                 // pelo
    // brazos: hombros abullonados; derecho colgando con la mano en el muslo; izquierdo doblado sosteniendo la capa
    for (const s of [-1, 1]) pon(S(.1), s * .26, 1.92, 0, V3, 0, 1, .9, 1);
    seg([.27, 1.9, 0], [.31, 1.52, .02], .065, .075, V); seg([.31, 1.52, .02], [.27, 1.18, .08], .055, .065, V); pon(S(.06), .27, 1.12, .1, V3, 0, .8, 1.2, .8);
    seg([-.27, 1.9, 0], [-.3, 1.56, .02], .065, .075, V); seg([-.3, 1.56, .02], [-.1, 1.42, .16], .055, .065, V); pon(S(.06), -.06, 1.42, .17, V3);
    // capa: cae del brazo izquierdo y cruza el frente a la cintura (pliegues)
    for (let k = 0; k < 5; k++) pon(new THREE.CylinderGeometry(.05, .07, .75, 6), -.32 + k * .045, 1.08, .12 - k * .05, V2, 0, 1, 1, 1, .08, .05 * (k - 2));
    pon(new THREE.CylinderGeometry(.27, .27, .16, 12, 1, true, -Math.PI * .45, Math.PI * .7), -.02, 1.43, 0, V2, 0, 1, 1, 1.05);
    pon(S(.14, 8, 6), -.3, 1.4, .12, V2, 0, 1, 1.1, .8);
    colAgrega({ x: 0, z: 0, hx: .85, hz: .85, a: 0 });
    HITOS.push({ n: 'Don Quijote · placita del Teatro Doblado', x: 0, z: 0, h: 8, ico: 'Q', col: '#5b4a32' });
  });
}
function autoEstacionado(g, x, z, a, col, suelto = false) {
  // suelto: es un auto de verdad (js/estacionamiento.js): se dibuja y se mueve desde allá, y a lo mucho en 10 minutos se va (Jorge 10-dic)
  // suelto también puede ser { tipo, tMax }: modelo fijo y a lo mucho cuántos segundos tarda en irse (taxis y camiones esperando pasaje: 20 minutos)
  if (suelto) { if (FANTASMA) return; const w = MARCO.on ? mwSiempre(x, z) : [x, z]; SUELTOS.push({ x: w[0], z: w[1], a: a + (MARCO.on ? MARCO.ang : 0), col, ...(suelto === true ? {} : suelto) }); return; }
  const C = col3(col), V = col3('#1d2730'), N = col3('#151515'), c = Math.cos(a), s = Math.sin(a), P = (lx, lz) => [x + lx * c + lz * s, z - lx * s + lz * c];
  g.caja(x, .32, z, 1.76, .7, 4.25, a, C);
  const q = P(0, -.2); g.caja(q[0], 1.02, q[1], 1.56, .55, 2.2, a, V); g.caja(q[0], 1.57, q[1], 1.6, .08, 2.0, a, C);
  for (const [lx, lz] of [[-.82, 1.35], [.82, 1.35], [-.82, -1.35], [.82, -1.35]]) { const w = P(lx, lz); g.caja(w[0], 0, w[1], .26, .62, .62, a, N); }
}
function estacionamiento(x0, z0, x1, z1, lote = null) {   // lote (Altacia): los autos no se dibujan aquí, se anotan para que sean autos de verdad (js/estacionamiento.js)
  const p = new Geo(); p.quad([x0, .03, z1], [x1, .03, z1], [x1, .03, z0], [x0, .03, z0], [0, 0, (x1 - x0) / 8, 0, (x1 - x0) / 8, (z1 - z0) / 8, 0, (z1 - z0) / 8]);
  scene.add(p.malla(matPiso('asf'), 'estac'));
  if (lote) lote.filas.push({ x0, x1, z0, z1 });
  for (let x = x0 + 3; x < x1 - 3; x += 3) { if (R() < .45) continue; const z = R() < .5 ? z0 + 3 : z1 - 3; if (z1 - z0 < 10) continue; const col = elige(['#c0392b', '#ecf0f1', '#2c3e50', '#7f8c8d', '#2980b9', '#bdc3c7', '#111']);
    if (lote) { lote.autos.push({ x, z, col }); continue; }
    autoEstacionado(DEC.vc, x, z, 0, col, true); }
}
function estadio(x, z, f = 1, o = {}) {   // f = -1: el frente (estacionamiento y placa) mira al norte; o.alBoulevard: sin estacionamiento, y el letrero y la placa en la cabecera +x (la que da al boulevard)
  if (o.alBoulevard) reserva(x - 122, z - 96, x + 152, z + 96);
  else { reserva(x - 125, z - 150, x + 125, z + 150); estacionamiento(x - 118, f > 0 ? z + 98 : z - 138, x + 118, f > 0 ? z + 138 : z - 98); }
  const hayArteEst = !!impostor('estadio-leon', 46, x, 0, z, f > 0 ? 0 : Math.PI, { perfilNec: true });   // con arte (estadio-leon-frente/-perfil/-3-4) se cambia el modelo por las imágenes
  const g = hayArteEst ? { quad() { } } : DEC.vc2, N = 40, rx0 = 62, rz0 = 44, rx1 = 112, rz1 = 88, H = 26;
  for (let i = 0; i < N; i++) {
    const a0 = i / N * Math.PI * 2, a1 = (i + 1) / N * Math.PI * 2;
    const P = (a, rx, rz, y) => [x + Math.cos(a) * rx, y, z + Math.sin(a) * rz];
    g.quad(P(a0, rx0, rz0, 2), P(a1, rx0, rz0, 2), P(a1, rx1, rz1, H), P(a0, rx1, rz1, H), undefined, col3(i % 2 ? '#2a6e3f' : '#1f5a33'));
    g.quad(P(a1, rx1, rz1, 0), P(a0, rx1, rz1, 0), P(a0, rx1, rz1, H + 2), P(a1, rx1, rz1, H + 2), undefined, col3('#d8d4cc'));
    colAgrega({ x: x + Math.cos(a0) * (rx1 - 4), z: z + Math.sin(a0) * (rz1 - 4), r: 8 });
  }
  const campo = new THREE.Mesh(new THREE.CircleGeometry(1, 32), new THREE.MeshLambertMaterial({ color: 0x3f8f3a })); campo.scale.set(rx0, rz0, 1); campo.rotation.x = -Math.PI / 2; campo.position.set(x, .3, z); scene.add(campo);
  for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { DEC.vc.caja(x + sx * 100, 0, z + sz * 70, 1.4, 48, 1.4, 0, col3('#999')); DEC.vc.caja(x + sx * 100, 48, z + sz * 70, 8, 4, 1, Math.atan2(sx, sz), col3('#ddd')); }
  // techumbres en voladizo sobre las dos tribunas largas (norte y sur) y franja blanca
  for (let i = 0; i < N; i++) {
    const a0 = i / N * Math.PI * 2, a1 = (i + 1) / N * Math.PI * 2, sm = Math.sin((a0 + a1) / 2);
    const P = (a, rx, rz, y) => [x + Math.cos(a) * rx, y, z + Math.sin(a) * rz];
    if (Math.abs(sm) > .5) g.quad(P(a0, rx1 + 2, rz1 + 2, H + 7), P(a1, rx1 + 2, rz1 + 2, H + 7), P(a1, rx1 - 30, rz1 - 30, H + 11), P(a0, rx1 - 30, rz1 - 30, H + 11), undefined, col3(i % 2 ? '#f4f4f0' : '#e2e6e2'));
    if (Math.abs(sm) > .5 && i % 2 === 0) DEC.vc.caja(x + Math.cos(a0) * (rx1 + 1), 0, z + Math.sin(a0) * (rz1 + 1), .8, H + 7, .8, 0, col3('#d8d4cc'));
    g.quad(P(a1, rx1 + .15, rz1 + .15, H - 4), P(a0, rx1 + .15, rz1 + .15, H - 4), P(a0, rx1 + .15, rz1 + .15, H - 1), P(a1, rx1 + .15, rz1 + .15, H - 1), undefined, col3('#1f7a3f'));
  }
  letrero('ESTADIO LEÓN · NOU CAMP', 46, 5, x, 16, z + rz1 + 1.2, 0, { fondo: '#1f5a33' }, false);
  letrero('ESTADIO LEÓN · NOU CAMP', 46, 5, x, 16, z - rz1 - 1.2, Math.PI, { fondo: '#1f5a33' }, false);
  if (o.alBoulevard) { letrero('ESTADIO LEÓN · NOU CAMP', 46, 5, x + 112 + 1.2, 16, z, Math.PI / 2, { fondo: '#1f5a33' }, false); placaHito('ESTADIO LEÓN', x + 138, z - 30, Math.PI / 2, 8); }
  else placaHito('ESTADIO LEÓN', x - 40, z + f * 144, f > 0 ? 0 : Math.PI, 8);
  for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) LUCES_HITO.push([x + sx * 100, 50, z + sz * 70]);
}
function bota(x, z) {
  const g = DEC.vc, c = col3('#6b3a1a');
  g.caja(x, 0, z, 6, 1.2, 3, 0, col3('#d0c8b8'));
  g.caja(x - .8, 1.2, z, 3, 9, 2.4, 0, c); g.caja(x + 1, 1.2, z, 4.6, 2.4, 2.4, 0, c); g.caja(x + 1.5, 1.2, z, 3.6, .5, 2.5, 0, col3('#2b1a0e'));
  g.caja(x - .8, 10.2, z, 3.2, .5, 2.6, 0, col3('#8a5a2b'));
  colAgrega({ x, z, hx: 3, hz: 1.5, a: 0 });
  planoArte('bota-gigante', 7, 11, x, 6, z + 1.6, 0);
}
function poliforum(x, z, f = 1, o = {}) {   // f = -1: la fachada principal mira al norte; o.alBoulevard: la fachada queda pegada a la banqueta (sin estacionamiento al frente)
  const A0 = f > 0 ? 0 : Math.PI;
  if (o.alBoulevard) reserva(x - 146, z - 76, x + 146, z + 85); else reserva(x - 150, z - 110, x + 150, z + 110);
  const b = new Geo(); b.caja(x, 0, z, 280, 18, 140, 0, [1, 1, 1], [20, 18], true);
  scene.add(b.malla(new THREE.MeshLambertMaterial({ map: tex('poliforum-fachada', () => lienzo(256, 256, (c, w, h) => { c.fillStyle = '#e8e2d6'; c.fillRect(0, 0, w, h); c.fillStyle = '#8a8f93'; for (let i = 0; i < 4; i++) c.fillRect(i * 64 + 6, 0, 8, h); c.fillStyle = '#5f7f95'; c.fillRect(0, h * .62, w, h * .38); })) }), 'poliforum'));
  colAgrega({ x, z, hx: 140, hz: 70, a: 0 });
  TECHOS.quad([x - 140, 18, z + 70], [x + 140, 18, z + 70], [x + 140, 18, z - 70], [x - 140, 18, z - 70], undefined, col3('#a9b2b8'));
  // techos de bóveda
  for (let k = 0; k < 5; k++) DEC.vc.agregaGeom(new THREE.CylinderGeometry(14, 14, 138, 16, 1, true, Math.PI / 2, Math.PI), mat4(x - 112 + k * 56, 18, z, 0, 1, 1, .55, Math.PI / 2, 0), col3('#c3ccd2'));
  DEC.vc.caja(x, 0, z + f * 74, 90, 22, 8, 0, col3('#d8d1c4'));
  letrero('POLIFORUM LEÓN', 46, 6, x, 18, z + f * 78.2, A0, { fondo: '#1d3557', color: '#ffffff' }, false);
  if (!o.alBoulevard) estacionamiento(x - 140, f > 0 ? z + 80 : z - 105, x + 140, f > 0 ? z + 105 : z - 80);
  planoArte('poliforum-entrada', 45, 30, x, 15, z + f * 78.6, A0);
  fachadaArte('poliforum-frente', 150, x, 0, z + f * 78.8, A0); fachadaArte('poliforum-perfil', 140, x + 140.3, 0, z, Math.PI / 2, f < 0); fachadaArte('poliforum-perfil', 140, x - 140.3, 0, z, -Math.PI / 2, f > 0);
  placaHito('POLIFORUM LEÓN', x - 70, z + f * (o.alBoulevard ? 82.5 : 92), A0, 8); LUCES_HITO.push([x - 30, 20, z + f * 80], [x + 30, 20, z + f * 80]);
}
// Instalaciones de la Feria Estatal de León, en el marco local del boulevard (x = a lo largo de López Mateos desde Vasco de Quiroga, z = fondo
// hacia el sur). L = posiciones reales (de OpenStreetMap) en ese marco: entrada principal y Domo sobre el boulevard, edificio de bares y
// restaurantes atrás del Domo, Palenque al fondo, y el área de juegos mecánicos detrás del Estadio (hasta Paseo de los Niños).
function feria(L) {
  const g = DEC.vc, [xe, ze0] = L.entrada, ze = Math.max(30, ze0 - 12), [xj, zj] = L.juegos;
  const xA = L.bares[0] - 55, xB = xe + 66, zF = L.palenque[1] + 96, zJ0 = zj - 52, zJ1 = zj + 62, xJ0 = xj - 62;   // explanada principal [xA..xB] × [24..zF] y área de juegos [xJ0..xA] × [zJ0..zJ1]
  zona55(xA, 24, xB, zF);
  zona55(xJ0, zJ0, xA, zJ1);
  reserva(xA - 2, 22, xB + 2, zF + 2); reserva(xJ0 - 2, zJ0 - 2, xA, zJ1 + 2);
  const piso = new Geo();
  piso.quad([xA, .03, zF], [xB, .03, zF], [xB, .03, 24], [xA, .03, 24], [0, 0, (xB - xA) / 16, 0, (xB - xA) / 16, (zF - 24) / 16, 0, (zF - 24) / 16]);
  piso.quad([xJ0, .03, zJ1], [xA, .03, zJ1], [xA, .03, zJ0], [xJ0, .03, zJ0], [0, 0, (xA - xJ0) / 16, 0, (xA - xJ0) / 16, (zJ1 - zJ0) / 16, 0, (zJ1 - zJ0) / 16]);
  scene.add(piso.malla(matPiso('banq'), 'feria-piso'));
  // arco de la entrada principal (de frente al boulevard)
  for (const s of [-1, 1]) { g.caja(xe + s * 14, 0, ze, 3, 14, 3, 0, col3('#e63946')); colAgrega({ x: xe + s * 14, z: ze, r: 2 }); }
  g.caja(xe, 14, ze, 34, 4, 3, 0, col3('#ffb703'));
  letrero('FERIA DE LEÓN', 30, 3.4, xe, 16, ze - 1.6, Math.PI, { fondo: '#e63946', color: '#fff' }, false);
  planoArte('feria-arco-entrada', 36, 24, xe, 12, ze - 1.8, Math.PI);
  letrero('FERIA ESTATAL DE LEÓN', 18, 2.4, xe - 34, 4, ze - 2, Math.PI, { fondo: '#ffb703', color: '#3a0ca3' });
  // Domo de la Feria (a un lado de la entrada, sobre el boulevard)
  { const [xd, zd0] = L.domo, zd = Math.max(58, zd0), r = 30;
    g.agregaGeom(new THREE.CylinderGeometry(r, r, 7, LIG ? 16 : 24, 1, true), mat4(xd, 3.5, zd), col3('#e9e4d8'));
    g.agregaGeom(new THREE.SphereGeometry(r, LIG ? 16 : 24, LIG ? 4 : 6, 0, Math.PI * 2, 0, Math.PI / 2), mat4(xd, 7, zd, 0, 1, .5, 1), col3('#c9d2d8'));
    g.agregaGeom(new THREE.TorusGeometry(r + .1, .5, 4, LIG ? 16 : 24), mat4(xd, 7, zd, 0, 1, 1, 1, Math.PI / 2), col3('#e63946'));
    letrero('DOMO DE LA FERIA', 20, 2.2, xd, 4.6, zd - r - .25, Math.PI, { fondo: '#1d3557', color: '#ffffff', borde: false }, false);
    colAgrega({ x: xd, z: zd, r: r + .5 }); }
  // edificio de bares y restaurantes (largo, hacia el fondo)
  { const [xb, zb] = L.bares; edificio(xb, zb, 34, 150, 9, 0, 'comercial'); }
  // Palenque de la Feria (redondo, con techo cónico)
  { const [xp, zp] = L.palenque, r = 40;
    g.agregaGeom(new THREE.CylinderGeometry(r, r, 12, LIG ? 16 : 24, 1, true), mat4(xp, 6, zp), col3('#d9c7a3'));
    g.agregaGeom(new THREE.ConeGeometry(r + 2, 9, LIG ? 16 : 24, 1, true), mat4(xp, 16.5, zp), col3('#a3482f'));
    letrero('PALENQUE', 18, 3, xp, 9, zp - r - .3, Math.PI, { fondo: '#7a1f2b', color: '#f3d9a0', borde: false, fuente: 'Georgia, serif' }, false);
    colAgrega({ x: xp, z: zp, r: r + .5 }); }
  // ---- juegos mecánicos, detrás del Estadio ----
  // rueda de la fortuna (gira): el aro y las canastillas cuelgan de un grupo fijo, así el marco local la coloca completa
  const xr = xj + 62, zr = zj - 6, Rr = 30, base = new THREE.Group(); base.position.set(xr, 34, zr); scene.add(base);
  const rg = new Geo();
  { const MG = MARCO.on; MARCO.on = false;   // la geometría de la rueda va en coordenadas del grupo, no del mundo
    for (let k = 0; k < 24; k++) { const a = k / 24 * Math.PI * 2; rg.agregaGeom(new THREE.BoxGeometry(.4, Rr, .4), mat4(Math.cos(a) * Rr / 2, Math.sin(a) * Rr / 2, 0, 0, 1, 1, 1, 0, a - Math.PI / 2), col3('#ffffff')); }
    rg.agregaGeom(new THREE.TorusGeometry(Rr, .5, 6, 48), mat4(0, 0, 1.2), col3('#e63946')); rg.agregaGeom(new THREE.TorusGeometry(Rr, .5, 6, 48), mat4(0, 0, -1.2), col3('#e63946'));
    MARCO.on = MG; }
  const rmesh = rg.malla(MAT_VC); rmesh.userData.mundo = false; base.add(rmesh);
  const canastillas = [];
  for (let k = 0; k < 16; k++) { const m = new THREE.Mesh(new THREE.BoxGeometry(2.6, 2.4, 2.8), new THREE.MeshLambertMaterial({ color: ['#ffb703', '#219ebc', '#8ecae6', '#fb8500'][k % 4] })); base.add(m); canastillas.push(m); }
  for (const s of [-1, 1]) g.agregaGeom(new THREE.BoxGeometry(1.2, 40, 1.2), mat4(xr, 16, zr + s * 2.5, 0, 1, 1, 1, 0, s * .32), col3('#bbbbbb'));
  colAgrega({ x: xr, z: zr, hx: 14, hz: 4, a: 0 });
  ANIMA.push((dt, t) => { const a = t * .12; rmesh.rotation.z = a; canastillas.forEach((m, k) => { const b = a + k / 16 * Math.PI * 2; m.position.set(Math.cos(b) * Rr, Math.sin(b) * Rr - 1.6, 0); }); });
  // sillas voladoras (giran)
  const xs = xj - 8, zs = zj - 14, sv = new THREE.Group(); sv.position.set(xs, 0, zs); scene.add(sv);
  const svg = new Geo();
  { const MG = MARCO.on; MARCO.on = false; svg.agregaGeom(new THREE.CylinderGeometry(.8, 1.2, 16, 8), mat4(0, 8, 0), col3('#8338ec')); svg.agregaGeom(new THREE.ConeGeometry(9, 3, 16), mat4(0, 17.5, 0), col3('#ffbe0b')); MARCO.on = MG; }
  { const m = svg.malla(MAT_VC); m.userData.mundo = false; sv.add(m); }
  const brazo = new THREE.Group(); brazo.position.y = 15.5; sv.add(brazo);
  for (let k = 0; k < 14; k++) { const a = k / 14 * Math.PI * 2; const m = new THREE.Mesh(new THREE.BoxGeometry(.8, 1, .8), new THREE.MeshLambertMaterial({ color: ['#ff006e', '#3a86ff', '#ffbe0b'][k % 3] })); m.position.set(Math.cos(a) * 12.5, -6.2, Math.sin(a) * 12.5); brazo.add(m); }
  colAgrega({ x: xs, z: zs, r: 11 });
  ANIMA.push((dt, t) => { brazo.rotation.y = t * 1.3; });
  // carpa de lona a rayas
  const xc = xj - 34, zc = zj + 30, carpa = new THREE.Mesh(new THREE.ConeGeometry(24, 16, 16, 1, true), new THREE.MeshLambertMaterial({ map: tex('feria-carpa-lona', () => lienzo(256, 64, (c, w, h) => { for (let i = 0; i < 16; i++) { c.fillStyle = i % 2 ? '#ffffff' : '#d62828'; c.fillRect(i * 16, 0, 16, h); } })), side: THREE.DoubleSide }));
  carpa.position.set(xc, 16, zc); scene.add(carpa); g.agregaGeom(new THREE.CylinderGeometry(24, 24, 8, 16, 1, true), mat4(xc, 4, zc), col3('#f1faee'));
  colAgrega({ x: xc, z: zc, r: 24 });
  // puestos de comida y juegos: Calzada Gastronómica (dos filas hacia el fondo, entre los restaurantes y el Poliforum) y una fila en los juegos
  const puesto = (px, pz, ang) => {
    g.caja(px, 0, pz, 8, 2.6, 5, ang, col3(elige(['#ffffff', '#f1faee', '#ffe8d6'])));
    g.agregaGeom(new THREE.ConeGeometry(6.2, 2.2, 4), mat4(px, 3.7, pz, Math.PI / 4 + ang, 1, 1, .7), col3(elige(['#e63946', '#fb8500', '#219ebc', '#8338ec', '#2a9d8f'])));
    colAgrega({ x: px, z: pz, hx: 4, hz: 2.5, a: ang });
  };
  for (let i = 0; i < 20; i++) puesto(xe + (i < 10 ? 34 : 56), 96 + (i % 10) * 30, Math.PI / 2);
  for (let i = 0; i < 6; i++) puesto(xJ0 + 22 + i * 30, zJ1 - 8, 0);
  letrero('ZONA DE LA FERIA', 18, 2.4, xj + 20, 4, zJ1 - 1, 0, { fondo: '#ffb703', color: '#3a0ca3' });   // se lee desde Paseo de los Niños
}

// ============================================================
//  BOULEVARD CAÑAVERAL, HOSPITAL, UNIVERSIDAD, HÉROES DE LEÓN
// ============================================================
function canaveral() {
  const g = DEC.vc, CAN = caminoPorNombre('Boulevard Cañaveral');
  enOriente(() => {   // (coordenadas originales del mapa de Jorge)
  // ---- Al final del Cañaveral sur, junto al Boulevard Milenio (croquis de Jorge, 10-dic): el andador del camellón llega hasta la UG.
  //      Yendo hacia el sur con el ovni a la espalda: a la IZQUIERDA la Universidad de Guanajuato Campus León y, más al oriente sobre el
  //      Milenio, el Hospital General de León; a la DERECHA el Hospital Regional de Alta Especialidad del Bajío ----
  const AZ = col3('#0b3a6e'), BL = col3('#f2f2ef');
  // Universidad de Guanajuato, Campus León
  reserva(5430, 170, 5890, 388);
  for (const [x, z, w, d, h] of [[5520, 330, 110, 26, 14], [5680, 340, 150, 24, 17], [5830, 320, 80, 40, 11], [5560, 230, 90, 40, 11], [5730, 230, 120, 36, 14]]) edificio(x, z, w, d, h, 0, 'comercial');
  g.caja(5600, 0, 372, 26, 3.2, 3, 0, AZ); letrero('UNIVERSIDAD DE GUANAJUATO\nCAMPUS LEÓN', 24, 3, 5600, 1.7, 373.6, 0, { fondo: '#0b3a6e', color: '#f3d58a', borde: false }, false);
  letrero('UNIVERSIDAD DE GUANAJUATO', 34, 3.2, 5680, 19, 352.3, 0, { fondo: '#ffffff', color: '#0b3a6e', borde: false }, false);
  fachadaArte('foto-ug-campus-leon', 150, 5680, 0, 353, 0);   // foto real (si existe)
  letrero('UG · CAMPUS LEÓN', 16, 2.4, 5452, 7, 300, -Math.PI / 2, { fondo: '#0b3a6e', color: '#f3d58a', borde: false }, false);   // de cara al Cañaveral
  // Hospital Regional de Alta Especialidad del Bajío
  reserva(4990, 165, 5300, 388);
  edificio(5140, 300, 190, 46, 30, 0, 'comercial'); edificio(5090, 220, 120, 50, 12, 0, 'comercial');
  g.caja(5140, 0, 326, 70, 8, 6, 0, AZ);
  letrero('HOSPITAL REGIONAL DE ALTA ESPECIALIDAD DEL BAJÍO', 56, 3, 5140, 10, 329.2, 0, { fondo: '#ffffff', color: '#1d4e89' }, false);
  fachadaArte('foto-hospital-regional-alta-especialidad', 190, 5140, 0, 330, 0);
  letrero('H', 6, 6, 5225, 33, 324, 0, { fondo: '#c62828', color: '#fff' }, false);
  // Hospital General de León
  reserva(6030, 180, 6440, 388);
  edificio(6230, 320, 230, 50, 22, 0, 'comercial'); edificio(6120, 230, 120, 60, 10, 0, 'comercial');
  g.caja(6230, 0, 348, 60, 7, 5, 0, col3('#1b7a46'));
  letrero('HOSPITAL GENERAL DE LEÓN', 40, 3, 6230, 9, 350.7, 0, { fondo: '#ffffff', color: '#1b7a46' }, false);
  fachadaArte('foto-hospital-general-leon', 230, 6230, 0, 351.2, 0);
  letrero('H', 6, 6, 6330, 25, 346, 0, { fondo: '#c62828', color: '#fff' }, false);
  // Caja Popular Mexicana: al sur del Milenio, justo al oriente de donde termina el Cañaveral (lo verde del croquis de Jorge)
  reserva(5418, 432, 5530, 495);
  g.caja(5470, 0, 468, 44, 6, 22, 0, BL); g.caja(5470, 6, 468, 44.4, .5, 22.4, 0, col3('#c9c9c6'));
  g.caja(5470, 4, 456.8, 44.4, 2, .4, 0, col3('#0a7d3b')); g.caja(5462, .1, 456.9, 22, 3.4, .15, 0, col3('#9cc3d5'));
  letrero('CAJA POPULAR MEXICANA', 18, 1.6, 5470, 5, 456.4, Math.PI, { fondo: '#0a7d3b', color: '#ffffff', borde: false }, false);
  g.caja(5425, 0, 450, 1.6, 7, .5, 0, col3('#0a7d3b')); letrero('CAJA POPULAR\nMEXICANA', 1.5, 1.2, 5425, 6, 449.6, Math.PI, { fondo: '#0a7d3b', color: '#ffffff', borde: false }, false);
  fachadaArte('foto-caja-popular-milenio', 44, 5470, 0, 456.2, Math.PI);
  colAgrega({ x: 5470, z: 468, hx: 22, hz: 11, a: 0 });
  HITOS.push({ n: 'UG Campus León', x: 5680, z: 300, h: 26, ico: '🎓', col: '#0b3a6e' }, { n: 'Hospital Regional de Alta Especialidad', x: 5140, z: 300, h: 40, ico: 'H', col: '#c62828' }, { n: 'Hospital General de León', x: 6230, z: 300, h: 32, ico: 'H', col: '#c62828' }, { n: 'Caja Popular Mexicana', x: 5470, z: 468, h: 10, ico: 'C', col: '#0a7d3b' });
  });
  // paraderos del transporte público y letreros del boulevard nuevo
  for (const f of [.18, .5, .82]) for (const lado of [-1, 1]) {
    const s = CAN.L * f + lado * 30, p = CAN.en(s, lado * (lado < 0 ? 17.5 : 14.5), {}), a = Math.atan2(p.tx, p.tz);
    g.caja(p.x, .15, p.z, 1.8, .1, 7, a, col3('#ddd')); g.caja(p.x, 2.6, p.z, 2.4, .15, 7.4, a, col3('#2a9d8f'));
    for (const e of [-3.3, 3.3]) g.caja(p.x + p.tx * e, .15, p.z + p.tz * e, .12, 2.5, .12, a, col3('#555'));
    colAgrega({ x: p.x, z: p.z, hx: .9, hz: 3.5, a });
  }
  for (const [s, lado] of [[40, 1], [CAN.L - 40, -1]]) {
    const p = CAN.en(s, lado * 19, {}); const a = Math.atan2(p.tx, p.tz);
    letrero('BOULEVARD CAÑAVERAL\nInaugurado agosto 2026 · 1.5 km', 10, 3, p.x, 4.6, p.z, a + (lado > 0 ? Math.PI : 0), { fondo: '#0b6b3a' });
  }
  // entrada a la colonia Héroes de León
  const x = oX(5560), zz = zEnCamino(CAN, x).z - 45;   // arco a la entrada de la colonia, sobre Mártires
  for (const s of [-1, 1]) { g.caja(x + s * 7.5, 0, zz, 1.6, 7, 1.6, 0, col3(CANTERA)); colAgrega({ x: x + s * 7.5, z: zz, r: 1.1 }); }
  g.caja(x, 7, zz, 17, 1.6, 1.4, 0, col3(CANTERA2));
  letrero('HÉROES DE LEÓN', 14, 1.4, x, 7.8, zz + .75, 0, { fondo: '#f1e3d3', color: '#7a1f2b', borde: false, fuente: 'Georgia, serif' }, false);
  letrero('HÉROES DE LEÓN', 14, 1.4, x, 7.8, zz - .75, Math.PI, { fondo: '#f1e3d3', color: '#7a1f2b', borde: false, fuente: 'Georgia, serif' }, false);
  planoArte('heroes-de-leon-entrada', 18, 12, x, 6, zz + .9, 0);
  ovniAgua(GLO.x, GLO.z); calleDelHambre();
  primariaHidalgo(caminoPorNombre('Boulevard Cañaveral'), VAL.s - 48, -1);
  // Cañaveral sur: postes altos verdes en el pasto del camellón, a los dos lados del andador (como en la foto de Jorge)
  { const C = CAMINOS.find(c => c.sur), VERDE = col3('#2f5d3a');
    for (let s = 40, k = 0; s < C.L - 40; s += 42, k++) { const lat = k % 2 ? 4.3 : -4.3, p = C.en(s, lat, {}), a = Math.atan2(p.tx, p.tz);
      g.caja(p.x, 0, p.z, .35, 11, .35, a, VERDE); g.caja(p.x - p.tz * Math.sign(lat) * 1.2, 10.8, p.z + p.tx * Math.sign(lat) * 1.2, .2, .2, 2.6, a + Math.PI / 2, VERDE);
      colAgrega({ x: p.x, z: p.z, r: .3 }); } }
  // Banco BBVA: Cañaveral sur, a la izquierda yendo hacia el sur con el ovni a la espalda (~370 m de la glorieta; mapa de Jorge)
  { const C = CAMINOS.find(c => c.sur), q = C.en(C.L - 370, 38, {});
    conMarco(q.x, q.z, Math.atan2(-q.tz, q.tx) + Math.PI, () => {   // local +z = hacia el Cañaveral
      const AZ = col3('#072146'), AZ2 = col3('#1464a5'), VID = col3('#9cc3d5'), BL = col3('#f3f3f1');
      reserva(-16, -14, 16, 12);
      g.caja(0, 0, -5, 22, 5.2, 14, 0, BL); g.caja(0, 5.2, -5, 22.4, .5, 14.4, 0, col3('#c9c9c6'));
      g.caja(0, 3.6, 2.1, 22.4, 1.9, .3, 0, AZ);                                   // franja azul marino con el logotipo
      g.caja(-3, .1, 2.05, 15, 3.3, .15, 0, VID); g.caja(7.2, 0, 2.1, 3.2, 3.6, .2, 0, AZ2);   // vidrio y cajero
      letrero('BBVA', 7, 1.6, -3, 4.55, 2.35, 0, { fondo: '#072146', color: '#ffffff', borde: false, fuente: 'Arial Black, Arial, sans-serif' }, false);
      g.caja(-12, 0, 9, 1.4, 7, .5, 0, AZ); letrero('BBVA', 1.3, .7, -12, 6.2, 9.3, 0, { fondo: '#072146', color: '#ffffff', borde: false }, false);   // tótem
      estacionamiento(-10, 3.5, 10, 10.5);
      colAgrega({ x: 0, z: -5, hx: 11, hz: 7, a: 0 }); colAgrega({ x: -12, z: 9, r: .8 });
      fachadaArte('foto-bbva-canaveral', 22, 0, 0, 2.6, 0);
      HITOS.push({ n: 'BBVA', x: 0, z: -5, h: 10, ico: 'B', col: '#072146' });
    }); }
  // Camino a Pirules (entre el Cañaveral e Izúcar): barda en la acera NORTE con un parque detrás (cancha de básquetbol de norte a sur y
  // áreas verdes alrededor) y una MILPA en la acera sur (Jorge, 10-dic)
  { const dx = FAR.x - FAR.kx, dz = FAR.z - FAR.kz, L = Math.hypot(dx, dz), ux = dx / L, uz = dz / L;
    const nN = [uz, -ux];   // acera izquierda yendo del Cañaveral a Izúcar = acera NORTE en la realidad
    const at = (t, d) => [FAR.kx + ux * t + nN[0] * d, FAR.kz + uz * t + nN[1] * d];
    const angU = Math.atan2(ux, uz), t0 = 45, t1 = L - 30, tm = (t0 + t1) / 2, largo = t1 - t0;
    // barda norte
    const b = at(tm, 6); g.caja(b[0], 0, b[1], .3, 2.3, largo, angU, col3('#d9d2c3')); colAgrega({ x: b[0], z: b[1], hx: .2, hz: largo / 2, a: angU });
    // parque: pasto, cancha de básquetbol (de norte a sur), tableros, árboles
    const pc = at(tm, 40); conMarco(pc[0], pc[1], Math.atan2(nN[0], nN[1]), () => {   // local +z = alejándose de Pirules: la cancha queda de norte a sur (real)
      reserva(-largo / 2 + 4, -28, largo / 2 - 4, 28);
      DEC.vc2.quad([-largo / 2 + 4, .05, 28], [largo / 2 - 4, .05, 28], [largo / 2 - 4, .05, -28], [-largo / 2 + 4, .05, -28], undefined, col3('#5f9a45'));
      g.caja(0, 0, 0, 16, .1, 29, 0, col3('#2f6f8f')); g.caja(0, .1, 0, 14, .02, 26, 0, col3('#c46a3a'));
      for (const z of [-13.2, 13.2]) { g.caja(0, 0, z + Math.sign(z) * 1.3, .2, 3.4, .2, 0, col3('#777')); g.caja(0, 3.1, z, 1.8, 1.1, .1, 0, col3('#f2f2f2')); colAgrega({ x: 0, z: z + Math.sign(z) * 1.3, r: .3 }); }
      for (const [x, z] of [[-14, -20], [14, -20], [-14, 20], [14, 20], [-22, 0], [22, 0], [-30, -12], [30, 12]]) if (Math.abs(x) < largo / 2 - 6) ARBOLES.push([x, z, entre(6, 8), entre(2.6, 3.2), '#4f8a3a', 0]);
    });
    // milpa al sur: surcos de maíz
    // banquetas de los dos lados (la milpa llega casi hasta la calle; Jorge)
    for (const d of [5.6, -5.6]) { const q = at(tm, d); registraBanqueta(q[0], q[1], 2.2, largo + 20, angU, 'Camino a Pirules'); g.caja(q[0], 0, q[1], 2.2, .18, largo + 20, angU, col3('#cfc8b8')); }
    const m = at(tm, -39); conMarco(m[0], m[1], angU, () => {   // local +z = a lo largo de Pirules; de 7 a 71 m de la calle
      reserva(-32, -largo / 2 + 4, 32, largo / 2 - 4);
      DEC.vc2.quad([-32, .04, largo / 2 - 4], [32, .04, largo / 2 - 4], [32, .04, -largo / 2 + 4], [-32, .04, -largo / 2 + 4], undefined, col3('#7a5f3e'));
      for (let x = -30.5; x <= 30.5; x += 2.2) g.caja(x, 0, 0, .7, 1.9 + (Math.abs(x * 7) % 3) * .2, largo - 10, 0, col3(Math.round(x / 2.2) % 2 ? '#6f8f2f' : '#7f9c35'));
    });
    // la casa de la milpa: al fondo, del lado del Cañaveral (marca de Jorge en la foto)
    const k = at(tm - 17, -66); conMarco(k[0], k[1], Math.atan2(nN[0], nN[1]), () => {   // de frente a la calle
      g.caja(0, 0, 0, 9, .2, 8, 0, col3('#8a6f4c'));
      g.caja(0, 0, 0, 8, 3, 6.5, 0, col3('#d8b98f')); g.caja(0, 3, 0, 8.4, .25, 6.9, 0, col3('#b9b2a5'));
      g.caja(-1.2, 0, 3.27, 1, 2.1, .08, 0, col3('#5a3d28')); g.caja(1.8, 1.1, 3.27, 1.4, 1, .08, 0, col3('#3a4650'));
      g.caja(2.6, 3.25, -1.6, 1.1, 1.3, 1.1, 0, col3('#222'));   // tinaco
      colAgrega({ x: 0, z: 0, hx: 4, hz: 3.3, a: 0 });
    }); }
  // Esquina de Héroes de Izúcar con Camino a Pirules (mapa de Jorge): en la mera esquina la Bodega Aurrerá Express Izúcar y, enseguida
  // sobre Izúcar (hacia Valtierra), la Farmacia Guadalajara; las dos del lado oriente de Izúcar y al sur de Pirules
  { const u = [FAR.ux, FAR.uz], v = [FAR.ix, FAR.iz], b = [u[0] + v[0], u[1] + v[1]], lb = Math.hypot(b[0], b[1]);
    const du = u[0] * v[0] + u[1] * v[1], pe = [u[0] - du * v[0], u[1] - du * v[1]], lp = Math.hypot(pe[0], pe[1]);   // de Izúcar hacia adentro de la esquina
    const tienda = (cx, cz, haciaX, haciaZ, fn) => conMarco(cx, cz, Math.atan2(haciaX, haciaZ), fn);
    // Bodega Aurrerá Express (la esquina): de frente a Izúcar igual que la farmacia; a su lado un estacionamiento chico y luego una barda
    // que lo separa del estacionamiento de la farmacia (Jorge)
    const P = (sv, sp) => [FAR.x + v[0] * sv + pe[0] / lp * sp, FAR.z + v[1] * sv + pe[1] / lp * sp], hx = -pe[0] / lp, hz = -pe[1] / lp;
    { const c = P(24, 38); tienda(c[0], c[1], hx, hz, () => {
      reserva(-13, -9, 13, 9);
      g.caja(0, 0, 0, 22, 5.5, 16, 0, col3('#f4f4f2')); g.caja(0, 5.5, 0, 22.4, .4, 16.4, 0, col3('#cfcfcc'));
      g.caja(0, 3.6, 8.1, 22.4, 1.9, .3, 0, col3('#1e7a3c')); g.caja(0, .1, 8.05, 8, 3, .15, 0, col3('#9cc3d5'));
      letrero('Bodega Aurrerá Express', 14, 1.4, 0, 4.55, 8.3, 0, { fondo: '#1e7a3c', color: '#ffd200', borde: false }, false);
      colAgrega({ x: 0, z: 0, hx: 11, hz: 8, a: 0 });
      fachadaArte('foto-bodega-aurrera-izucar', 22, 0, 0, 8.6, 0);
      HITOS.push({ n: 'Bodega Aurrerá Express Izúcar', x: 0, z: 0, h: 9, ico: 'A', col: '#1e7a3c' }); }); }
    { const c = P(41, 28); tienda(c[0], c[1], hx, hz, () => { reserva(-5.5, -10, 5.5, 10); estacionamiento(-5, -9, 5, 9); }); }
    { const c = P(47.5, 30); tienda(c[0], c[1], hx, hz, () => { g.caja(0, 0, 0, .35, 2.4, 24, 0, col3('#d9d2c3')); colAgrega({ x: 0, z: 0, hx: .2, hz: 12, a: 0 }); }); }
    // enfrente de la Bodega y la farmacia (lado poniente de Izúcar, junto a la milpa) NO hay casas (Jorge)
    { const c = P(50, -32); tienda(c[0], c[1], hx, hz, () => reserva(-60, -26, 60, 26)); }
    // Farmacia Guadalajara (enseguida, sobre Izúcar): alta, con estacionamiento al frente y puertas de vidrio transparente (Jorge)
    { const c = P(62, 36); tienda(c[0], c[1], hx, hz, () => {
      const AZ = col3('#1c3f94'), RO = col3('#d71920'), BL = col3('#f7f7f5'), MAR = col3('#3b3f44'), H = 8.5;
      reserva(-13, -14, 13, 21);
      // caja hueca: muros de atrás y de los lados, techo y piso; adentro anaqueles que se ven por el vidrio
      g.caja(0, 0, -12.6, 20, H, .4, 0, BL); for (const x of [-9.8, 9.8]) g.caja(x, 0, -5, .4, H, 15.6, 0, BL);
      g.caja(0, H, -5, 20.4, .5, 16, 0, col3('#cfcfcc')); g.caja(0, .02, -5, 19.4, .08, 15.4, 0, col3('#d8d4cc'));
      for (const x of [-6.5, -2.2, 2.2, 6.5]) g.caja(x, 0, -6, 1.2, 2.2, 9, 0, col3('#e9eef4'));
      g.caja(0, 0, -12.1, 18, 2.4, .6, 0, col3('#1c3f94'));                               // mostrador del fondo
      // fachada: marco oscuro, franja azul alta, cruz roja; vidrio transparente aparte
      g.caja(0, 4.2, 2.6, 20.4, H - 4.2, .4, 0, BL); g.caja(0, 5.4, 2.85, 20.4, 2, .3, 0, AZ);
      for (const x of [-9.8, -5, 0, 5, 9.8]) g.caja(x, 0, 2.6, .25, 4.2, .3, 0, MAR); g.caja(0, 4, 2.6, 20, .25, .3, 0, MAR);
      letrero('Farmacias Guadalajara', 13, 1.5, 0, 6.4, 3.05, 0, { fondo: '#1c3f94', color: '#ffffff', borde: false }, false);
      g.caja(-8.4, 5.3, 3.05, 2.2, 2.2, .3, 0, RO); letrero('+', 1.8, 1.8, -8.4, 6.4, 3.24, 0, { fondo: '#d71920', color: '#ffffff', borde: false }, false);
      const vid = new THREE.Mesh(new THREE.PlaneGeometry(19.4, 4), new THREE.MeshLambertMaterial({ color: 0xbfe3f0, transparent: true, opacity: .28, depthWrite: false, side: THREE.DoubleSide }));
      vid.position.set(0, 2, 2.62); scene.add(vid);
      // estacionamiento al frente (entre la farmacia y Héroes de Izúcar)
      estacionamiento(-12, 5, 12, 19); g.caja(0, 0, 4.2, 20, .15, 2.4, 0, col3('#e2ded6'));
      colAgrega({ x: 0, z: -12.6, hx: 10, hz: .4, a: 0 }); for (const x of [-9.8, 9.8]) colAgrega({ x, z: -5, hx: .3, hz: 7.8, a: 0 }); colAgrega({ x: 0, z: 2.6, hx: 10, hz: .3, a: 0 });
      fachadaArte('foto-farmacia-guadalajara-izucar', 20, 0, 0, 3.4, 0);
      HITOS.push({ n: 'Farmacia Guadalajara', x: 0, z: -3, h: 11, ico: '+', col: '#1c3f94' });
    }); } }
  // Andador de concreto al centro del camellón del Cañaveral (tramo nororiente, desde la taquería)
  { const C = caminoPorNombre('Boulevard Cañaveral'), [s0, s1] = C.andador, CON = col3('#cbc4b4'), VERDE = col3('#2f5d3a'), a = {}, b = {}, a2 = {}, b2 = {};
    for (let s = s0; s < s1; s += 6) { const e = Math.min(s1, s + 6);
      C.en(s, -1.25, a); C.en(s, 1.25, b); C.en(e, -1.25, a2); C.en(e, 1.25, b2);
      g.quad([a.x, .26, a.z], [a2.x, .26, a2.z], [b2.x, .26, b2.z], [b.x, .26, b.z], undefined, CON); g.quad([a.x, .26, a.z], [b.x, .26, b.z], [b2.x, .26, b2.z], [a2.x, .26, a2.z], undefined, CON); }
    for (let s = s0 + 20; s < s1; s += 42) { const p = C.en(s, 1.7, {}); g.caja(p.x, 0, p.z, .3, 10, .3, 0, VERDE); colAgrega({ x: p.x, z: p.z, r: .3 }); } }
  // Taquería Arandas Jalisco: en la esquina izquierda del entronque con Héroes Bélicos, junto al retorno (Jorge, 10-dic)
  { const C = caminoPorNombre('Boulevard Cañaveral'), sR = zEnCamino(C, RET.x).s, q = C.en(sR - 14, -25, {});
    conMarco(q.x, q.z, Math.atan2(-q.tz, q.tx), () => {   // local +z = hacia el Cañaveral
      reserva(-11, -10, 11, 9);
      g.caja(0, 0, -4, 16, 3.4, 10, 0, col3('#f1e7d0')); g.caja(0, 3.4, -4, 16.4, .3, 10.4, 0, col3('#c9c1ae'));
      g.caja(0, 0, 1.15, 14, 2.6, .1, 0, col3('#3a2a1e'));                                  // cortina abierta (oscuro)
      for (let k = 0; k < 8; k++) g.caja(-7 + k * 2 + 1, 2.7, 2.8, 2, .12, 3.4, 0, col3(k % 2 ? '#ffffff' : '#c0392b'));   // toldo rayado
      letrero('TAQUERÍA ARANDAS JALISCO', 12, 1.4, 0, 4.4, 1.3, 0, { fondo: '#c0392b', color: '#ffe8a3', borde: false }, false);
      g.caja(-5.2, 0, 2, 1.1, 1.6, .8, 0, col3('#8a8d90')); g.caja(-5.2, 1.6, 2, .5, 1, .5, 0, col3('#b5651d'));   // trompo al pastor
      for (const [x, z] of [[-2, 5], [2.2, 5.4], [5.5, 4.8]]) { g.caja(x, 0, z, 1.2, .75, 1.2, 0, col3('#e74c3c')); for (const d of [-.9, .9]) g.caja(x + d, 0, z, .45, .45, .45, 0, col3('#e74c3c')); }
      colAgrega({ x: 0, z: -4, hx: 8, hz: 5, a: 0 });
      fachadaArte('foto-taqueria-arandas-jalisco', 16, 0, 0, 3.3, 0);
      LUCES_HITO.push([0, 3.2, 2.5]);
    }); }   // Jorge: yendo desde el ovni queda a la IZQUIERDA
  enOriente(() => {
  // parque de la colonia
  reserva(5900, -1480, 6120, -1270);
  for (let i = 0; i < 30; i++) ARBOLES.push([entre(5910, 6110), entre(-1470, -1280), entre(5, 8), entre(2, 3.2), '#5b8a3a', 0]);
  const cancha = new THREE.Mesh(new THREE.PlaneGeometry(28, 15), new THREE.MeshLambertMaterial({ color: 0x3a7ca5 })); cancha.rotation.x = -Math.PI / 2; cancha.position.set(6010, .05, -1375); scene.add(cancha);
  });
}

// ============================================================
//  Minimapa (se dibuja una vez)
// ============================================================
const MAPA = { x0: -1500, z0: -1350, w: oX(9400), h: oZ(3050), esc: .32 };   // de -1500 a w - 1500 en x y de -1350 a h - 1350 en z: cubre del Centro a Héroes de León
function dibujaMapaBase() {
  const W = Math.ceil(MAPA.w * MAPA.esc), H = Math.ceil(MAPA.h * MAPA.esc);
  const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d');
  x.fillStyle = '#56603f'; x.fillRect(0, 0, W, H);
  const P = (px, pz) => [(px - MAPA.x0) * MAPA.esc, (pz - MAPA.z0) * MAPA.esc];
  rioMapa(x, P);
  for (const r of RESERVA) { const [a, b] = P(r[0], r[1]); x.fillStyle = 'rgba(230,210,170,.35)'; x.fillRect(a, b, (r[2] - r[0]) * MAPA.esc, (r[3] - r[1]) * MAPA.esc); }
  const orden = [...CAMINOS].sort((a, b) => a.prio - b.prio);
  for (const pase of [0, 1]) for (const cm of orden) {
    x.strokeStyle = pase ? ({ lm: '#ffd166', canaveral: '#f4f4f4', canaveralSur: '#f4f4f4', blvd: '#ffe8a3', calzada: '#ffe8a3', rampa: '#ffb347' }[cm.tipo] || '#ffffff') : '#1d1d1d';
    x.lineWidth = Math.max(2, cm.medioAsf * 2 * MAPA.esc) + (pase ? 0 : 2.5); x.lineCap = 'round'; x.lineJoin = 'round';
    x.beginPath(); for (let i = 0; i < cm.n; i++) { const [a, b] = P(cm.X[i], cm.Z[i]); i ? x.lineTo(a, b) : x.moveTo(a, b); } x.stroke();
  }
  for (const h of HITOS) { // marcador de cada monumento
    const [a, b] = P(h.x, h.z); x.fillStyle = h.col || '#e63946'; x.strokeStyle = '#fff'; x.lineWidth = 1.6; x.beginPath(); x.arc(a, b, 5.2, 0, 7); x.fill(); x.stroke();
    x.fillStyle = '#fff'; x.font = 'bold 8px Arial'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(h.ico || '★', a, b + .5);
  }
  x.textBaseline = 'alphabetic';
  MAPA.base = c; MAPA.P = P;
}

// ============================================================
//  OVNI DE AGUA: tanque elevado en la glorieta del extremo suroeste del Cañaveral
//  (columna blanca + embudo de celosía geodésica; con pasto, zacates y muro blanco)
// ============================================================
function ovniAgua(x, z) { // en la isla central de la glorieta (radio de la isla ~30 m)
  reserva(x - 30, z - 30, x + 30, z + 30);
  const g = DEC.vc, RI = GLO.r - 8;
  const pasto = new THREE.Mesh(new THREE.CircleGeometry(RI, 48), new THREE.MeshLambertMaterial({ map: TX.pasto(), color: 0xb8d890 }));
  pasto.rotation.x = -Math.PI / 2; pasto.position.set(x, .25, z); scene.add(pasto);
  g.agregaGeom(new THREE.CylinderGeometry(RI + .4, RI + .6, .35, 48, 1, true), mat4(x, .17, z), col3('#d9d4c8'));   // guarnición de la isla
  for (let k = 0; k < 30; k++) { const a = k * 2.4, d = 8 + (k % 5) * 3.4; g.agregaGeom(new THREE.ConeGeometry(.7, 1.6, 6), mat4(x + Math.sin(a) * d, 1, z + Math.cos(a) * d), col3(k % 2 ? '#c9b37a' : '#9aa86a')); } // zacates
  for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2 + .2; const px = x + Math.sin(a) * (RI - 6), pz = z + Math.cos(a) * (RI - 6); // postes verdes
    g.agregaGeom(new THREE.CylinderGeometry(.12, .16, 5, 6), mat4(px, 2.7, pz), col3('#2f6b3a')); g.agregaGeom(new THREE.SphereGeometry(.35, 8, 6), mat4(px, 5.4, pz), col3('#f5f1d8')); }
  // ENTRADA de concreto gris al pasto (Jorge 10-dic: con el auto destrozado no alcanzas la velocidad para brincar la guarnición):
  // del lado del GYM 360 (oriente) la guarnición se abre 8 m y una rampa suave de cemento sube a una losa que entra a la isla
  const aE = Math.PI / 2, anE = 4.2 / (RI - .55), dA = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));
  { const CEM = col3('#a9aaa6'), CEM2 = col3('#bfc0bb'), sx = Math.sin(aE), sz = Math.cos(aE), en = r => [x + sx * r, z + sz * r];
    const losa = en(RI - 6.5); g.caja(losa[0], 0, losa[1], 7.4, .33, 13, aE, CEM);                                  // losa: de la orilla hacia adentro
    { // rampa LISA (sin escalones, Jorge 10-dic): un plano inclinado de la losa al asfalto, con sus dos costados
      const lx = sz, lz = -sx, P = (r, l, y) => [x + sx * r + lx * l, y, z + sz * r + lz * l], r0 = RI + .4, r1 = RI + 4.4, y0 = .33, y1 = .02;
      const quadArriba = (a, b, c, d, col) => { const ux = b[0] - a[0], uz = b[2] - a[2], vx = d[0] - a[0], vz = d[2] - a[2], uy = b[1] - a[1], vy = d[1] - a[1];
        const ny = uz * vx - ux * vz; if (ny >= 0) g.quad(a, b, c, d, undefined, col); else g.quad(a, d, c, b, undefined, col); };
      quadArriba(P(r0, -3.7, y0), P(r0, 3.7, y0), P(r1, 3.7, y1), P(r1, -3.7, y1), CEM);
      for (const l of [-3.7, 3.7]) { const t = [P(r0, l, 0), P(r0, l, y0), P(r1, l, y1), P(r1, l, 0)]; g.quad(t[0], t[1], t[2], t[3], undefined, CEM); g.quad(t[3], t[2], t[1], t[0], undefined, CEM); }
    }
    for (const l of [-3.9, 3.9]) { const q = [x + sx * (RI - .2) + sz * l, z + sz * (RI - .2) - sx * l]; g.caja(q[0], 0, q[1], .35, .45, .9, aE, col3('#d9d4c8')); }   // remates de la guarnición
  }
  for (let k = 0; k < 96; k++) { const a = k / 96 * Math.PI * 2; if (dA(a, aE) < anE) continue; colAgrega({ x: x + Math.sin(a) * (RI - .55), z: z + Math.cos(a) * (RI - .55), r: 1, sube: 8 }); }   // pegada a la orilla del pasto (Jorge: no debe salirse al asfalto) // guarnición de la isla: despacio rebota; a más de ~29 km/h la subes y entras al pasto
  colAgrega({ x, z, r: 3.4 });
  if (impostor('ovni-agua', 34, x, .1, z, Math.PI)) return;
  g.agregaGeom(new THREE.CylinderGeometry(2.6, 2.9, 21, 24), mat4(x, 10.6, z), col3('#f4f3ef'));         // columna
  g.agregaGeom(new THREE.CylinderGeometry(3.4, 3.4, .8, 24), mat4(x, 20.8, z), col3('#e6e1d6'));
  const tex = new THREE.CanvasTexture(lienzo(256, 256, (c) => {                                          // celosía de triángulos
    c.clearRect(0, 0, 256, 256); c.fillStyle = 'rgba(236,228,210,.38)'; c.fillRect(0, 0, 256, 256);
    c.strokeStyle = '#faf7ef'; c.lineWidth = 7;
    for (let i = -1; i <= 2; i++) { c.beginPath(); c.moveTo(0, i * 128); c.lineTo(256, i * 128); c.stroke(); }
    for (let i = -2; i <= 4; i++) { c.beginPath(); c.moveTo(i * 64, 0); c.lineTo(i * 64 + 64, 128); c.lineTo(i * 64, 256); c.stroke(); c.beginPath(); c.moveTo(i * 64 + 64, 0); c.lineTo(i * 64, 128); c.lineTo(i * 64 + 64, 256); c.stroke(); }
  }));
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(14, 3);
  const emb = new THREE.Mesh(new THREE.CylinderGeometry(14, 3.2, 12, 42, 1, true), new THREE.MeshLambertMaterial({ map: tex, transparent: true, side: THREE.DoubleSide, depthWrite: false }));
  emb.position.set(x, 27, z); emb.name = 'ovni'; scene.add(emb);
  const dentro = new THREE.Mesh(new THREE.CylinderGeometry(11.5, 3, 10.5, 32, 1, true), new THREE.MeshLambertMaterial({ color: 0xd9d2c2, side: THREE.DoubleSide }));
  dentro.position.set(x, 26.6, z); scene.add(dentro);
  g.agregaGeom(new THREE.TorusGeometry(14, .45, 8, 48), mat4(x, 33, z, 0, 1, 1, 1, Math.PI / 2), col3('#f7f5ee')); // borde de arriba
  g.agregaGeom(new THREE.CylinderGeometry(11.6, 11.6, .4, 32), mat4(x, 31.8, z), col3('#e9e4d8'));      // tapa
  letrero('HÉROES DE LEÓN', 7, .9, x, 1.4, z - 25.2, Math.PI, { fondo: '#f2f0ea', color: '#2f6b3a', borde: false }, false);
}

// ============================================================
//  CALLE DEL HAMBRE (= Héroes de la Alhóndiga): cruza el Cañaveral; puestos de comida con toldo en las dos banquetas
//  y la tienda 3B en la esquina con el Cañaveral.
// ============================================================
function calleDelHambre() {
  const c = caminoPorNombre('Calle del Hambre'), g = DEC.vc;
  const toldos = ['#c0392b', '#2e86c1', '#f1c40f', '#27ae60', '#e67e22', '#ecf0f1'];
  // arranca en el Cañaveral (s = 0) y va al este-sureste; lado + = hacia el ovni (ahí la 3B), lado − = el otro
  const libre = (s) => s > 26 && s < c.L - 8;
  // tienda 3B: esquina con el Cañaveral, del lado del ovni (mismo lado del Boulevard que el GYM 360)
  const b = c.en(24 + 11, 7.5 + .3 + 9, {}), aB = Math.atan2(b.tx, b.tz) + Math.PI / 2;
  reserva(b.x - 14, b.z - 14, b.x + 14, b.z + 14);
  edificio(b.x, b.z, 22, 18, 5.5, aB, 'comercial');
  const f = c.en(35, 7.75, {}), af = Math.atan2(f.tx, f.tz) + Math.PI / 2;
  letrero('3B', 6, 2.2, f.x, 6.2, f.z, af, { fondo: '#d71920', color: '#ffffff', borde: false }, false);
  letrero('TIENDAS 3B · LOS MEJORES PRECIOS', 14, .9, f.x, 4.6, f.z, af, { fondo: '#ffffff', color: '#d71920', borde: false }, false);
  { const t = c.en(22, 9, {}); g.caja(t.x, 0, t.z, .5, 9, .5, 0, col3('#888888'));   // tótem en la esquina, se ve desde el Cañaveral
    for (const da of [0, Math.PI / 2]) letrero('3B', 3.2, 3.2, t.x, 10.4, t.z, da, { fondo: '#d71920', color: '#ffffff', borde: false }, false);
    colAgrega({ x: t.x, z: t.z, r: .5 }); }
  // puestos con toldo en las dos banquetas
  for (const lado of [-1, 1]) for (let s = 10; s < c.L - 8; s += entre(4.5, 9)) {
    if (!libre(s) || (lado > 0 && s < 50)) continue;
    const pp = c.en(s, lado * 6.2, {}), aa = Math.atan2(pp.tx, pp.tz);
    g.caja(pp.x, 0, pp.z, 2.8, .9, 1.4, aa + Math.PI / 2, col3('#8a6a4a'));                                    // mesa
    g.caja(pp.x, .9, pp.z, 2.6, .25, 1.2, aa + Math.PI / 2, col3(elige(['#e74c3c', '#f39c12', '#27ae60', '#f5e6b0'])));  // comida
    g.caja(pp.x, 2.3, pp.z, 3.4, .12, 2.4, aa + Math.PI / 2, col3(elige(toldos)));                             // toldo
    for (const e of [-1.5, 1.5]) g.caja(pp.x + pp.tx * e, 0, pp.z + pp.tz * e, .08, 2.3, .08, 0, col3('#777'));
    colAgrega({ x: pp.x, z: pp.z, r: 1.4 });
  }
  // autos estacionados
  for (let k = 0; k < 4; k++) { const s = 60 + k * 35 + R() * 8; if (!libre(s)) continue; const lado = k % 2 ? 1 : -1; const p = c.en(s, lado * 3.2, {}); const tipo = elige(['sedan1', 'hatch1', 'trabajo', 'sedan2']), col = elige(['#b03030', '#d8d8d8', '#2c3e50', '#7f8c8d']); autoEstacionado(null, p.x, p.z, Math.atan2(p.tx, p.tz), col, { tipo }); }
  { const v = c.en(21, -8.5, {}); g.caja(v.x, 0, v.z, .2, 4.2, .2, 0, col3('#555555'));
    letrero('CALLE DEL HAMBRE\n(Héroes de la Alhóndiga)', 6, 1.6, v.x, 4.9, v.z, Math.atan2(v.tx, v.tz) + Math.PI / 2, { fondo: '#0b6b3a' }, false); }
  gym360();
}

// GYM 360: pegado a la glorieta entre el Cañaveral y San Nicolás (mismo lado del Boulevard que la 3B), DE FRENTE al ovni;
// junto, sobre el Cañaveral, el OXXO Glorieta Cañaveral (mapa de Jorge).
function gym360() {
  const g = DEC.vc, x = GLO.x + 76, z = GLO.z, aG = Math.atan2(GLO.x - x, GLO.z - z);
  reserva(x - 14, z - 12, x + 14, z + 12);
  edificio(x, z, 20, 16, 8, aG, 'vidrio');
  const fx = x + Math.sin(aG) * 8.3, fz = z + Math.cos(aG) * 8.3;
  letrero('GYM 360', 12, 3.4, fx, 6, fz, aG, { fondo: '#111111', color: '#ffcc00', borde: false }, false);
  const ox = oX(5365), oz = oZ(-748), aO = -3 * Math.PI / 4; reserva(ox - 11, oz - 11, ox + 11, oz + 11);
  edificio(ox, oz, 16, 12, 4.5, aO, 'local');
  letrero('OXXO  GLORIETA CAÑAVERAL', 14, 1.8, ox + Math.sin(aO) * 6.2, 4.2, oz + Math.cos(aO) * 6.2, aO, { fondo: '#d71920', color: '#ffd400', borde: false }, false);
}

// ============================================================
//  PRIMARIA MIGUEL HIDALGO sobre el Cañaveral (Camino a los Pirules), unos 300 m al noreste del ovni.
//  Aquí paran los camiones (antes se paraban a media glorieta y estorbaban).
// ============================================================
function primariaHidalgo(c, s, L = 1) {
  const g = DEC.vc, q = c.en(s, L * 34, {}), a = Math.atan2(q.tx, q.tz) + Math.PI / 2;
  reserva(q.x - 30, q.z - 20, q.x + 30, q.z + 20);
  edificio(q.x, q.z, 44, 16, 7, a, 'casa');
  const f = c.en(s, L * 16.6, {});
  g.caja(f.x, 0, f.z, 50, 2.2, .3, a - Math.PI / 2 + Math.PI / 2, col3('#f2efe6'));            // barda
  letrero('ESCUELA PRIMARIA\nMIGUEL HIDALGO', 10, 2.4, f.x + f.tz * L * .3, 3.6, f.z - f.tx * L * .3, Math.atan2(f.tz * L, -f.tx * L), { fondo: '#f2efe6', color: '#7a1f2b', borde: false }, false);
  fachadaArte('foto-primaria-miguel-hidalgo', 50, f.x + f.tz * L * .5, 0, f.z - f.tx * L * .5, Math.atan2(f.tz * L, -f.tx * L));
  for (const lado of [1, -1]) { // parada techada a cada lado del boulevard
    const pp = c.en(s, lado * 15, {}), aa = Math.atan2(pp.tx, pp.tz) + Math.PI / 2;
    g.caja(pp.x, 2.6, pp.z, 5, .15, 2, aa, col3('#1f8a4c'));
    for (const e of [-2.2, 2.2]) g.caja(pp.x + pp.tx * e, 0, pp.z + pp.tz * e, .12, 2.6, .12, 0, col3('#666'));
    g.caja(pp.x, .5, pp.z, 3.6, .12, .6, aa, col3('#9a9a9a'));
    letrero('PARADA', 1.6, .5, pp.x, 3, pp.z, aa + (lado > 0 ? Math.PI : 0), { fondo: '#1f8a4c' }, false);
  }
  PARADAS_FIJAS.push({ c, s });
}

// ============================================================
//  PUERTA DEL MILENIO (973 Blvd. Aeropuerto): torre blanca sobre base escalonada, con un "huevo" plateado dentro de
//  una estructura de acero arriba; al lado, el puente PEATONAL en arco blanco sobre la carretera.
// ============================================================
function puertaMilenio(x, z) {
  const g = DEC.vc, B = col3('#f2f1ec'), G = col3('#c9c6be'), O = col3('#2b2b2b'), A = col3('#7a4a32');
  reserva(x - 75, z - 45, x + 36, z + 22);
  // plaza de adoquín rojizo y escalinatas
  const pl = new THREE.Mesh(new THREE.CircleGeometry(30, 40), new THREE.MeshLambertMaterial({ color: 0xa8796a })); pl.rotation.x = -Math.PI / 2; pl.position.set(x, .12, z); scene.add(pl);
  for (let k = 0; k < 4; k++) g.caja(x, 0, z, 30 - k * 5, 1 + k * 1.1, 30 - k * 5, 0, k % 2 ? G : B);          // base escalonada
  for (let k = 0; k < 4; k++) for (let i = -5; i <= 5; i++) if (i % 2) g.caja(x + i * (2.6 - k * .4), 1.2 + k * 1.1, z + (15 - k * 2.5) + .02, 1.1, .5, .1, 0, O); // ventanitas oscuras de la base
  g.caja(x, 0, z + 15, 5, 4.6, 6, 0, G);                                                                          // escalinata al frente
  g.agregaGeom(new THREE.CylinderGeometry(0, 9, 8, 4), mat4(x, 8.4, z, Math.PI / 4), B);                         // pirámide blanca
  g.caja(x, 5, z, 5.6, 26, 5.6, 0, B);                                                                            // torre
  for (const y of [20, 25]) for (const [dx, dz] of [[0, 2.85], [0, -2.85], [2.85, 0], [-2.85, 0]]) g.caja(x + dx, y, z + dz, dx ? .1 : 3.6, 2, dz ? .1 : 3.6, 0, O); // vanos
  g.caja(x, 31, z, 6.4, .6, 6.4, 0, G);
  for (const [a, b] of [[-1, -1], [-1, 1], [1, -1], [1, 1]]) g.caja(x + a * 2.6, 31.6, z + b * 2.6, .35, 15, .35, 0, A); // estructura de acero (óxido)
  for (const y of [33, 37, 41, 45.6]) { g.caja(x, y, z + 2.6, 5.4, .2, .2, 0, A); g.caja(x, y, z - 2.6, 5.4, .2, .2, 0, A); g.caja(x + 2.6, y, z, .2, .2, 5.4, 0, A); g.caja(x - 2.6, y, z, .2, .2, 5.4, 0, A); }
  for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2; g.caja(x + Math.sin(a) * 2.6, 39, z + Math.cos(a) * 2.6, .15, 8, .15, a, A); }
  const huevo = new THREE.Mesh(new THREE.SphereGeometry(2.4, 20, 14), new THREE.MeshLambertMaterial({ color: 0xd6d9dc, emissive: 0x222222 }));
  huevo.scale.set(1, .72, 1); huevo.position.set(x, 35.4, z); scene.add(huevo);
  colAgrega({ x, z, hx: 15, hz: 15, a: 0 });
  letrero('PUERTA DEL MILENIO', 9, 1, x, 3.2, z + 15.1, 0, { fondo: '#f2f1ec', color: '#3a3a3a', borde: false, fuente: 'Georgia, serif' }, false);
  impostor('puerta-milenio', 47, x, 0, z, 0);
  // puente peatonal en arco blanco sobre López Mateos (al poniente del monumento)
  const LM = caminoPorNombre('Boulevard Adolfo López Mateos'), xp = x - 48, zc = zEnCamino(LM, xp).z, med = LM.medioTot + 3, H = 6.2;
  g.caja(xp, H, zc, 3, .5, med * 2 + 6, 0, B);                                                                    // tablero
  for (const s of [-1, 1]) {
    g.caja(xp + s * 1.45, H + .5, zc, .08, 1.1, med * 2 + 6, 0, col3('#9aa0a6'));                                  // barandales
    g.caja(xp, 0, zc + s * (med + 1.5), 3.2, H, 2.4, 0, B); colAgrega({ x: xp, z: zc + s * (med + 1.5), hx: 1.6, hz: 1.2, a: 0 }); // apoyos
    g.caja(xp + 4, 0, zc + s * (med + 8), 3, H * .5, 10, 0, G);                                                    // escaleras
  }
  // arco (tubo blanco) con tirantes
  const pts = []; for (let k = 0; k <= 24; k++) { const u = k / 24 - .5; pts.push(new THREE.Vector3(xp, H + 11 * (1 - 4 * u * u), zc + u * (med * 2 + 4))); }
  g.agregaGeom(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, .45, 8, false), new THREE.Matrix4(), B);
  for (let k = 1; k < 12; k++) { const u = k / 12 - .5, y = H + 11 * (1 - 4 * u * u); g.caja(xp, H + .5, zc + u * (med * 2 + 4), .08, y - H - .5, .08, 0, col3('#d0d0d0')); }
}
