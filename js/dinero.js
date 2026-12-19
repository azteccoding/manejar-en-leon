// =====================================================================
// Dinero de León: guacamayas y cebadinas (Jorge 10-dic)
//  · Guacamaya = torta de chicharrón de harina con chile, tomate y aguacate (🥪).  Cebadina = bebida de frutos rojos con bicarbonato (🥤) = 2 guacamayas.
//  · Encargos: luz VERDE (paquete o mensaje de A a B) = 1 guacamaya; luz MORADA (material ilícito, más lejos) = 3 guacamayas,
//    pero si una patrulla te ve recogiendo o entregando → delito.
//  · Pasaje: esperas 2 horas (del reloj del juego) en la Central de Autobuses y llevas a los pasajeros a un lugar al azar = 2 cebadinas.
//  · Precios: pintura 1, carrocería 1, transmisión 2.  Después de las 8 pm al doble; con infracción, delito o delito grave al triple.
// =====================================================================
const DIN = { aceptar: false, guac: 2, ceb: 0, deuda: 0, ofertas: [], trabajo: null, espera: 0, tTxt: 0, avisoOvni: false, avisoExp: false };
const PRECIO = { pintura: 1, carroceria: 1, transmision: 2 };
const COLOR_ENCARGO = { verde: 0x39ff6a, morada: 0xc04dff, reto: 0xffa020, pasaje: 0x3fd7ff };

function precio(base) {
  const h = CICLO.hora, noche = h >= 20 || h < 6;
  return base * (noche ? 2 : 1) * (POLI.nivel > 0 ? 3 : 1);
}
function txtDinero(n) { return n + (n === 1 ? ' guacamaya' : ' guacamayas'); }
function saldo() { return DIN.guac + 2 * DIN.ceb; }
function txtCebadinas(n) { return n + (n === 1 ? ' cebadina' : ' cebadinas'); }
function paga(n) {
  if (saldo() < n) return false;
  // Usa una cebadina por par. Si falta la última guacamaya, devuelve el cambio.
  const pares = Math.min(DIN.ceb, Math.floor(n / 2));
  const resto = n - 2 * pares;
  const cambio = resto > DIN.guac ? 1 : 0;
  DIN.ceb -= pares + cambio;
  DIN.guac += 2 * cambio - resto;
  const pago = [];
  if (pares + cambio) pago.push(txtCebadinas(pares + cambio));
  if (resto && !cambio) pago.push(txtDinero(resto));
  DIN.ultimoPago = pago.join(' y ') + (cambio ? ' con 1 guacamaya de cambio' : '');
  pintaCartera(true); return true;
}
function cobra(g, c) {   // lo que ganas paga primero tu deuda (en guacamayas)
  g = g || 0; c = c || 0;
  while (DIN.deuda > 0 && (g > 0 || c > 0)) { if (g > 0) { g--; DIN.deuda--; } else { c--; if (DIN.deuda >= 2) DIN.deuda -= 2; else { DIN.deuda = 0; g++; } } }
  DIN.guac += g; DIN.ceb += c; pintaCartera(true);
}
// ---------- castigos de la policía (Jorge 10-dic) ----------
//  infracción: 4 guacamayas (o 2 cebadinas); si no te alcanza, te quitan lo que traes y quedas a deber el resto
function cobraMulta() {
  const n = 4;
  if (paga(n)) return '📝 Te infraccionaron: pagaste ' + DIN.ultimoPago;
  const falta = n - saldo(); DIN.guac = 0; DIN.ceb = 0; DIN.deuda += falta; pintaCartera(true);
  return '📝 Te infraccionaron: te quitaron lo que traías y quedas a deber ' + txtDinero(falta);
}
//  delito: te arrestan, apareces en la Fiscalía sin nada y debiendo 2 cebadinas
function arresto() {
  DIN.guac = 0; DIN.ceb = 0; DIN.deuda += 4; pintaCartera(true);
  if (DIN.trabajo) { quitaHaz(DIN.trabajo.g); DIN.trabajo = null; }
  DIN.espera = 0;
  if (FISCALIA.c) {
    const lado = FISCALIA.lado, car = FISCALIA.c.pf.carriles.filter(q => q[0] * lado > 0 && !q[2]).sort((a, b) => Math.abs(b[0]) - Math.abs(a[0]))[0] || FISCALIA.c.pf.carriles[0];
    colocaEn(FISCALIA.c, FISCALIA.s, car[0], car[1]); TRANS.sel = 'N'; TRANS.crucero = 0;
  }
  for (const v of POLI.patrullas) if (v.poli.estado === 'ronda' && Math.hypot(v.x - JUG.x, v.z - JUG.z) < 120) poliRespawn(v);   // que no te caigan encima al salir
  aviso('🚔 ¡Te arrestaron por delito! Sales de la Fiscalía sin nada y debiendo 2 cebadinas');
}
//  delito grave: si te atrapan te disparan y se acaba el juego
function finPorDisparos() {
  if (DIN.muerto) return; DIN.muerto = true; JUG.vx = JUG.vz = 0; TRANS.crucero = 0;
  if (AC) { for (let k = 0; k < 7; k++) { const t0 = AC.currentTime + .15 + k * (.12 + Math.random() * .18), n = AC.sampleRate * .18 | 0, bf = AC.createBuffer(1, n, AC.sampleRate), d = bf.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.exp(-i / (n * .12));
    const src = AC.createBufferSource(), gg = AC.createGain(); src.buffer = bf; gg.gain.value = .9; src.connect(gg); gg.connect(AC.destination); src.start(t0); } }
  const e = document.createElement('div'); e.id = 'finJuego';
  e.style.cssText = 'position:fixed;inset:0;z-index:50;background:rgba(120,0,0,0);display:flex;flex-direction:column;align-items:center;justify-content:center;color:#fff;font-family:Arial,sans-serif;text-align:center;transition:background 1.6s';
  e.innerHTML = '<div style="font-size:64px;font-weight:900;letter-spacing:3px;text-shadow:0 4px 18px #000">FIN DEL JUEGO</div><div style="font-size:24px;margin-top:12px;text-shadow:0 2px 8px #000">Te atraparon por delito grave y la policía abrió fuego.</div><div style="font-size:18px;margin-top:26px;opacity:.9">Presiona A, Start o Enter para volver a empezar</div>';
  document.body.appendChild(e); requestAnimationFrame(() => { e.style.background = 'rgba(110,0,0,.82)'; });
  setTimeout(() => { pausa = true; const listo = () => { const p = leePad(); if ((p && p.buttons.some((b, i) => (i === 0 || i === 9) && b && b.pressed)) || DIN.enter) location.reload(); else requestAnimationFrame(listo); };
    addEventListener('keydown', ev => { if (ev.code === 'Enter' || ev.code === 'Space') DIN.enter = true; }); requestAnimationFrame(listo); }, 1500);
}

// ---------- letrero de la cartera y del encargo ----------
function pintaCartera(brilla) {
  let e = document.getElementById('cartera');
  if (!e) {
    e = document.createElement('div'); e.id = 'cartera';
    e.style.cssText = 'position:absolute;right:18px;top:58px;background:rgba(0,0,0,.45);padding:4px 12px;border-radius:6px;font-size:18px;font-weight:700;text-shadow:0 1px 3px #000;transition:transform .25s';
    $('#hud').appendChild(e);
  }
  e.innerHTML = `🥪 ${DIN.guac} <small style="font-weight:500;opacity:.8">guacamayas</small> &nbsp; 🥤 ${DIN.ceb} <small style="font-weight:500;opacity:.8">cebadinas</small>`;
  if (DIN.deuda > 0) e.innerHTML += ` &nbsp; <span style="color:#ff7b7b">debes ${txtDinero(DIN.deuda)}</span>`;
  if (brilla) { e.style.transform = 'scale(1.25)'; setTimeout(() => { e.style.transform = ''; }, 300); }
}
function pintaEncargo(txt) {
  let e = document.getElementById('encargo');
  if (!e) {
    e = document.createElement('div'); e.id = 'encargo';
    e.style.cssText = 'position:absolute;right:18px;top:96px;max-width:330px;background:rgba(0,0,0,.5);padding:6px 12px;border-radius:6px;font-size:15px;line-height:1.35;text-shadow:0 1px 3px #000;text-align:right';
    $('#hud').appendChild(e);
  }
  if (e._t !== txt) { e._t = txt; e.innerHTML = txt; e.style.display = txt ? 'block' : 'none'; }
}

// ---------- columnas de luz (como en GTA), de 18 m: a la altura de los edificios, no más (Jorge 10-dic) ----------
const _GEO_HAZ = { ext: new THREE.CylinderGeometry(2.6, 2.6, 18, 20, 1, true), int: new THREE.CylinderGeometry(.7, .7, 18, 10, 1, true), aro: new THREE.RingGeometry(3.6, 5.2, 32) };
function hazDeLuz(color) {
  const g = new THREE.Group();
  const m = o => new THREE.MeshBasicMaterial(Object.assign({ color, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, side: THREE.DoubleSide }, o));
  const ext = new THREE.Mesh(_GEO_HAZ.ext, m({ opacity: .22 })); ext.position.y = 9; g.add(ext);
  const int = new THREE.Mesh(_GEO_HAZ.int, m({ opacity: .55 })); int.position.y = 9; g.add(int);
  const aro = new THREE.Mesh(_GEO_HAZ.aro, m({ opacity: .7 })); aro.rotation.x = -Math.PI / 2; aro.position.y = .25; g.add(aro);
  g.userData.mats = [ext.material, int.material, aro.material]; g.renderOrder = 20;
  scene.add(g); return g;
}
function quitaHaz(g) { if (g) scene.remove(g); }

// ---------- puntos al azar a la orilla de calles reales (en el asfalto, para no subirte a la banqueta) ----------
let _calles = null;
function _puntoCalle(x0, z0, dMin, dMax) {
  if (!_calles) _calles = [...new Set(CARRILES.filter(l => !l.bus).map(l => l.c))].filter(c => !c.elevada && !c.central && !c.cerrado && c.L > 80 && !/Acceso|Estacionamiento|Retorno/.test(c.nombre));
  for (let k = 0; k < 400; k++) {
    const c = _calles[Math.random() * _calles.length | 0], s = 20 + Math.random() * (c.L - 40), lado = Math.random() < .5 ? -1 : 1;
    const p = c.en(s, lado * Math.max(1.5, c.medioAsf - 1.8)), d = Math.hypot(p.x - x0, p.z - z0);
    if (d < dMin || d > dMax) continue;
    if (Math.hypot(p.x - GLO.x, p.z - GLO.z) < GLO.r + 20) continue;
    return { x: p.x, z: p.z, y: p.y, calle: c.nombre };
  }
  return null;
}
const QUE_VERDE = ['un paquete', 'un sobre con papeles', 'una caja de zapatos', 'un mensaje', 'un pastel', 'unas llaves', 'un ramo de flores', 'una cobija de San Miguel'];
const QUE_MORADA = ['una maleta que nadie quiere abrir', 'un paquete envuelto en cinta canela', 'una mochila pesada', 'unas cajas sin etiqueta'];
function _nuevaOferta(tipo) {
  const ilic = tipo === 'morada';
  const A = _puntoCalle(JUG.x, JUG.z, 150, 1e6); if (!A) return null;   // en cualquier parte de la ciudad
  const B = _puntoCalle(A.x, A.z, ilic ? 2500 : 600, ilic ? 6500 : 2000) || _puntoCalle(A.x, A.z, ilic ? 1500 : 400, 9000); if (!B) return null;
  const lista = ilic ? QUE_MORADA : QUE_VERDE;
  return { tipo, A, B, que: lista[Math.random() * lista.length | 0], paga: ilic ? 3 : 1, g: hazDeLuz(COLOR_ENCARGO[tipo]) };
}
function _colocaHaz(o, p) { o.g.position.set(p.x, p.y || 0, p.z); }

// ---------- cada cuadro ----------
function _testigoDin() { return typeof _testigo === 'function' ? _testigo(JUG.x, JUG.z, 120) : null; }
function _teVieron(que) {
  const t = _testigoDin(); if (!t) return;
  if (POLI.nivel === 0) { POLI.testigo = t; POLI.tPersec = 0; POLI.tSinVer = 0; POLI.tVisto = 0; persigue(t); }
  subeNivel(2, 'la patrulla ' + t.poli.unidad + ' te vio ' + que);
}
function _lejos(p) { const d = Math.hypot(p.x - JUG.x, p.z - JUG.z); return d < 1000 ? Math.round(d / 10) * 10 + ' m' : (d / 1000).toFixed(1) + ' km'; }
function _llego(p, r = 9) { return Math.hypot(p.x - JUG.x, p.z - JUG.z) < r && JUG.kmh < 18; }

function agregaRetos() {
  const lm = LUGARES.altacia.c;
  const [fx, fz] = TRAZO.lugares.fundadores.c;
  const puente = zEnCamino(lm, oX(5190) - 48); // tablero de puertaMilenio
  const rutas = [
    ['Fuente de los Leones', { x: fx + 13, z: fz, y: .2 },
      'Puente del Milenio', lm.en(puente.s, 10.75, {}), 179, 2],
    ['Templo Expiatorio', LUGARES.expiatorio.c.en(EXP.s, 2.25, {}),
      'Central de Autobuses', caminoPorNombre('Central de Autobuses').en(52, 0, {}), 109],
    ['Ovni', { x: GLO.x, z: GLO.z + GLO.r },
      'Altacia', lm.en(frenteA(lm, [5223, 3746], 0).s, -10.75, {}), 140]
  ];
  for (const [inicio, A, destino, B, segundos, premio = 1] of rutas) {
    const o = { tipo: 'reto', A, B, inicio, destino, segundos, premio, g: hazDeLuz(COLOR_ENCARGO.reto) };
    _colocaHaz(o, A);
    DIN.ofertas.push(o);
  }
}
function terminaReto(mensaje) {
  quitaHaz(DIN.trabajo.g);
  DIN.trabajo = null;
  DIN.tTxt = 0;
  pintaEncargo('');
  aviso(mensaje);
}
function actualizaReto(o, dt) {
  o.segundos -= dt;
  if (o.segundos < 0) return terminaReto('Se acabó el tiempo. Regresa a ' + o.inicio + ' para reintentar');
  if (Math.hypot(JUG.x - o.B.x, JUG.z - o.B.z) <= 20) {
    cobra(0, o.premio);
    return terminaReto('🏁 ¡Llegaste a ' + o.destino + '! +' + txtCebadinas(o.premio) + ' 🥤');
  }
  pintaEncargo('🏁 ' + o.destino + ' · <b>' + Math.ceil(o.segundos) + ' s</b><br>' + _lejos(o.B) + ' · Cruza la luz naranja · ' + o.premio + ' 🥤');
}

function actualizaDinero(dt, t) {
  const aceptar = DIN.aceptar;
  DIN.aceptar = false;
  if (!enJuego) return;
  if (!document.getElementById('cartera')) { pintaCartera(); puntosAmor(); }
  // pulso de las luces
  const pul = .75 + .25 * Math.sin(t * 3);
  const hazes = DIN.trabajo ? [DIN.trabajo.g] : DIN.ofertas.map(o => o.g);
  for (const g of hazes) if (g) { const m = g.userData.mats; m[0].opacity = .22 * pul; m[1].opacity = .55 * pul; m[2].opacity = .7 * pul; }
  const W = DIN.trabajo;
  if (W) {
    if (W.tipo === 'reto') return actualizaReto(W, dt);
    if (_llego(W.B)) {
      quitaHaz(W.g); DIN.trabajo = null;
      if (W.tipo === 'pasaje') { cobra(0, 2); aviso('🥤 Los pasajeros se bajaron en ' + W.B.calle + ': +2 cebadinas'); }
      else { cobra(W.paga, 0); aviso((W.tipo === 'morada' ? '💜 Entregaste la mercancía: +' : '📦 Entregaste ' + W.que + ': +') + txtDinero(W.paga)); if (W.tipo === 'morada') _teVieron('entregando mercancía ilícita'); }
    } else {
      const txt = W.tipo === 'pasaje' ? `🚕 Lleva a los pasajeros a <b>${W.B.calle}</b> (luz azul) · ${_lejos(W.B)}<br><small>Pagan 2 cebadinas</small>`
        : W.tipo === 'morada' ? `💜 Lleva ${W.que} a <b>${W.B.calle}</b> (luz morada) · ${_lejos(W.B)}<br><small>Paga 3 guacamayas · que no te vea la policía al entregar</small>`
          : `📦 Lleva ${W.que} a <b>${W.B.calle}</b> (luz verde) · ${_lejos(W.B)}<br><small>Paga 1 guacamaya</small>`;
      if ((DIN.tTxt -= dt) <= 0) { DIN.tTxt = .4; pintaEncargo(txt); }
    }
    return;
  }
  // ofertas: solo 2 verdes y 1 morada en TODA la ciudad (Jorge 10-dic): búscalas en el mapa grande
  if (!DIN.ofertas.length) agregaRetos();
  const nV = DIN.ofertas.filter(o => o.tipo === 'verde').length, nM = DIN.ofertas.filter(o => o.tipo === 'morada').length;
  if (nV < 2 || nM < 1) { const o = _nuevaOferta(nV < 2 ? 'verde' : 'morada'); if (o) { _colocaHaz(o, o.A); DIN.ofertas.push(o); } }
  for (const o of DIN.ofertas) if (o.g) o.g.visible = true;
  // recoger un encargo
  for (const o of DIN.ofertas) {
    const reto = o.tipo === 'reto';
    if (reto ? Math.hypot(JUG.x - o.A.x, JUG.z - o.A.z) > 22 : !_llego(o.A)) continue;
    DIN.tTxt = 0;
    if (!aceptar) {
      const detalle = reto ? o.inicio + ' → ' + o.destino + ' · ' + o.segundos + ' s · ' + o.premio + ' 🥤'
        : o.que + ' → ' + o.B.calle + ' · ' + o.paga + ' 🥪';
      pintaEncargo(detalle + '<br><b>A / Enter para aceptar</b>');
      return;
    }
    DIN.ofertas.splice(DIN.ofertas.indexOf(o), 1); for (const q of DIN.ofertas) quitaHaz(q.g); DIN.ofertas.length = 0;
    _colocaHaz(o, o.B); DIN.trabajo = o; DIN.espera = 0;
    if (reto) return actualizaReto(o, 0);
    pintaEncargo('');
    aviso(o.tipo === 'morada' ? '💜 Recogiste ' + o.que + '. Llévala a ' + o.B.calle : '📦 Recogiste ' + o.que + '. Llévalo a ' + o.B.calle);
    if (o.tipo === 'morada') _teVieron('recogiendo mercancía ilícita');
    return;
  }
  // Central de Autobuses: esperar 2 horas del juego por pasaje
  const cen = HITOS.find(h => h.n === 'Central de Autobuses');
  let txt = '🟢 Paquete · 🟣 Ilícito · 🟠 Contrarreloj<br><small>Expiatorio → Central · Ovni → Altacia<br>Fuente de los Leones → Puente del Milenio<br>Mapa con Back / M · A / Enter para aceptar<br>🚌 Pasaje en la Central tras 2 h de juego</small>';
  if (cen) {
    const d = Math.hypot(cen.x - JUG.x, cen.z - JUG.z);
    if (d < 110) {
      if (JUG.kmh < 12) DIN.espera += dt / 60;   // 1 minuto real = 1 hora del juego
      const h = Math.floor(DIN.espera), m = Math.floor((DIN.espera % 1) * 60);
      txt = `🚌 Esperando pasaje en la Central: <b>${h}:${m < 10 ? '0' : ''}${m}</b> de 2:00<br><small>Quédate quieto o despacio adentro de la Central</small>`;
      if (DIN.espera >= 2) {
        DIN.espera = 2;
        DIN.tTxt = 0;
        if (!aceptar) return pintaEncargo('🚕 Pasaje listo · 2 🥤<br><b>A / Enter para aceptar</b>');
        const B = _puntoCalle(JUG.x, JUG.z, 1200, 4500) || _puntoCalle(JUG.x, JUG.z, 600, 9000);
        if (B) { for (const q of DIN.ofertas) quitaHaz(q.g); DIN.ofertas.length = 0; DIN.espera = 0;
          const o = { tipo: 'pasaje', B, g: hazDeLuz(COLOR_ENCARGO.pasaje) }; _colocaHaz(o, B); DIN.trabajo = o;
          aviso('🚕 ¡Se subieron pasajeros! Llévalos a ' + B.calle); return; }
      }
    } else if (d > 140 && DIN.espera > 0) { if (DIN.espera > .05) aviso('🚌 Te fuiste de la Central: se perdió la espera del pasaje'); DIN.espera = 0; }
  }
  if ((DIN.tTxt -= dt) <= 0) { DIN.tTxt = .4; pintaEncargo(txt); }
}

// ---------- marcas en los mapas ----------
function marcasDinero() {
  const l = [];
  if (DIN.trabajo) l.push([DIN.trabajo.B, COLOR_ENCARGO[DIN.trabajo.tipo]]);
  else for (const o of DIN.ofertas) l.push([o.A, COLOR_ENCARGO[o.tipo]]);
  return l.map(([p, c]) => ({ x: p.x, z: p.z, col: '#' + c.toString(16).padStart(6, '0') }));
}
// flecha amarilla del destino (Jorge 10-dic): apunta hacia abajo sobre el lugar; en la orilla del minimapa apunta hacia donde queda
function flechaAmarilla(x, px, py, ang, esc = 1) {   // ang = hacia dónde apunta la punta (0 = abajo)
  x.save(); x.translate(px, py); x.rotate(ang); x.scale(esc, esc);
  x.beginPath(); x.moveTo(0, 0); x.lineTo(-9, -12); x.lineTo(-4, -12); x.lineTo(-4, -24); x.lineTo(4, -24); x.lineTo(4, -12); x.lineTo(9, -12); x.closePath();
  x.fillStyle = '#ffd21f'; x.fill(); x.lineWidth = 2.2; x.strokeStyle = '#000'; x.stroke(); x.restore();
}
function marcasMini(x, W, s, cs, sn) {
  for (const m of marcasDinero()) {
    const X = (m.x - JUG.x) * s, Y = (m.z - JUG.z) * s; let a = X * cs - Y * sn, b = X * sn + Y * cs;
    const r = Math.hypot(a, b), R = W / 2 - 9, fuera = r > R;
    if (DIN.trabajo) {   // destino: flecha amarilla
      if (fuera) { const ang = Math.atan2(b, a); flechaAmarilla(x, W / 2 + Math.cos(ang) * (W / 2 - 4), W / 2 + Math.sin(ang) * (W / 2 - 4), ang - Math.PI / 2, 1.05); }
      else { x.beginPath(); x.arc(W / 2 + a, W / 2 + b, 5, 0, 7); x.fillStyle = m.col; x.fill(); x.lineWidth = 2; x.strokeStyle = '#000'; x.stroke(); flechaAmarilla(x, W / 2 + a, W / 2 + b - 6, 0, .75); }
      continue;
    }
    if (fuera) { a *= R / r; b *= R / r; }
    x.beginPath(); x.arc(W / 2 + a, W / 2 + b, fuera ? 5 : 7, 0, 7); x.fillStyle = m.col; x.fill(); x.lineWidth = 2; x.strokeStyle = '#000'; x.stroke();
  }
}
function marcasGrande(x, ox, oy, k) {
  for (const m of marcasDinero()) { const [a, b] = MAPA.P(m.x, m.z), px = ox + a * k, py = oy + b * k;
    x.beginPath(); x.arc(px, py, 8, 0, 7); x.fillStyle = m.col; x.fill(); x.lineWidth = 2; x.strokeStyle = '#000'; x.stroke();
    if (DIN.trabajo) { flechaAmarilla(x, px, py - 9, 0, 1.3); x.font = 'bold 14px Arial'; x.textAlign = 'center'; x.lineWidth = 3; x.strokeStyle = '#000'; x.fillStyle = '#ffd21f'; x.strokeText('DESTINO: ' + DIN.trabajo.B.calle, px, py - 46); x.fillText('DESTINO: ' + DIN.trabajo.B.calle, px, py - 46); x.textAlign = 'left'; }
  }
}
// ---------- MEDIA LUNA ROJA al pie de cada rampa del Puente del Amor (Jorge 10-dic): te estacionas en el círculo y te reparan ----------
const AMOR = { spots: null, r: 3.4 };
function _texMediaLuna(conFondo) {
  return new THREE.CanvasTexture(lienzo(256, 256, c => {
    c.clearRect(0, 0, 256, 256);
    if (conFondo) { c.fillStyle = '#ffffff'; c.beginPath(); c.arc(128, 128, 124, 0, 7); c.fill(); }
    c.strokeStyle = '#d0101e'; c.lineWidth = 14; c.beginPath(); c.arc(128, 128, 116, 0, 7); c.stroke();
    c.fillStyle = '#d0101e'; c.beginPath(); c.arc(118, 128, 74, 0, 7); c.fill();                      // media luna roja (abierta a la derecha)
    c.fillStyle = conFondo ? '#ffffff' : 'rgba(0,0,0,1)'; c.globalCompositeOperation = conFondo ? 'source-over' : 'destination-out';
    c.beginPath(); c.arc(146, 128, 62, 0, 7); c.fill(); c.globalCompositeOperation = 'source-over';
  }));
}
function puntosAmor() {
  if (AMOR.spots) return AMOR.spots;
  AMOR.spots = [];
  const h = HITOS.find(q => q.n === 'Puente del Amor'), C = CAMINOS.find(c => c.tipo === 'calzada' && /Calzada de los H/.test(c.nombre));
  if (!h || !C || !RIO.amor) return AMOR.spots;
  let b = null; for (let i = 0; i < C.n - 1; i++) { const q = proySeg(C, i, h.x, h.z, {}); if (!b || q.d < b.d) b = q; }
  const piso = new THREE.MeshBasicMaterial({ map: _texMediaLuna(true), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 });
  const letr = new THREE.MeshLambertMaterial({ map: _texMediaLuna(true), transparent: true, side: THREE.DoubleSide });
  for (const sg of [-1, 1]) {
    const p = C.en(b.s + sg * (RIO.amor.H1 + RIO.amor.RAMPA * .55), 6.3, {}), su = superficie(p.x, p.z, 1), y = su ? su.y : p.y;
    const m = new THREE.Mesh(new THREE.CircleGeometry(AMOR.r, 40), piso); m.rotation.x = -Math.PI / 2; m.position.set(p.x, y + .24, p.z); m.renderOrder = 3; scene.add(m);
    // letrero en poste: Media Luna Roja · Taller
    const lx = p.x - p.tz * 4.3, lz = p.z + p.tx * 4.3;
    const poste = new THREE.Mesh(new THREE.CylinderGeometry(.07, .07, 3, 6), new THREE.MeshLambertMaterial({ color: 0x6b6f73 })); poste.position.set(lx, y + 1.5, lz); scene.add(poste);
    const t = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 1.4), letr); t.position.set(lx, y + 3.4, lz); t.rotation.y = Math.atan2(p.tx, p.tz); scene.add(t);
    AMOR.spots.push({ x: p.x, z: p.z });
  }
  return AMOR.spots;
}
function enMediaLuna() { return puntosAmor().some(q => Math.hypot(JUG.x - q.x, JUG.z - q.z) < AMOR.r); }

// ---------- camionetas de narcos (Jorge 10-dic) ----------
//  si volteas una te deja botín (guacamayas o cebadinas); pero a veces te alcanzan por detrás, te chocan, te dañan y se pelan
function botinNarco(v) {
  if (v.botin) return; v.botin = true;
  if (Math.random() < .35) { cobra(0, 1); aviso('💰 Volcaste a los narcos: se les cayó 1 cebadina'); }
  else { const n = 1 + (Math.random() * 3 | 0); cobra(n, 0); aviso('💰 Volcaste a los narcos: se les cayeron ' + txtDinero(n)); }
}
function narcoTePego(v) {
  v.narcoAtaque = false; const t = performance.now(); if (t - (DIN.tNarco || 0) < 1500) return; DIN.tNarco = t;
  JUG.salud = Math.max(0, JUG.salud - 10);
  v.vmax = Math.max(v.vmax, 24); v.huye = 12; aviso('💥 ¡Una camioneta de narcos te chocó y se peló!');
}
function narcos(dt) {
  if (!traficoOn) return;
  if ((DIN.tN = (DIN.tN || 0) - dt) > 0) return; DIN.tN = .5;
  const fx = Math.sin(JUG.h), fz = -Math.cos(JUG.h);
  for (const v of TRAF) {
    if (v.tipo !== 'narco' || v.volc || v.activo === false || v.lot) continue;
    if (v.narcoAtaque && !(v.embiste > 0)) v.narcoAtaque = false;
    if (v.huye > 0) { v.huye -= .5; if (v.huye <= 0) v.vmax = Math.min(v.vmax, 18); continue; }
    const dx = JUG.x - v.x, dz = JUG.z - v.z, d = Math.hypot(dx, dz);
    if (d > 55) { v.narcoVisto = false; continue; }
    const al = dx * v.hx + dz * v.hz, la = Math.abs(dx * v.hz - dz * v.hx);   // ¿estás enfrente de él, en su carril, y vas en su mismo sentido?
    if (al < 6 || la > 3 || fx * v.hx + fz * v.hz < .5 || v.narcoVisto) continue;
    v.narcoVisto = true;   // una oportunidad por encuentro
    if (Math.random() < .3) { v.narcoAtaque = true; v.embiste = 6; v.golpe = 0; v.espera = 0; pitazo(v.x, v.z, 1); }
  }
}
ANIMA.push(narcos);
ANIMA.push(actualizaDinero);
