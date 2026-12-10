// =====================================================================
// Dinero de León: guacamayas y cebadinas (Jorge 10-dic)
//  · Guacamaya = torta de chicharrón de harina con chile, tomate y aguacate (🥪).  Cebadina = bebida de frutos rojos con bicarbonato (🥤) = 2 guacamayas.
//  · Encargos: luz VERDE (paquete o mensaje de A a B) = 1 guacamaya; luz MORADA (material ilícito, más lejos) = 3 guacamayas,
//    pero si una patrulla te ve recogiendo o entregando → delito.
//  · Pasaje: esperas 2 horas (del reloj del juego) en la Central de Autobuses y llevas a los pasajeros a un lugar al azar = 2 cebadinas.
//  · Precios: pintura 1, carrocería 1, transmisión 2.  Después de las 8 pm al doble; con infracción, delito o delito grave al triple.
// =====================================================================
const DIN = { guac: 2, ceb: 0, ofertas: [], trabajo: null, espera: 0, tTxt: 0, avisoOvni: false, avisoExp: false };
const PRECIO = { pintura: 1, carroceria: 1, transmision: 2 };
const COLOR_ENCARGO = { verde: 0x39ff6a, morada: 0xc04dff, pasaje: 0x3fd7ff };

function precio(base) {
  const h = CICLO.hora, noche = h >= 20 || h < 6;
  return base * (noche ? 2 : 1) * (POLI.nivel > 0 ? 3 : 1);
}
function txtDinero(n) { return n + (n === 1 ? ' guacamaya' : ' guacamayas'); }
function saldo() { return DIN.guac + 2 * DIN.ceb; }
function paga(n) {   // primero guacamayas; si faltan, se cambia una cebadina por 2 guacamayas
  if (saldo() < n) return false;
  if (DIN.guac >= n) DIN.guac -= n;
  else { const r = n - DIN.guac, k = Math.ceil(r / 2); DIN.guac = k * 2 - r; DIN.ceb -= k; }
  pintaCartera(true); return true;
}
function cobra(g, c) { DIN.guac += g || 0; DIN.ceb += c || 0; pintaCartera(true); }

// ---------- letrero de la cartera y del encargo ----------
function pintaCartera(brilla) {
  let e = document.getElementById('cartera');
  if (!e) {
    e = document.createElement('div'); e.id = 'cartera';
    e.style.cssText = 'position:absolute;right:18px;top:58px;background:rgba(0,0,0,.45);padding:4px 12px;border-radius:6px;font-size:18px;font-weight:700;text-shadow:0 1px 3px #000;transition:transform .25s';
    $('#hud').appendChild(e);
  }
  e.innerHTML = `🥪 ${DIN.guac} <small style="font-weight:500;opacity:.8">guacamayas</small> &nbsp; 🥤 ${DIN.ceb} <small style="font-weight:500;opacity:.8">cebadinas</small>`;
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

// ---------- columnas de luz (como en GTA) ----------
const _GEO_HAZ = { ext: new THREE.CylinderGeometry(2.6, 2.6, 320, 20, 1, true), int: new THREE.CylinderGeometry(.7, .7, 320, 10, 1, true), aro: new THREE.RingGeometry(3.6, 5.2, 32) };
function hazDeLuz(color) {
  const g = new THREE.Group();
  const m = o => new THREE.MeshBasicMaterial(Object.assign({ color, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, side: THREE.DoubleSide }, o));
  const ext = new THREE.Mesh(_GEO_HAZ.ext, m({ opacity: .22 })); ext.position.y = 160; g.add(ext);
  const int = new THREE.Mesh(_GEO_HAZ.int, m({ opacity: .55 })); int.position.y = 160; g.add(int);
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
  const A = _puntoCalle(JUG.x, JUG.z, ilic ? 400 : 200, ilic ? 1500 : 900); if (!A) return null;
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

function actualizaDinero(dt, t) {
  if (!enJuego) return;
  if (!document.getElementById('cartera')) pintaCartera();
  // pulso de las luces
  const pul = .75 + .25 * Math.sin(t * 3);
  const hazes = DIN.trabajo ? [DIN.trabajo.g] : DIN.ofertas.map(o => o.g);
  for (const g of hazes) if (g) { const m = g.userData.mats; m[0].opacity = .22 * pul; m[1].opacity = .55 * pul; m[2].opacity = .7 * pul; }
  const W = DIN.trabajo;
  if (W) {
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
  // ofertas: siempre 2 verdes y 1 morada no muy lejos
  for (let i = DIN.ofertas.length - 1; i >= 0; i--) { const o = DIN.ofertas[i]; if (Math.hypot(o.A.x - JUG.x, o.A.z - JUG.z) > 2200) { quitaHaz(o.g); DIN.ofertas.splice(i, 1); } }
  const nV = DIN.ofertas.filter(o => o.tipo === 'verde').length, nM = DIN.ofertas.length - nV;
  if (nV < 2 || nM < 1) { const o = _nuevaOferta(nV < 2 ? 'verde' : 'morada'); if (o) { _colocaHaz(o, o.A); DIN.ofertas.push(o); } }
  for (const o of DIN.ofertas) if (o.g) o.g.visible = true;
  // recoger un encargo
  for (const o of DIN.ofertas) if (_llego(o.A)) {
    DIN.ofertas.splice(DIN.ofertas.indexOf(o), 1); for (const q of DIN.ofertas) quitaHaz(q.g); DIN.ofertas.length = 0;
    _colocaHaz(o, o.B); DIN.trabajo = o; DIN.espera = 0;
    aviso(o.tipo === 'morada' ? '💜 Recogiste ' + o.que + '. Llévala a ' + o.B.calle : '📦 Recogiste ' + o.que + '. Llévalo a ' + o.B.calle);
    if (o.tipo === 'morada') _teVieron('recogiendo mercancía ilícita');
    return;
  }
  // Central de Autobuses: esperar 2 horas del juego por pasaje
  const cen = HITOS.find(h => h.n === 'Central de Autobuses');
  let txt = '🟢 Luz verde: paquete (1 🥪) · 🟣 Luz morada: ilícito (3 🥪)<br><small>🚌 O espera 2 horas en la Central de Autobuses por pasaje (2 🥤)</small>';
  if (cen) {
    const d = Math.hypot(cen.x - JUG.x, cen.z - JUG.z);
    if (d < 110) {
      if (JUG.kmh < 12) DIN.espera += dt / 60;   // 1 minuto real = 1 hora del juego
      const h = Math.floor(DIN.espera), m = Math.floor((DIN.espera % 1) * 60);
      txt = `🚌 Esperando pasaje en la Central: <b>${h}:${m < 10 ? '0' : ''}${m}</b> de 2:00<br><small>Quédate quieto o despacio adentro de la Central</small>`;
      if (DIN.espera >= 2) {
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
function marcasMini(x, W, s, cs, sn) {
  for (const m of marcasDinero()) {
    const X = (m.x - JUG.x) * s, Y = (m.z - JUG.z) * s; let a = X * cs - Y * sn, b = X * sn + Y * cs;
    const r = Math.hypot(a, b), R = W / 2 - 9, fuera = r > R; if (fuera) { a *= R / r; b *= R / r; }
    x.beginPath(); x.arc(W / 2 + a, W / 2 + b, fuera ? 5 : 7, 0, 7); x.fillStyle = m.col; x.fill(); x.lineWidth = 2; x.strokeStyle = '#000'; x.stroke();
  }
}
function marcasGrande(x, ox, oy, k) {
  for (const m of marcasDinero()) { const [a, b] = MAPA.P(m.x, m.z); x.beginPath(); x.arc(ox + a * k, oy + b * k, 8, 0, 7); x.fillStyle = m.col; x.fill(); x.lineWidth = 2; x.strokeStyle = '#000'; x.stroke(); }
}
ANIMA.push(actualizaDinero);
