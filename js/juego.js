'use strict';
// ============================================================
//  JUEGO: tu auto (hiperdeportivo taxi de León), control, cámara, HUD, sonido
// ============================================================
const JUG = { x: 0, z: 0, y: 0, yPiso: 0, h: 0, vx: 0, vz: 0, yaw: 0, steer: 0, fx: 0, fz: -1, kmh: 0, marcha: 1, rpm: 1000, choques: 0, proy: new Map(), sup: null, ultimo: null, pitch: 0, roll: 0, giroRueda: 0 };
let CAM_MODO = +(localStorage.getItem('leon-cam') || 0);
const CAM_NOMBRES = ['Persecución', 'Lejana', 'Cofre'];
// Transmisión: 'auto' (N/D/R con RB) o 'manual' (RB sube, mantener RB baja).
const TRANS = { modo: localStorage.getItem('leon-trans') || 'auto', sel: 'N', previa: 'D', rbT: 0, rbBajo: false, danios: 0, ahogado: 0, ltAntes: false };
// Dirección automática. Umbrales y semianchos de transición en km/h.
const DIRECCION = {
  volantazo: { giro: 27, anguloExtra: .65, giroDoble: 40, curvaExtra: .55 }, // Stick derecho: respuesta en 1/s y aumento máximo de ángulo
  ciudad: 24, carretera: 170, bandaCiudad: 10, bandaCarretera: 20,
  filtro: .12, // segundos para filtrar la velocidad
  angulo: .54, // radianes en parado
  lateral: 10.5, // límite aproximado de aceleración lateral (m/s²) sin freno de mano
  // Giro y retorno en 1/s (mayor = más rápido). Curva > 1 afina el centro del stick.
  rapido:   { giro: 6, retorno: 7, curva: 1.25, sensibilidad: 1 },
  suave:    { giro: 3, retorno: 6, curva: 1.55, sensibilidad: .94 },
  muySuave: { giro: 2, retorno: 5, curva: 1.75, sensibilidad: .82 }
};
const BATALLA = 2.7; // distancia entre ejes en metros
const volante = { kmh: null, angulo: 0 };

function direccion(vel, dt) {
  const d = DIRECCION, kmh = vel * 3.6;
  volante.kmh = lerp(volante.kmh ?? kmh, kmh, -Math.expm1(-dt / d.filtro));
  function mezcla(limite, banda) {
    const t = clamp(.5 + (volante.kmh - limite) / (2 * banda), 0, 1);
    return t * t * (3 - 2 * t);
  }
  const a = mezcla(d.ciudad, d.bandaCiudad), b = mezcla(d.carretera, d.bandaCarretera);
  const valor = k => lerp(lerp(d.rapido[k], d.suave[k], a), d.muySuave[k], b);
  const entrada = clamp(ENT.giro, -1, 1);
  const meta = ENT.volantazo ? entrada : Math.sign(entrada) * Math.pow(Math.abs(entrada), valor('curva'));
  const respuesta = ENT.doble ? d.volantazo.giroDoble : d.volantazo.giro;
  const tasa = ENT.volantazo ? respuesta :
    entrada === 0 ? valor('retorno') : valor('giro');
  JUG.steer = lerp(JUG.steer, meta, -Math.expm1(-tasa * dt));
  // Modelo bicicleta: a lateral = v² tan(ángulo) / batalla. Saturación gradual.
  const v = volante.kmh / 3.6;
  const maxAng = Math.atan(1 / (1 / Math.tan(d.angulo) + v * v / (BATALLA * d.lateral)));
  // El giro extra entra y sale gradualmente, incluso al pulsar R3 en plena curva.
  volante.extra = lerp(volante.extra ?? 0, ENT.volantazo ? Math.abs(entrada) : 0, -Math.expm1(-respuesta * dt));
  volante.angulo = JUG.steer * maxAng * valor('sensibilidad') * (1 + volante.extra * d.volantazo.anguloExtra);
  // En el modelo bicicleta la curvatura es proporcional a la tangente del ángulo.
  volante.doble = lerp(volante.doble ?? 0, ENT.doble ? 1 : 0, -Math.expm1(-respuesta * dt));
  volante.angulo = Math.atan(Math.tan(volante.angulo) * (1 + volante.doble * d.volantazo.curvaExtra));
  return volante.angulo;
}
let pausa = true, enJuego = false, sonidoOn = localStorage.getItem('leon-sonido') !== '0';

// ---------- Autos que puedes manejar ----------
const AUTOS = {
  bugatti: { nombre: 'Bugatti Taxi', vmax: 110, acel: 12.5, marchas: [0, 70, 120, 170, 225, 280, 340, 420], kmMax: 420, humo: -1.5 },
  attitude: { nombre: 'Attitude de Jorge', vmax: 50, acel: 3.4, marchas: [0, 40, 72, 105, 140, 180], kmMax: 200, humo: 1.5 },
};
let AUTO_ID = AUTOS[localStorage.getItem('leon-auto')] ? localStorage.getItem('leon-auto') : 'bugatti', AUTO = AUTOS[AUTO_ID];
JUG.salud = 100;
// ---------- Modelo del auto del jugador ----------
function creaJugador() {
  if (JUG.g) scene.remove(JUG.g);
  const g = new THREE.Group();
  JUG.ruedas = []; JUG.matCuerpo = null;
  if (AUTO_ID === 'attitude') return creaAttitude(g);
  const arte = cajaArte('bugatti-taxi', 4.55, 2.04, 1.5);
  const b = new Geo(), L = 4.54, W = 2.04, f = L / 2, r = -L / 2;
  const VERDE = col3('#0f8a43'), BLANCO = col3('#f4f4f2'), NEGRO = col3('#121212'), CROMO = col3('#dfe3e6'), VID = col3('#16222b');
  const ext = (pts, depth, z0, col) => b.agregaGeom(new THREE.ExtrudeGeometry(new THREE.Shape(pts.map(p => new THREE.Vector2(p[0], p[1]))), { depth, bevelEnabled: false }), mat4(0, 0, z0), col);
  const cuerpo = [[r, .14], [f - .12, .12], [f, .28], [f, .5], [f - .55, .7], [f - 1.45, .8], [f - 2.18, 1.19], [f - 2.95, 1.21], [r + .8, 1.0], [r + .12, .93], [r, .72]];
  ext(cuerpo, W, -W / 2, VERDE);
  ext([[f - 1.58, .86], [f - 2.2, 1.13], [f - 2.88, 1.14], [r + 1.25, .99], [r + 1.2, .86]], W + .03, -W / 2 - .015, VID);
  quadDe(b, [f - 1.45, .8], [f - 2.18, 1.19], -W / 2 + .14, W / 2 - .14, VID);
  b.agregaGeom(new THREE.BoxGeometry(.75, .03, W - .5), mat4(f - 2.57, 1.215, 0), BLANCO); // techo blanco
  // línea en "C" de los costados
  for (const s of [-1, 1]) b.agregaGeom(new THREE.TorusGeometry(.52, .035, 5, 18, Math.PI), mat4(-.35, .6, s * (W / 2 + .012), 0, 1, 1.05, 1, 0, Math.PI / 2), CROMO);
  for (const s of [-1, 1]) b.agregaGeom(new THREE.BoxGeometry(.8, .38, .04), mat4(-.55, .55, s * (W / 2 + .005)), NEGRO); // toma de aire
  // parrilla de herradura, faros, calavera de LED
  b.agregaGeom(new THREE.TorusGeometry(.2, .035, 5, 14, Math.PI * 1.4), mat4(f + .01, .34, 0, Math.PI / 2, 1, 1.2, 1, 0, -Math.PI * .2 - Math.PI / 2), CROMO);
  b.agregaGeom(new THREE.BoxGeometry(.04, .3, .3), mat4(f + .005, .34, 0), NEGRO);
  for (const s of [-1, 1]) for (let k = 0; k < 4; k++) b.agregaGeom(new THREE.BoxGeometry(.05, .06, .07), mat4(f - .05 - k * .02, .52 - k * .015, s * (.62 + k * .09)), col3('#f8f8ff'));
  b.agregaGeom(new THREE.BoxGeometry(.06, .3, W - .3), mat4(r + .01, .36, 0), NEGRO);
  b.agregaGeom(new THREE.BoxGeometry(.9, .05, W - .15), mat4(r + .55, 1.03, 0), NEGRO); // alerón
  for (const s of [-.3, .3]) b.agregaGeom(new THREE.CylinderGeometry(.08, .08, .1, 10).rotateZ(Math.PI / 2), mat4(r - .02, .3, s), CROMO);
  for (const s of [-1, 1]) b.agregaGeom(new THREE.BoxGeometry(.2, .1, .14), mat4(f - 1.6, .86, s * (W / 2 + .06)), VERDE);
  // copete TAXI
  const copete = new THREE.Mesh(new THREE.BoxGeometry(.32, .22, .78), [
    new THREE.MeshBasicMaterial({ color: 0xffffff }), new THREE.MeshBasicMaterial({ color: 0xffffff }), new THREE.MeshBasicMaterial({ color: 0x0f8a43 }),
    new THREE.MeshBasicMaterial({ color: 0xffffff }), new THREE.MeshBasicMaterial({ map: texLetrero('TAXI', { fondo: '#ffffff', color: '#0f8a43', borde: false, w: 256, h: 72 }) }), new THREE.MeshBasicMaterial({ map: texLetrero('TAXI', { fondo: '#ffffff', color: '#0f8a43', borde: false, w: 256, h: 72 }) })]);
  copete.position.set(f - 2.6, 1.34, 0); copete.rotation.y = Math.PI / 2;
  const cuerpoM = b.malla(MAT_AUTO.clone()); JUG.matCuerpo = cuerpoM.material;
  if (arte) g.add(arte); else { g.add(cuerpoM); g.add(copete); }
  // calaveras (cambian de brillo al frenar)
  const cal = new THREE.Mesh(new THREE.BoxGeometry(.04, .05, W - .25), new THREE.MeshBasicMaterial({ color: 0x701010 }));
  cal.position.set(r - .02, .86, 0); g.add(cal); JUG.calavera = cal;
  // ruedas (giran y se doblan)
  ponRuedas(g, [[f - .95, .36], [r + .95, .36]], W / 2 - .17, .36, !!arte);
  lucesJugador(g, f, W, .5);
  scene.add(g); JUG.g = g;
}
function ponRuedas(g, ejes, zr, rw, ocultas) {
  ejes.forEach(([x], k) => { for (const s of [1, -1]) {
    const w = new THREE.Group(); w.position.set(x, rw, s * zr);
    const llanta = new THREE.Mesh(GEO_RUEDA, new THREE.MeshLambertMaterial({ color: 0x151515 })); llanta.scale.set(rw, rw, .27);
    const rin = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 6).rotateX(Math.PI / 2), new THREE.MeshLambertMaterial({ color: 0xcfd4d8 })); rin.scale.set(rw * .66, rw * .66, .02); rin.position.z = s * .14;
    const giro = new THREE.Group(); giro.add(llanta, rin); w.add(giro); g.add(w);
    if (ocultas) w.visible = false;
    JUG.ruedas.push({ w, giro, del: k === 0 });
  } });
}
function creaAttitude(g) { // sedán compacto color vino
  const L = 4.4, W = 1.72, H = 1.47;
  const arte = cajaArte('attitude-vino', L, W, H);
  if (arte) g.add(arte);
  else { const m = geoVehiculo('sedan3', '#5c1022', { L, W, H, sinRuedas: true }).malla(MAT_AUTO.clone()); JUG.matCuerpo = m.material; g.add(m); }
  const cal = new THREE.Mesh(new THREE.BoxGeometry(.04, .12, W - .5), new THREE.MeshBasicMaterial({ color: 0x701010 }));
  cal.position.set(-L / 2 - .02, .78, 0); g.add(cal); JUG.calavera = cal;
  ponRuedas(g, [[L / 2 - L * .18], [-L / 2 + L * .19]], W / 2 - .12, .31, !!arte);
  lucesJugador(g, L / 2, W, .72);
  scene.add(g); JUG.g = g;
}

// ---------- Entrada: control Xbox (Gamepad API) + teclado ----------
const TECLAS = new Set();
addEventListener('keydown', e => { TECLAS.add(e.code); if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'F10'].includes(e.code)) e.preventDefault(); teclaUna(e.code); despiertaAudio(); });
addEventListener('keyup', e => TECLAS.delete(e.code));
addEventListener('pointerdown', despiertaAudio);
function leePad() { const ps = navigator.getGamepads ? navigator.getGamepads() : []; for (const p of ps) if (p && p.connected) return p; return null; }
const zm = v => Math.abs(v) < .14 ? 0 : (v - Math.sign(v) * .14) / .86;
let padPrev = [];
let vistaR3 = false, esperarCentroR3 = false;
const ENT = { acel: 0, freno: 0, reversa: 0, giro: 0, mano: false, claxon: false, atras: false, mx: 0, my: 0 };
function leeEntrada() {
  ENT.doble = false;
  ENT.volantazo = false;
  const p = leePad(); const b = i => !!(p && p.buttons[i] && p.buttons[i].pressed);
  const bv = i => p && p.buttons[i] ? p.buttons[i].value : 0;
  let acel = 0, freno = 0, reversa = 0, giro = 0, mx = 0, my = 0;
  if (p) {
    // cualquier botón del control enciende el sonido (ya no hay que tocar la pantalla)
    if ((!AC || AC.state !== 'running') && p.buttons.some(x => x && x.pressed)) { despiertaAudio(); if (AC && AC.state === 'suspended') AC.resume(); }
    acel = bv(7); freno = bv(6);   // RT acelera, LT frena (presión variable)
    if (p.mapping !== 'standard' && p.axes.length >= 6 && !p.buttons[7]) { acel = (p.axes[5] + 1) / 2; freno = (p.axes[2] + 1) / 2; }
    // gatillo del acelerador progresivo (Jorge 10-dic: llegaba muy rápido al 100 %): hay que apretarlo hasta el fondo para el 100 %
    acel = Math.pow(clamp((acel - .04) / .96, 0, 1), 2.2);
    giro = zm(p.axes[0] || 0); mx = zm(p.axes[2] || 0); my = zm(p.axes[3] || 0);
    if (p.mapping !== 'standard' && p.axes.length >= 6) { mx = zm(p.axes[3] || 0); my = zm(p.axes[4] || 0); }
    const mapa = mapaGrandeAbierto();
    if (!pausa && !mapa && b(11) && !padPrev[11]) {
      vistaR3 = !vistaR3;
      esperarCentroR3 = !vistaR3;
      aviso(vistaR3 ? 'Stick derecho · Vista' : 'Stick derecho · Volantazo');
    }
    // Al salir de la vista, no convertir el movimiento de cámara en un giro.
    if (!mx && !my) esperarCentroR3 = false;
    if (!vistaR3 && !mapa) {
      if (!esperarCentroR3 && mx !== 0) {
        // Ambos sticks ya pasaron la zona muerta. Si coinciden, pedir todo el giro.
        ENT.doble = giro * mx > 0;
        giro = ENT.doble ? Math.sign(mx) : mx;
        ENT.volantazo = true;
      }
      mx = my = 0;
    }
  }
  const k = c => TECLAS.has(c);
  if (k('KeyW') || k('ArrowUp')) acel = 1;
  ENT.acelCruda = acel;
  if (k('KeyS') || k('ArrowDown')) freno = 1;
  if (k('KeyA') || k('ArrowLeft')) { giro = -1; ENT.doble = ENT.volantazo = false; }
  if (k('KeyD') || k('ArrowRight')) { giro = 1; ENT.doble = ENT.volantazo = false; }
  if (k('KeyQ')) mx = -1; if (k('KeyE')) mx = 1;
  // L3: acelerador fijo (se suelta con freno, freno de mano o L3 otra vez)
  if (TRANS.crucero > 0) { if (freno > .1 || b(1) || k('Space')) { TRANS.crucero = 0; aviso('Acelerador libre'); } else acel = Math.max(acel, TRANS.crucero); }
  ENT.acel = acel; ENT.freno = freno; ENT.reversa = reversa; ENT.giro = giro; ENT.mx = mx; ENT.my = my;
  ENT.mano = b(1) || k('Space');
  if (b(1)) ENT.volantazo = true;
  { const ant = ENT.claxon; ENT.claxon = b(2) || k('KeyH'); if (ENT.claxon && !ant && enJuego && !pausa && traficoOn) respondePitazo(); } ENT.atras = (my > .85 || k('KeyB')) && !pausa;
  // RB: toque = cambio (N<->D en automático, sube en manual); mantener 0.4 s = baja (manual)
  const rb = b(5) || k('KeyG');
  if (!pausa) {
    if (rb) { TRANS.rbT += 1 / 60; if (TRANS.modo === 'manual' && TRANS.rbT > .4 && !TRANS.rbBajo) { TRANS.rbBajo = true; bajaCambio(); } }
    else { if (TRANS.rbT > 0 && TRANS.rbT <= .4) subeCambio(); TRANS.rbT = 0; TRANS.rbBajo = false; }
  }
  // botones de un solo toque
  if (p) {
    const nuevo = i => b(i) && !padPrev[i];
    if (mapaGrandeAbierto()) mapaPad(nuevo, mx, my);
    else if (!pausa) {
      if (nuevo(3)) cambiaCamara();
      if (nuevo(0)) { if (b(4)) { TRANS.pideR = true; TRANS.lbUsado = true; } else DIN.aceptar = true; }
      if (b(4)) TRANS.lbAbajo = true; else if (TRANS.lbAbajo) { TRANS.lbAbajo = false; if (!TRANS.lbUsado) alternaLuces(); TRANS.lbUsado = false; } // LB solo (al soltarlo) = luces
      if (nuevo(10)) alternaCrucero();
      if (nuevo(8)) toggleMapa();
      // cruceta: ↑ ↓ cambios (sube / baja), ← → zoom del minimapa
      // cruceta ↑↓ = palanca: R ⇄ N ⇄ D (manual: R ⇄ N ⇄ 1ª ⇄ 2ª …). Abajo desde N mete la reversa.
      if (nuevo(12)) { if (TRANS.sel === 'R') { TRANS.sel = 'N'; aviso('Cambio: N'); } else if (TRANS.modo === 'manual') subeCambio(); else if (TRANS.sel !== 'D') { TRANS.sel = 'D'; aviso('Cambio: ' + nombreCambio()); } }
      if (nuevo(13)) { if (TRANS.sel === 'N') TRANS.pideR = true; else if (TRANS.sel !== 'R') { if (TRANS.modo === 'manual') bajaCambio(); else { TRANS.sel = 'N'; aviso('Cambio: N · otra vez abajo = reversa'); } } }
      // con el mapa grande abierto: ← aleja, → acerca (Jorge 10-dic); si no, zoom del minimapa
      if (nuevo(15)) { if (mapaGrandeAbierto()) zoomMapaGrande(1.5); else MINI.zoom = Math.min(3, MINI.zoom * 1.5); }
      if (nuevo(14)) { if (mapaGrandeAbierto()) zoomMapaGrande(1 / 1.5); else MINI.zoom = Math.max(.35, MINI.zoom / 1.5); }
      if (nuevo(9)) abrePausa();
    } else navMenu(p, nuevo);
    padPrev = p.buttons.map(x => x.pressed);
  } else if (padPrev.length) {
    padPrev = [];
    vistaR3 = esperarCentroR3 = false;
  }
}
// ---------- Guía de comandos (control y teclado): sale en el menú de inicio y al abrir la pausa ----------
const GUIA = [
  ['Acelerar', 'RT', 'W  o  ↑'],
  ['Frenar', 'LT', 'S  o  ↓'],
  ['Dirección automática', 'Stick izquierdo', 'A / D  o  ← →'],
  ['Volantazo (giro súper rápido)', 'Stick derecho ← → en modo volantazo', '—'],
  ['Mirar alrededor (abajo = atrás)', 'R3 alterna vista y volantazo', 'Q / E · B atrás'],
  ['Palanca R · N · D (abajo = reversa)', 'Cruceta ↑ ↓', 'G cambio · V baja (manual)'],
  ['Cambio N ↔ D (manual: toque sube, mantener baja)', 'RB', 'G'],
  ['Meter / sacar reversa (andando se daña)', 'Cruceta ↓↓  o  LB + A', 'X'],
  ['Luces', 'LB', 'L'],
  ['Freno de mano', 'B (mantén para dar volantazos)', 'Espacio'],
  ['Giro máximo', 'Ambos sticks al mismo lado', '—'],
  ['Claxon', 'X', 'H'],
  ['Acelerador fijo', 'L3 (presionar stick izq.)', 'K'],
  ['Aceptar misión', 'A', 'Enter'],
  ['Cambiar cámara', 'Y', 'C'],
  ['Volver al camino', '—', 'R'],
  ['Mapa grande', 'View', 'M'],
  ['Zoom del minimapa', 'Cruceta ← →', '+ / −'],
  ['Menú de pausa (con esta guía)', 'Start (Menu ☰)', 'F10 · P · Esc'],
];
function pintaGuia() {
  const filas = GUIA.map(([a, c, k]) => `<tr><td>${a}</td><td><b>${c}</b></td><td><b>${k}</b></td></tr>`).join('');
  document.querySelectorAll('.guia').forEach(el => el.innerHTML = `<h3>Guía de comandos</h3><table><tr><th>Acción</th><th>Control Xbox</th><th>Teclado</th></tr>${filas}</table>`);
}
pintaGuia();
function teclaUna(c) {
  if (mapaGrandeAbierto()) { if (c === 'KeyM' || c === 'Escape' || c === 'KeyP' || c === 'F10') toggleMapa(); if (c === 'Equal' || c === 'NumpadAdd') zoomMapaGrande(1.5); if (c === 'Minus' || c === 'NumpadSubtract') zoomMapaGrande(1 / 1.5); return; }
  if (pausa) { if (c === 'ArrowUp' || c === 'KeyW') mueveFoco(-1); if (c === 'ArrowDown' || c === 'KeyS') mueveFoco(1); if (c === 'Enter' || c === 'Space') activaFoco(); if ((c === 'Escape' || c === 'KeyP' || c === 'F10') && enJuego) cierraPausa(); return; }
  if (c === 'Enter') DIN.aceptar = true;
  if (c === 'KeyK') alternaCrucero();
  if (c === 'KeyX') TRANS.pideR = true;
  if (c === 'KeyL') alternaLuces();
  if (c === 'KeyC') cambiaCamara(); if (c === 'KeyV' && TRANS.modo === 'manual') bajaCambio(); if (c === 'KeyR') recoloca(); if (c === 'KeyM') toggleMapa();
  if (c === 'Escape' || c === 'KeyP' || c === 'F10') abrePausa();
  if (c === 'KeyF') { MINI.fps = !MINI.fps; }
  if (c === 'Equal' || c === 'NumpadAdd') { if (mapaGrandeAbierto()) zoomMapaGrande(1.5); else MINI.zoom = Math.min(3, MINI.zoom * 1.5); }
  if (c === 'Minus' || c === 'NumpadSubtract') { if (mapaGrandeAbierto()) zoomMapaGrande(1 / 1.5); else MINI.zoom = Math.max(.35, MINI.zoom / 1.5); }
}
function alternaCrucero() {
  if (TRANS.crucero > 0) { TRANS.crucero = 0; aviso('Acelerador libre'); return; }
  TRANS.crucero = Math.max(.15, ENT.acelCruda || 0); aviso('Acelerador fijo al ' + Math.round(TRANS.crucero * 100) + '% (L3 o freno para soltarlo)');
}
function subeCambio() {
  const t = TRANS;
  if (t.modo === 'auto') { t.sel = t.sel === 'D' ? 'N' : 'D'; }
  else { if (t.sel === 'N' || t.sel === 'R') t.sel = 1; else if (t.sel < AUTO.marchas.length - 1) t.sel++; }
  aviso('Cambio: ' + nombreCambio());
}
function bajaCambio() { const t = TRANS; if (t.modo !== 'manual') return; if (typeof t.sel === 'number') t.sel = t.sel > 1 ? t.sel - 1 : 'N'; aviso('Cambio: ' + nombreCambio()); }
function nombreCambio() { const s = TRANS.sel; return s === 'N' ? 'N (neutral)' : s === 'R' ? 'R (reversa)' : s === 'D' ? 'D (avanzar)' : s + 'ª'; }
function danaTransmision() {
  TRANS.danios++; TRANS.ahogado = 1.5; sacude = .35; sonidoGolpe(.8);
  aviso('¡Crack! Cambiaste de sentido sin frenar: se dañó la transmisión (daños: ' + TRANS.danios + ')');
}
function cambiaCamara() { CAM_MODO = (CAM_MODO + 1) % 3; localStorage.setItem('leon-cam', CAM_MODO); aviso('Cámara: ' + CAM_NOMBRES[CAM_MODO]); }

// ---------- Menús (inicio y pausa) navegables con el control ----------
let menuActivo = null, foco = 0, navEspera = 0;
function botones() { return menuActivo ? [...menuActivo.querySelectorAll('.btn')] : []; }
function ponFoco(i) { const bs = botones(); if (!bs.length) return; foco = (i + bs.length) % bs.length; bs.forEach((x, k) => x.classList.toggle('foco', k === foco)); bs[foco].scrollIntoView({ block: 'nearest' }); }
function mueveFoco(d) { ponFoco(foco + d); }
function activaFoco() { const b = botones()[foco]; if (b) b.click(); }
function navMenu(p, nuevo) {
  const y = p.axes[1] || 0; navEspera -= 1 / 60;
  if (nuevo(12) || (y < -.6 && navEspera <= 0)) { mueveFoco(-1); navEspera = .22; }
  if (nuevo(13) || (y > .6 && navEspera <= 0)) { mueveFoco(1); navEspera = .22; }
  if (nuevo(14)) mueveFoco(-1); if (nuevo(15)) mueveFoco(1);
  if (nuevo(0)) activaFoco();
  if ((nuevo(1) || nuevo(9)) && enJuego) cierraPausa();
}
function abreMenu(el) { document.querySelectorAll('.panel').forEach(p => p.classList.add('hide')); el.classList.remove('hide'); menuActivo = el; ponFoco(0); pausa = true; }
function abrePausa() { actualizaTextosPausa(); abreMenu($('#pausa')); }
function cierraPausa() { $('#pausa').classList.add('hide'); menuActivo = null; pausa = false; }
function actualizaTextosPausa() { $('#calTxt').textContent = CAL === 'ligera' ? 'Ligera (Raspberry Pi / laptop)' : 'Normal'; $('#sonTxt').textContent = sonidoOn ? 'Sí' : 'No'; $('#trafTxt').textContent = traficoOn ? 'Sí' : 'No'; $('#transTxt').textContent = TRANS.modo === 'auto' ? 'Automática (RB: N ↔ D)' : 'Manual (RB sube, mantener RB baja)'; $('#danTxt').textContent = `carrocería ${Math.round(JUG.salud)} % · transmisión: ${TRANS.danios ? TRANS.danios + ' daños' : 'bien'}`; document.querySelectorAll('.autoTxt').forEach(e => e.textContent = AUTO.nombre); }
document.addEventListener('click', e => {
  const b = e.target.closest('.btn'); if (!b) return;
  if (b.dataset.ir) { irA(b.dataset.ir); enJuego = true; $('#hud').classList.remove('hide'); cierraPausa(); $('#inicio').classList.add('hide'); }
  const a = b.dataset.acc;
  if (a === 'seguir') cierraPausa();
  if (a === 'calidad') { localStorage.setItem('leon-calidad', CAL === 'ligera' ? 'normal' : 'ligera'); location.reload(); }
  if (a === 'sonido') { sonidoOn = !sonidoOn; localStorage.setItem('leon-sonido', sonidoOn ? '1' : '0'); actualizaTextosPausa(); }
  if (a === 'trans') { TRANS.modo = TRANS.modo === 'auto' ? 'manual' : 'auto'; localStorage.setItem('leon-trans', TRANS.modo); TRANS.sel = 'N'; actualizaTextosPausa(); }
  if (a === 'auto') { AUTO_ID = AUTO_ID === 'bugatti' ? 'attitude' : 'bugatti'; AUTO = AUTOS[AUTO_ID]; localStorage.setItem('leon-auto', AUTO_ID); creaJugador(); TRANS.sel = 'N'; actualizaTextosPausa(); }
  if (a === 'reparar') { TRANS.danios = 0; JUG.choques = 0; JUG.salud = 100; aviso('Auto reparado: sin golpes y transmisión como nueva'); actualizaTextosPausa(); }
  if (a === 'trafico') { traficoOn = !traficoOn; localStorage.setItem('leon-trafico', traficoOn ? '1' : '0'); aplicaTraficoVisible(); actualizaTextosPausa(); }
});

// ---------- Colocar el auto ----------
function colocaEn(c, s, off, dir) {
  volante.doble = volante.extra = 0;
  Object.assign(volante, { kmh: null, angulo: 0 });
  const p = c.en(s, off, {});
  JUG.x = p.x; JUG.z = p.z; JUG.y = JUG.yPiso = p.y; JUG.vx = JUG.vz = 0; JUG.yaw = 0; JUG.steer = 0;
  JUG.h = Math.atan2(p.tx * dir, -p.tz * dir); CAMV.yaw = JUG.h; CAMV.listo = false;
}
function irA(k) { const l = LUGARES[k]; if (!l) return; if (DIN.trabajo?.tipo === 'reto') terminaReto('Reto cancelado por viaje rápido'); colocaEn(l.c, l.s, l.off, l.dir); ZONA.actual = null; TRANS.sel = 'N'; }
function recoloca() {
  const ref = JUG.ultimo; if (!ref) return irA('centro');
  const c = ref.c; const fx = Math.sin(JUG.h), fz = -Math.cos(JUG.h);
  const p = c.en(ref.s, 0, {}); const dir = (p.tx * fx + p.tz * fz) >= 0 ? 1 : -1;
  const car = c.pf.carriles.filter(q => q[1] === dir && !q[2]).sort((a, b) => Math.abs(a[0]) - Math.abs(b[0]))[0] || c.pf.carriles[0];
  colocaEn(c, ref.s, car[0], car[1]); aviso('De vuelta al camino');
}

// ---------- Física arcade ----------

function choqueCaja(p, r, o) { // o: {x,z,hx,hz,c,s}
  const dx = p.x - o.x, dz = p.z - o.z, lx = dx * o.c - dz * o.s, lz = dx * o.s + dz * o.c;
  const cx = clamp(lx, -o.hx, o.hx), cz = clamp(lz, -o.hz, o.hz); let ex = lx - cx, ez = lz - cz, d = Math.hypot(ex, ez);
  let nlx, nlz, pen;
  if (d > 1e-4) { if (d >= r) return null; nlx = ex / d; nlz = ez / d; pen = r - d; }
  else { const px = o.hx - Math.abs(lx), pz = o.hz - Math.abs(lz); if (px < pz) { nlx = Math.sign(lx) || 1; nlz = 0; pen = px + r; } else { nlx = 0; nlz = Math.sign(lz) || 1; pen = pz + r; } }
  const nx = nlx * o.c + nlz * o.s, nz = -nlx * o.s + nlz * o.c; p.x += nx * pen; p.z += nz * pen; return { nx, nz, pen };
}
let sacude = 0;
const LIMITE_FUERA_KMH = 20, LIMITE_RECINTO_KMH = 55;
// El exceso de velocidad cae con una curva cuadrática. Desde 100 km/h tarda unos 4 s.
function limiteFueraDelCamino(rapidez, dt, recinto) {
  const base = (recinto ? LIMITE_RECINTO_KMH : LIMITE_FUERA_KMH) / 3.6;
  const exceso = Math.max(0, rapidez - base);
  return base + Math.max(0, Math.sqrt(exceso) - 1.2 * dt) ** 2;
}
function factorFueraDelCamino(x, z, limite) {
  const rapidez = Math.hypot(x, z);
  return rapidez > limite ? limite / rapidez : 1;
}

function fisica(dt) {
  const fx = Math.sin(JUG.h), fz = -Math.cos(JUG.h), rx = Math.cos(JUG.h), rz = Math.sin(JUG.h);
  let vF = JUG.vx * fx + JUG.vz * fz, vR = JUG.vx * rx + JUG.vz * rz;
  // superficie
  const sup = superficie(JUG.x, JUG.z, JUG.y); JUG.sup = sup;
  // Un solo límite por paso, antes del motor. Los frenos pueden reducir más la velocidad.
  JUG.banqueta = !sup && banquetaExtra(JUG.x, JUG.z);
  const enCamino = sup || JUG.banqueta;
  const recinto = !enCamino && enZona55(JUG.x, JUG.z);
  const limiteFuera = enCamino ? Infinity : limiteFueraDelCamino(Math.hypot(vF, vR), dt, recinto);
  let agarre = 1, arrastre = 0;
  if (sup) { JUG.ultimo = sup; if (sup.d > sup.c.medioAsf) { agarre = .9; arrastre = .4; } }
  else if (JUG.banqueta || recinto) { agarre = .9; arrastre = .4; }
  else { agarre = .55; arrastre = 2.2; }
  // motor y frenos
  const fr = ENT.freno, T = TRANS; let a = ENT.acel;
  if (T.ahogado > 0) { T.ahogado -= dt; a = 0; }
  const danio = Math.max(.45, 1 - T.danios * .08) * (.55 + .45 * JUG.salud / 100); // daños de transmisión y de choques
  if (JUG.salud <= 0) a = Math.min(a, .5);   // destrozado: todavía avanza, pero lento
  // LB + A = reversa (entra o sale). Detenido no pasa nada; si el auto va rodando en sentido contrario, se daña la transmisión
  if (T.pideR) {
    T.pideR = false;
    if (T.sel !== 'R') { if (vF > 1) danaTransmision(); T.previa = T.sel === 'N' ? (T.modo === 'auto' ? 'D' : 1) : T.sel; T.sel = 'R'; aviso('Cambio: R (reversa) · RT para ir hacia atrás'); }
    else { if (vF < -1) danaTransmision(); T.sel = T.previa || 'D'; aviso('Cambio: ' + nombreCambio()); }
  }
  let fuerza = 0, tope = JUG.salud <= 0 ? 7 : AUTO.vmax * danio; const MARCHAS = AUTO.marchas;
  if (T.sel === 'D') fuerza = a * AUTO.acel * Math.max(0, 1 - Math.pow(Math.max(0, vF) / tope, 1.7));
  else if (typeof T.sel === 'number') {
    const g = T.sel, kmh = Math.max(0, vF) * 3.6, alto = JUG.salud <= 0 ? Math.min(25, MARCHAS[g]) : MARCHAS[g] * danio, bajo = MARCHAS[g - 1];
    const lug = g > 1 && kmh < bajo * .55 ? .3 : 1;            // cambio muy alto para la velocidad: se jalonea
    fuerza = kmh < alto ? a * (14 - g * 1.1) * (AUTO.acel / 12.5) * lug : 0;         // tope de la marcha (limitador)
  } else if (T.sel === 'R' && vF > -12) fuerza = -6.5 * a;   // en reversa, RT acelera hacia atrás
  if (T.sel !== 'R' && vF < -1 && fuerza > 0) fuerza = 0;
  vF += fuerza * (agarre < .7 ? .6 : 1) * dt;
  // frenos (Jorge 10-dic: el Bugatti tardaba en frenar): responden desde poquito gatillo y con más fuerza; el Bugatti además frena con su alerón a alta velocidad
  if (fr > 0) { const f = Math.pow(fr, .7), dec = AUTO_ID === 'bugatti' ? 24 + Math.min(14, Math.abs(vF) * .12) : 17; vF -= Math.sign(vF) * Math.min(Math.abs(vF), dec * f * dt); }
  if (ENT.mano) vF -= Math.sign(vF) * Math.min(Math.abs(vF), 5 * dt);
  const sgn = Math.sign(vF);
  vF -= sgn * Math.min(Math.abs(vF), (.3 + arrastre + .00035 * vF * vF + (a === 0 && fr === 0 ? .7 : 0)) * dt);
  // dirección
  // Mismo criterio que el tablero. Conserva el sentido del movimiento al derrapar o retroceder.
  if (!enCamino) {
    const factor = factorFueraDelCamino(vF, vR, limiteFuera);
    vF *= factor; vR *= factor;
  }
  const vel = Math.abs(vF), ang = direccion(vel, dt);
  let objetivo = vF * Math.tan(ang) / BATALLA;
  if (ENT.mano && vel > 6) objetivo *= 1.7;
  JUG.yaw = lerp(JUG.yaw, objetivo, -Math.expm1(-dt * (ENT.mano ? 3.5 : 9)));
  // agarre lateral (con freno de mano derrapa)
  const k = (ENT.mano ? 1.1 : 8.5) * agarre;
  const vRant = vR; vR *= Math.exp(-k * dt);
  JUG.derrape = Math.abs(vRant) > 3.2 ? Math.min(1, (Math.abs(vRant) - 3.2) / 8) : 0;
  JUG.vx = fx * vF + rx * vR; JUG.vz = fz * vF + rz * vR;
  JUG.h += JUG.yaw * dt;
  JUG.x += JUG.vx * dt; JUG.z += JUG.vz * dt;
  // altura (puentes y rampas)
  const yObj = sup ? sup.y : (Math.hypot(JUG.x - GLO.x, JUG.z - GLO.z) < GLO.r - 8 ? .3 : 0);   // la isla del ovni está más alta que el asfalto
  JUG.y += (yObj - JUG.y) * Math.min(1, dt * 14); JUG.yPiso = JUG.y;
  // paredes del puente elevado
  if (sup && sup.c.elevada && sup.y > .7 && Math.abs(sup.lat) > sup.c.medioAsf - 1) {
    const p = sup.c.en(sup.s, 0, {}); const nx = p.tz * Math.sign(sup.lat), nz = -p.tx * Math.sign(sup.lat); // hacia adentro
    const pen = Math.abs(sup.lat) - (sup.c.medioAsf - 1); JUG.x += nx * pen; JUG.z += nz * pen;
    const vn = JUG.vx * nx + JUG.vz * nz; if (vn < 0) { JUG.vx -= nx * vn; JUG.vz -= nz * vn; JUG.vx *= .9; JUG.vz *= .9; golpe(Math.abs(vn)); }   // sin rebote: se pierde la velocidad contra la pared
  }
  // choques con edificios, postes, árboles, monumentos
  const fx2 = Math.sin(JUG.h), fz2 = -Math.cos(JUG.h);
  for (const o of [1.35, -1.35]) {
    const p = { x: JUG.x + fx2 * o, z: JUG.z + fz2 * o }; const x0 = p.x, z0 = p.z;
    const c = colResuelve(p, 1.02, JUG.y);
    if (c) {
      const vn = JUG.vx * c.nx + JUG.vz * c.nz;
      if (c.o.sube && Math.hypot(JUG.x - GLO.x, JUG.z - GLO.z) < GLO.r - 5.5) { /* ya vas sobre el pasto: para bajar a la calle no hace falta vuelo */ }
      else if (c.o.sube && -vn >= c.o.sube) { // banqueta: con vuelo la brincas (sacudida, pierdes algo de velocidad)
        if (!JUG.brinco || JUG.brinco < performance.now()) { JUG.vx *= .82; JUG.vz *= .82; JUG.y += .45; JUG.brinco = performance.now() + 400; }
      } else if (c.o.tumba && -vn >= c.o.tumba.umbral) { // con suficiente fuerza, lo tiras
        tumbar(c.o, JUG.vx, JUG.vz); JUG.vx *= .72; JUG.vz *= .72; golpe(-vn * .45);
      } else {
        JUG.x += p.x - x0; JUG.z += p.z - z0;
        if (vn < 0) { const k = Math.max(.35, 1 - Math.abs(vn) / 30); JUG.vx = (JUG.vx - c.nx * vn) * k; JUG.vz = (JUG.vz - c.nz * vn) * k; JUG.yaw *= .5; golpe(Math.abs(vn)); }   // choque seco (Jorge: "ni que chocaras con un resorte"): sin rebote, y rozando también frena
      }
    }
  }
  // choques con el tráfico
  if (traficoOn) for (const v of TRAF) {
    if (Math.abs(v.x - JUG.x) > 14 || Math.abs(v.z - JUG.z) > 14 || Math.abs(v.y - JUG.y) > 2) continue;
    const yaw = Math.atan2(-v.hz, v.hx);
    const cajas = v.tipo === 'optibus' ? [{ x: v.x + v.hx * 4.6, z: v.z + v.hz * 4.6, hx: 4.5, hz: 1.3 }, { x: v.x - v.hx * 5, z: v.z - v.hz * 5, hx: 4.5, hz: 1.3 }] : [{ x: v.x, z: v.z, hx: v.largo / 2, hz: v.ancho / 2 }];
    for (const o of cajas) {
      o.c = Math.cos(yaw); o.s = Math.sin(yaw);
      for (const of of [1.35, -1.35]) {
        const p = { x: JUG.x + fx2 * of, z: JUG.z + fz2 * of }; const x0 = p.x, z0 = p.z;
        const c = choqueCaja(p, 1.02, o); if (!c) continue;
        JUG.x += p.x - x0; JUG.z += p.z - z0;
        const rvx = JUG.vx - v.hx * v.v, rvz = JUG.vz - v.hz * v.v; const vn = rvx * c.nx + rvz * c.nz;
        if (vn < 0) {
          if (v.dormido) _despierta(v);   // auto estacionado: deja de ser instancia quieta y se vuelve un auto de verdad ANTES del golpe (Jorge 10-dic)
          JUG.vx -= c.nx * vn * 1.02; JUG.vz -= c.nz * vn * 1.02; JUG.vx *= .92; JUG.vz *= .92; golpe(Math.abs(vn)); poliChoque(v, Math.abs(vn));   // casi sin rebote
          const f = Math.abs(vn); v.salud = Math.max(0, (v.salud ?? 100) - Math.max(0, f - 2.5) * 4.5);
          const umbral = v.poli ? (v.tipo === 'patrulla' ? 16 : 24) : v.tipo === 'optibus' ? 1e9 : v.tipo === 'camion' ? 17 : v.tipo === 'narco' ? 13.5 : ['lujo', 'trabajo'].includes(v.tipo) ? 11.5 : 9;   // camionetas de narcos: más difíciles de volcar (Jorge 10-dic)
          if (!v.volc && f >= umbral) { volcarAuto(v, -c.nx, -c.nz, f); if (v.tipo === 'narco') botinNarco(v); }
          else if (v.volc) { v.volc.vx -= c.nx * f * .3; v.volc.vz -= c.nz * f * .3; }
          else if (v.embiste > 0) { // te avienta para pasar: empujón hacia el lado donde estás
            if (v.narcoAtaque) narcoTePego(v);
            const lx = -v.hz, lz = v.hx, lado = Math.sign((JUG.x - v.x) * lx + (JUG.z - v.z) * lz) || 1;
            JUG.vx += lx * lado * 7 + v.hx * 3; JUG.vz += lz * lado * 7 + v.hz * 3; JUG.yaw += lado * .8; v.v *= .7;
          }
          else { v.golpe = v.salud <= 0 ? 1e9 : 2.5; v.v *= .3; }
        }
      }
    }
  }
  // límites del mapa
  JUG.x = clamp(JUG.x, -1450, oX(7750)); JUG.z = clamp(JUG.z, -1350, oZ(1450));
  // velocidad, marchas y rpm (para el tablero y el sonido)
  // Los choques pueden volver a impulsar el auto.
  if (!enCamino) {
    const factor = factorFueraDelCamino(JUG.vx, JUG.vz, limiteFuera);
    JUG.vx *= factor; JUG.vz *= factor;
  }
  const vF2 = JUG.vx * Math.sin(JUG.h) - JUG.vz * Math.cos(JUG.h);
  JUG.vF = vF2; JUG.kmh = Math.abs(vF2) * 3.6;
  let m = 1; while (m < MARCHAS.length - 1 && JUG.kmh > MARCHAS[m]) m++;
  const S = TRANS.sel;
  if (typeof S === 'number') m = S;
  JUG.marcha = S === 'D' ? 'D' + m : S;
  const lo = MARCHAS[m - 1], hi = MARCHAS[m];
  if (S === 'N') JUG.rpm = 900 + ENT.acel * 5800;
  else if (S === 'R') JUG.rpm = 1000 + JUG.kmh * 90;
  else JUG.rpm = clamp(1000 + clamp((JUG.kmh - (typeof S === 'number' ? 0 : lo)) / (hi - (typeof S === 'number' ? 0 : lo)), 0, 1.05) * 6000 + ENT.acel * 300, 800, 7400);
  // inclinación visual
  const yA = superficie(JUG.x + fx2 * 1.8, JUG.z + fz2 * 1.8, JUG.y), yB = superficie(JUG.x - fx2 * 1.8, JUG.z - fz2 * 1.8, JUG.y);
  const pitch = Math.atan2(((yA ? yA.y : 0) - (yB ? yB.y : 0)), 3.6);
  JUG.pitch += (pitch - JUG.pitch) * Math.min(1, dt * 10);
  JUG.roll += (clamp(-JUG.yaw * vel * .004, -.06, .06) - JUG.roll) * Math.min(1, dt * 6);
  JUG.fx = fx2; JUG.fz = fz2;
  // proyección del jugador sobre los caminos (para que el tráfico frene)
  JUG.proy.clear(); for (const r of caminosCerca(JUG.x, JUG.z)) JUG.proy.set(r.c, r);
}
let ultGolpe = 0;
function golpe(v) {
  if (v < 3.5) return; const t = performance.now();
  // daño gradual: un choque fuerte quita como 12 %, y sólo cuenta una vez por choque (no en cada cuadro)
  const antes = JUG.salud;
  if (t - ultGolpe > 600) JUG.salud = Math.max(0, JUG.salud - Math.min(12, (v - 4) * .45));
  if (antes > 0 && JUG.salud <= 0) aviso('Tu auto está destrozado: sólo avanza despacito. Súbete a la isla del ovni (Héroes de León) para repararlo');
  else if (antes >= 50 && JUG.salud < 50) aviso('Tu auto está muy dañado y echa humo');
  if (t - ultGolpe > 600) { JUG.choques++; ultGolpe = t; sonidoGolpe(Math.min(1, v / 25)); }
  sacude = Math.max(sacude, Math.min(.6, v / 40));
}
function actualizaModelo(dt) {
  const g = JUG.g; g.position.set(JUG.x, JUG.yPiso, JUG.z);
  g.rotation.set(0, 0, 0); g.rotation.order = 'YZX';
  g.rotation.y = Math.atan2(-JUG.fz, JUG.fx); g.rotation.z = JUG.pitch; g.rotation.x = JUG.roll;
  JUG.giroRueda -= (JUG.vF || 0) / .36 * dt;
  for (const r of JUG.ruedas) { r.giro.rotation.z = JUG.giroRueda; r.w.rotation.y = r.del ? -volante.angulo : 0; }
  if (JUG.matCuerpo) JUG.matCuerpo.color.setScalar(.5 + .5 * JUG.salud / 100);
  if (!pausa) humoDe(JUG, JUG.x + JUG.fx * AUTO.humo, JUG.yPiso + 1, JUG.z + JUG.fz * AUTO.humo, dt);
  JUG.calavera.material.color.setHex(ENT.freno > .1 || ENT.mano ? 0xff2020 : TRANS.sel === 'R' ? 0xffffff : CICLO.luces ? 0xc01818 : 0x701010);
}

// ---------- Cámara ----------
const CAMV = { yaw: 0, listo: false, mx: 0, my: 0, pos: new THREE.Vector3(), mira: new THREE.Vector3() };
function camara(dt) {
  if (window.__camFija) { const f = window.__camFija; camera.position.set(f[0], f[1], f[2]); camera.lookAt(f[3], f[4], f[5]); for (const o of window.__cieloObjs) o.position.set(camera.position.x, 0, camera.position.z); return; }
  // giro de cámara con el stick derecho MÁS SUAVE (Jorge 10-dic: para apreciar la vista): curva (poco stick = giro finito) y seguimiento lento
  const curva = v => Math.sign(v) * Math.pow(Math.abs(v), 1.7);
  CAMV.mx += (curva(ENT.mx) * 2.6 - CAMV.mx) * Math.min(1, dt * 2); CAMV.my += ((ENT.atras ? 0 : curva(ENT.my)) * .6 - CAMV.my) * Math.min(1, dt * 2);
  // la cámara sigue la dirección del auto con un poco de retraso
  let dh = JUG.h - CAMV.yaw; while (dh > Math.PI) dh -= Math.PI * 2; while (dh < -Math.PI) dh += Math.PI * 2;
  CAMV.yaw += dh * Math.min(1, dt * (CAM_MODO === 2 ? 30 : 5.5));
  let yaw = CAMV.yaw + CAMV.mx + (ENT.atras ? Math.PI : 0);
  const fx = Math.sin(yaw), fz = -Math.cos(yaw);
  const v = clamp(JUG.kmh / 250, 0, 1);
  let pos, mira;
  if (CAM_MODO === 2) {
    pos = new THREE.Vector3(JUG.x + JUG.fx * .2, JUG.yPiso + 1.05, JUG.z + JUG.fz * .2);
    mira = new THREE.Vector3(pos.x + fx * 20, pos.y - .6 - CAMV.my * 10, pos.z + fz * 20);
  } else {
    const dist = (CAM_MODO === 0 ? 6.4 : 11.5) + v * 1.6, alto = (CAM_MODO === 0 ? 2.1 : 4.3) + CAMV.my * 4;
    pos = new THREE.Vector3(JUG.x - fx * dist, JUG.yPiso + alto, JUG.z - fz * dist);
    mira = new THREE.Vector3(JUG.x + fx * 4, JUG.yPiso + 1.1, JUG.z + fz * 4);
    // que no se meta en edificios: acercar si hay choque
    const p = { x: pos.x, z: pos.z }; if (colResuelve(p, .5, 0)) { pos.x = lerp(pos.x, JUG.x, .5); pos.z = lerp(pos.z, JUG.z, .5); }
  }
  if (!CAMV.listo) { CAMV.pos.copy(pos); CAMV.listo = true; }
  CAMV.pos.lerp(pos, Math.min(1, dt * (CAM_MODO === 2 ? 40 : 12)));
  camera.position.copy(CAMV.pos);
  if (sacude > 0) { camera.position.x += (Math.random() - .5) * sacude; camera.position.y += (Math.random() - .5) * sacude; sacude = Math.max(0, sacude - dt * 1.5); }
  camera.lookAt(mira);
  const fov = 64 + v * 14; if (Math.abs(camera.fov - fov) > .1) { camera.fov = fov; camera.updateProjectionMatrix(); }
  JUG.g.visible = CAM_MODO !== 2 || ENT.atras || Math.abs(CAMV.mx) > 1;
  for (const o of window.__cieloObjs) o.position.set(camera.position.x, 0, camera.position.z);
}

// ---------- HUD ----------
const MINI = { zoom: 1, fps: false };
const ZONA = { actual: null, t: 0 };
let avisoT = 0;
function aviso(txt) { const a = $('#aviso'); a.textContent = txt; a.style.opacity = 1; avisoT = 2.2; }
function hud(dt) {
  if (mapaGrandeAbierto()) {
    if (TECLAS.has('ArrowLeft') || TECLAS.has('ArrowRight') || TECLAS.has('ArrowUp') || TECLAS.has('ArrowDown')) mueveMapa((TECLAS.has('ArrowRight') ? 1 : 0) - (TECLAS.has('ArrowLeft') ? 1 : 0), (TECLAS.has('ArrowDown') ? 1 : 0) - (TECLAS.has('ArrowUp') ? 1 : 0));
    if (GRANDE.mov || (GRANDE.t -= dt) <= 0) { GRANDE.t = .5; GRANDE.mov = false; dibujaMapaGrande(); }
  }
  // velocímetro
  const c = $('#velo'), x = c.getContext('2d'), W = c.width, H = c.height, cx = W / 2, cy = H / 2;
  x.clearRect(0, 0, W, H);
  x.fillStyle = 'rgba(0,0,0,.55)'; x.beginPath(); x.arc(cx, cy, 92, 0, 7); x.fill();
  const a0 = Math.PI * .75, a1 = Math.PI * 2.25, kmMax = AUTO.kmMax;
  x.lineWidth = 8; x.strokeStyle = 'rgba(255,255,255,.18)'; x.beginPath(); x.arc(cx, cy, 78, a0, a1); x.stroke();
  const fr = clamp(JUG.kmh / kmMax, 0, 1); x.strokeStyle = fr > .75 ? '#ff4d4d' : '#3ee07f'; x.beginPath(); x.arc(cx, cy, 78, a0, a0 + (a1 - a0) * fr); x.stroke();
  x.fillStyle = '#ddd'; x.font = '11px Arial'; x.textAlign = 'center';
  for (let k = 0; k <= kmMax; k += kmMax > 300 ? 60 : 40) { const a = a0 + (a1 - a0) * k / kmMax; x.fillText(k, cx + Math.cos(a) * 60, cy + Math.sin(a) * 60 + 4); }
  const rp = clamp((JUG.rpm - 800) / 6200, 0, 1); x.lineWidth = 4; x.strokeStyle = '#ffd166'; x.beginPath(); x.arc(cx, cy, 88, a0, a0 + (a1 - a0) * rp); x.stroke();
  x.fillStyle = '#fff'; x.font = 'bold 40px Segoe UI, Arial'; x.fillText(Math.round(JUG.kmh), cx, cy + 12);
  x.font = '13px Arial'; x.fillText('km/h', cx, cy + 30); x.font = 'bold 18px Arial'; x.fillStyle = '#ffd166'; x.fillText(JUG.marcha, cx, cy + 58);
  // calle actual
  const nom = JUG.sup ? (JUG.sup.c.nombreEn ? JUG.sup.c.nombreEn(JUG.x, JUG.z, JUG.sup.s) : JUG.sup.c.nombre) : JUG.banqueta || 'Fuera del camino';
  const ce = $('#calle'); if (ce.textContent !== nom) ce.textContent = nom;
  // zona
  let zn = null, best = 1e9;
  for (const z of ZONAS) { const d = Math.hypot(z.x - JUG.x, z.z - JUG.z); if (d < z.r && d / z.r < best) { best = d / z.r; zn = z; } }
  if (zn && zn !== ZONA.actual) { const e = $('#zona'); e.innerHTML = zn.n + '<small>' + zn.sub + '</small>'; e.style.opacity = 1; ZONA.t = 3.5; }
  if (zn) ZONA.actual = zn; else if (ZONA.actual && Math.hypot(ZONA.actual.x - JUG.x, ZONA.actual.z - JUG.z) > ZONA.actual.r * 1.3) ZONA.actual = null;
  if (ZONA.t > 0) { ZONA.t -= dt; if (ZONA.t <= 0) $('#zona').style.opacity = 0; }
  if (avisoT > 0) { avisoT -= dt; if (avisoT <= 0) $('#aviso').style.opacity = 0; }
  // info
  FPS.n++; FPS.t += dt; if (FPS.t > .5) { FPS.v = Math.round(FPS.n / FPS.t); FPS.n = 0; FPS.t = 0; }
  $('#info').innerHTML = `Cámara: ${CAM_NOMBRES[CAM_MODO]}${vistaR3 ? " · R3: Vista" : ""} · Transmisión: ${TRANS.modo === 'auto' ? 'automática' : 'manual'} · Choques: ${JUG.choques} · Auto: <b style="color:${JUG.salud > 60 ? '#9ff5c0' : JUG.salud > 30 ? '#ffd166' : '#ff7070'}">${Math.round(JUG.salud)}%</b>${TRANS.crucero > 0 ? ' · <b style="color:#8ecae6">Acelerador fijo ' + Math.round(TRANS.crucero * 100) + '%</b>' : ''}${TRANS.danios ? ' · <b style="color:#ff7070">Daños transmisión: ' + TRANS.danios + '</b>' : ''}${MINI.fps ? ' · ' + FPS.v + ' FPS' : ''}${TRANS.sel === 'N' ? '<br><b style="color:#ffd166">Estás en N (neutral): pulsa RB para meter ' + (TRANS.modo === 'auto' ? 'D' : '1ª') + '</b>' : ''}`;
  minimapa();
}
const FPS = { n: 0, t: 0, v: 0 };
function minimapa() {
  const c = $('#mapa'), x = c.getContext('2d'), W = c.width, s = MAPA.esc * MINI.zoom * 2.2;
  x.save(); x.clearRect(0, 0, W, W); x.beginPath(); x.arc(W / 2, W / 2, W / 2, 0, 7); x.clip();
  x.fillStyle = '#56603f'; x.fillRect(0, 0, W, W);
  x.translate(W / 2, W / 2); x.rotate(-JUG.h); x.scale(s / MAPA.esc, s / MAPA.esc);
  const [px, pz] = MAPA.P(JUG.x, JUG.z); x.translate(-px, -pz);
  x.drawImage(MAPA.base, 0, 0);
  if (traficoOn) { x.fillStyle = '#ff6b6b'; for (const v of TRAF) { if (v.activo === false || Math.abs(v.x - JUG.x) > 400 || Math.abs(v.z - JUG.z) > 400) continue; const [a, b] = MAPA.P(v.x, v.z); x.fillRect(a - 1, b - 1, 2.4, 2.4); } }
  x.restore();
  x.font = 'bold 10px Arial'; x.textAlign = 'center'; x.lineWidth = 3; x.strokeStyle = 'rgba(0,0,0,.8)'; x.fillStyle = '#fff';
  const cs = Math.cos(-JUG.h), sn = Math.sin(-JUG.h);
  for (const zn of ZONAS) { const X = (zn.x - JUG.x) * s, Y = (zn.z - JUG.z) * s; const a = W / 2 + X * cs - Y * sn, b = W / 2 + X * sn + Y * cs; if (Math.hypot(a - W / 2, b - W / 2) > W / 2 - 14) continue; x.strokeText(zn.n, a, b); x.fillText(zn.n, a, b); }
  marcasMini(x, W, s, cs, sn);
  x.fillStyle = '#3ee07f'; x.strokeStyle = '#000'; x.lineWidth = 1.5; x.beginPath(); x.moveTo(W / 2, W / 2 - 9); x.lineTo(W / 2 + 6, W / 2 + 7); x.lineTo(W / 2, W / 2 + 3); x.lineTo(W / 2 - 6, W / 2 + 7); x.closePath(); x.fill(); x.stroke();
  x.fillStyle = '#fff'; x.font = 'bold 13px Arial'; x.textAlign = 'center'; const nA = -JUG.h; x.fillText('N', W / 2 + Math.sin(nA) * (W / 2 - 12), W / 2 - Math.cos(nA) * (W / 2 - 12) + 4);
}
const GRANDE = { zoom: 1, t: 0, px: null, pz: null };
function mapaGrandeAbierto() { return !$('#mapaGrande').classList.contains('hide'); }
function zoomMapaGrande(f) { GRANDE.zoom = clamp(GRANDE.zoom * f, 1, 12); dibujaMapaGrande(); }
// abrir el mapa pone el juego en pausa, igual que Start (Jorge 10-dic); se cierra con Back, M, B, Start o Esc
function toggleMapa() {
  const c = $('#mapaGrande');
  if (mapaGrandeAbierto()) { c.classList.add('hide'); if (!menuActivo) pausa = false; return; }
  if (pausa || !enJuego) return;
  c.classList.remove('hide'); pausa = true; GRANDE.px = GRANDE.pz = null;
  dibujaMapaGrande();
}
// con el mapa abierto: stick derecho (o flechas) recorre el mapa; cruceta ← aleja, → acerca
function mapaPad(nuevo, mx, my) {
  if (nuevo(8) || nuevo(9) || nuevo(1)) { toggleMapa(); return; }
  if (nuevo(15)) zoomMapaGrande(1.5);
  if (nuevo(14)) zoomMapaGrande(1 / 1.5);
  mueveMapa(mx, my);
}
function mueveMapa(mx, my) {
  if (!mx && !my) return;
  const c = $('#mapaGrande'), k = Math.min(c.width / MAPA.base.width, c.height / MAPA.base.height) * GRANDE.zoom;
  if (GRANDE.px === null) { const [a, b] = MAPA.P(JUG.x, JUG.z); GRANDE.px = a; GRANDE.pz = b; }
  const v = 14 / k;   // ~840 px de pantalla por segundo con el stick a fondo
  GRANDE.px = clamp(GRANDE.px + mx * v, 0, MAPA.base.width); GRANDE.pz = clamp(GRANDE.pz + my * v, 0, MAPA.base.height);
  GRANDE.mov = true;
}
function dibujaMapaGrande() {
  const c = $('#mapaGrande'); c.width = c.clientWidth; c.height = c.clientHeight; const x = c.getContext('2d');
  const k0 = Math.min(c.width / MAPA.base.width, c.height / MAPA.base.height), k = k0 * GRANDE.zoom;
  x.fillStyle = '#1d281d'; x.fillRect(0, 0, c.width, c.height);
  const [pa, pb] = MAPA.P(JUG.x, JUG.z), ca = GRANDE.px ?? pa, cb = GRANDE.pz ?? pb;
  // sin zoom: todo el mapa centrado; con zoom: centrado en ti (sin salirse de la orilla del mapa)
  const cen = (W, L, p) => L * k <= W ? (W - L * k) / 2 : clamp(W / 2 - p * k, W - L * k, 0);
  const ox = cen(c.width, MAPA.base.width, ca), oy = cen(c.height, MAPA.base.height, cb);
  x.drawImage(MAPA.base, ox, oy, MAPA.base.width * k, MAPA.base.height * k);
  x.font = 'bold ' + Math.round(13 + Math.min(5, GRANDE.zoom)) + 'px Arial'; x.textAlign = 'center'; x.lineWidth = 3; x.strokeStyle = '#000';
  for (const zn of ZONAS) { const [a, b] = MAPA.P(zn.x, zn.z); x.fillStyle = '#fff'; x.strokeText(zn.n, ox + a * k, oy + b * k); x.fillText(zn.n, ox + a * k, oy + b * k); }
  x.textAlign = 'left';
  marcasGrande(x, ox, oy, k);
  x.fillStyle = '#ff3b3b'; x.beginPath(); x.arc(ox + pa * k, oy + pb * k, 7, 0, 7); x.fill(); x.strokeStyle = '#fff'; x.lineWidth = 2; x.stroke();
  x.fillStyle = 'rgba(0,0,0,.55)'; x.fillRect(8, 8, 860, 50);
  x.fillStyle = '#fff'; x.font = 'bold 16px Arial'; x.fillText('Mapa de León · JUEGO EN PAUSA (Back, B o M para cerrar) — el punto rojo eres tú', 16, 26);
  x.font = '14px Arial'; x.fillText('Stick derecho o flechas: recorrer · Cruceta ← aleja, → acerca, o − / + (zoom ×' + GRANDE.zoom.toFixed(1) + ')  ·  🟢 paquete 1 guacamaya  🟣 ilícito 3  🔵 pasaje 2 cebadinas', 16, 48);
}

// ---------- Sonido (motor, claxon, golpes, llantas) ----------
let AC = null, MOTOR = null;
function despiertaAudio() {
  if (!AC) {
    try {
      AC = new (window.AudioContext || window.webkitAudioContext)();
      const g = AC.createGain(); g.gain.value = 0; g.connect(AC.destination);
      const f = AC.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 900; f.connect(g);
      const o1 = AC.createOscillator(); o1.type = 'sawtooth'; o1.connect(f); o1.start();
      const o2 = AC.createOscillator(); o2.type = 'square'; const g2 = AC.createGain(); g2.gain.value = .35; o2.connect(g2); g2.connect(f); o2.start();
      const cg = AC.createGain(); cg.gain.value = 0; cg.connect(AC.destination);
      const h1 = AC.createOscillator(); h1.type = 'square'; h1.frequency.value = 370; h1.connect(cg); h1.start();
      const h2 = AC.createOscillator(); h2.type = 'square'; h2.frequency.value = 466; h2.connect(cg); h2.start();
      // ruido para derrapes
      const nb = AC.createBuffer(1, AC.sampleRate, AC.sampleRate), d = nb.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      const ns = AC.createBufferSource(); ns.buffer = nb; ns.loop = true; const bp = AC.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 1800; bp.Q.value = 3; const ng = AC.createGain(); ng.gain.value = 0; ns.connect(bp); bp.connect(ng); ng.connect(AC.destination); ns.start();
      MOTOR = { g, f, o1, o2, cg, ng, nb };
    } catch (e) { AC = null; }
  }
  if (AC && AC.state === 'suspended') AC.resume();
}
function sonido() {
  if (!MOTOR) return; const t = AC.currentTime, on = sonidoOn && !pausa ? 1 : 0;
  const fr = JUG.rpm / 60 * 2.2;
  MOTOR.o1.frequency.setTargetAtTime(fr, t, .05); MOTOR.o2.frequency.setTargetAtTime(fr / 2, t, .05);
  MOTOR.f.frequency.setTargetAtTime(500 + ENT.acel * 1600 + JUG.kmh * 2, t, .08);
  MOTOR.g.gain.setTargetAtTime(on * (.035 + ENT.acel * .055), t, .08);
  MOTOR.cg.gain.setTargetAtTime(on * (ENT.claxon ? .07 : 0), t, .02);
  MOTOR.ng.gain.setTargetAtTime(on * ((JUG.derrape || 0) * .12 + (ENT.mano && JUG.kmh > 20 ? .06 : 0)), t, .05);
}
// pitazo de otro auto: fuerte = 0 normal (dos toquecitos), 1 fuerte y largo, 2 camión (grave)
function pitazo(x, z, fuerte = 0) {
  if (!AC || !sonidoOn || pausa) return;
  const d = Math.hypot(x - JUG.x, z - JUG.z), vol = Math.max(0, 1 - d / 120) * (fuerte === 1 ? .16 : .09); if (vol <= .003) return;
  const t0 = AC.currentTime, g = AC.createGain(); g.gain.value = 0; g.connect(AC.destination);
  const base = fuerte === 2 ? 196 : 330 + Math.random() * 90;
  for (const k of [1, 1.26]) { const o = AC.createOscillator(); o.type = 'square'; o.frequency.value = base * k; o.connect(g); o.start(t0); o.stop(t0 + 1.6); }
  const toques = fuerte === 1 ? [[0, 1.2]] : fuerte === 2 ? [[0, .7]] : [[0, .18], [.28, .5]];
  for (const [a, b] of toques) { g.gain.setValueAtTime(vol, t0 + a); g.gain.setValueAtTime(0, t0 + b); }
}
function sonidoGolpe(f) {
  if (!AC || !sonidoOn) return; const s = AC.createBufferSource(); s.buffer = MOTOR.nb; const g = AC.createGain(); const lp = AC.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 600;
  g.gain.setValueAtTime(.4 * f + .1, AC.currentTime); g.gain.exponentialRampToValueAtTime(.001, AC.currentTime + .45); s.connect(lp); lp.connect(g); g.connect(AC.destination); s.start(); s.stop(AC.currentTime + .5);
}

// ============================================================
//  ARRANQUE
// ============================================================
function construyeTodo() {
  defineMapa(); rgIndexa();
  centro(); calzadaArco(); lopezMateos(); canaveral();
  construyeCaminos(); detectaCruces(); creaCarriles(); construyeSemaforos();
  construyeSuelo(); construyeEdificios(); sembrar(); construyeArboles();
  scene.add(DEC.vc.mallas(MAT_VC, 'decoracion')); scene.add(DEC.vc2.mallas(MAT_VC2, 'decoracion2'));
  dibujaMapaBase(); creaGuias();
  creaJugador(); irA('centro');
  creaTrafico();
  creaNoche();
  // compilar sombreadores antes de empezar
  renderer.compile(scene, camera);
}
let tPrev = performance.now(), tJuego = 0;
function cuadro() {
  requestAnimationFrame(cuadro);
  const now = performance.now(); const dt = Math.min(.05, (now - tPrev) / 1000); tPrev = now;
  leeEntrada();
  if (!pausa) {
    tJuego += dt;
    // pasos pequeños para que la física sea estable aunque baje el FPS
    const n = Math.ceil(dt / .02); for (let i = 0; i < n; i++) fisica(dt / n);
    actualizaTrafico(dt, tJuego); tickReacciones(dt);
    for (const f of [...ANIMA]) f(dt, tJuego);
    actualizaVolcados(dt); humoTrafico(dt);
    actualizaFocos(tJuego);
  }
  actualizaModelo(dt); camara(dt); HUMO.actualiza(pausa ? 0 : dt); camera.updateMatrixWorld(); cullLosas();
  if (enJuego) hud(dt);
  sonido();
  actualizaNoche(dt, enJuego && !pausa);
  actualizaImpostores(camera); actualizaGuias(camera);
  renderer.render(scene, camera);
}
setTimeout(() => {
  try { construyeTodo(); }
  catch (e) { $('#cargando').textContent = 'Error al construir: ' + e.message; console.error(e); throw e; }
  $('#cargando').classList.add('hide');
  $('#calInfo').textContent = CAL === 'ligera' ? 'Ligera' : 'Normal';
  actualizaTextosPausa(); abreMenu($('#inicio'));
  cuadro();
}, 30);

// para pruebas automáticas
window.__j = { JUG, TRANS, VOLCADOS, volcarAuto, alternaCrucero, irA, TECLAS, superficie, CAMINOS, CRUCES, TRAF, ZONAS, LUGARES, cam: m => { CAM_MODO = m; }, empezar: (k = 'centro') => { irA(k); enJuego = true; $('#hud').classList.remove('hide'); $('#inicio').classList.add('hide'); $('#pausa').classList.add('hide'); menuActivo = null; pausa = false; }, ENT, tp: (x, z, h = 0) => { JUG.x = x; JUG.z = z; JUG.h = h; JUG.vx = JUG.vz = 0; CAMV.yaw = h; CAMV.listo = false; const s = superficie(x, z, 30); JUG.y = s ? s.y : 0; }, scene, renderer, camera };
