'use strict';
// ============================================================
//  DÍA Y NOCHE: empieza a mediodía; 1 minuto real = 1 hora del juego.
//  Luces del auto (LB), alumbrado público, faros del tráfico.
// ============================================================
const CICLO = { hora: 12, dia: 1, luces: false, avisoNoche: false };
const C_DIA = new THREE.Color(0xc9dcea), C_TARDE = new THREE.Color(0xe7a27c), C_NOCHE = new THREE.Color(0x0c1428);
const NOCHE = {};
function texHalo(r, g, b) { // degradado redondo para brillos (aditivo)
  return new THREE.CanvasTexture(lienzo(128, 128, (x) => {
    const gr = x.createRadialGradient(64, 64, 0, 64, 64, 64);
    gr.addColorStop(0, `rgba(${r},${g},${b},1)`); gr.addColorStop(.35, `rgba(${r},${g},${b},.45)`); gr.addColorStop(1, `rgba(${r},${g},${b},0)`);
    x.fillStyle = gr; x.fillRect(0, 0, 128, 128);
  }));
}
function creaNoche() {
  NOCHE.hemi = scene.children.find(o => o.isHemisphereLight);
  // ---- alumbrado público: foco de cada poste + mancha de luz en el piso ----
  const n = POSTES.length, m = new THREE.Matrix4(), q = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0);
  NOCHE.focos = new THREE.InstancedMesh(new THREE.BoxGeometry(.42, .14, .85), new THREE.MeshBasicMaterial({ color: 0x666666 }), n);
  const tPiso = texHalo(255, 214, 150);
  NOCHE.charcos = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: tPiso, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }), n);
  const hp = new Float32Array(n * 3);
  const esc0 = new THREE.Vector3(0, 0, 0);
  POSTES.forEach((p, i) => {
    const hx = p[0] + Math.sin(p[2]) * -2.4, hz = p[1] + Math.cos(p[2]) * -2.4;
    q.setFromAxisAngle(Y, p[2]);
    m.compose(new THREE.Vector3(hx, 8.5, hz), q, new THREE.Vector3(1, 1, 1)); NOCHE.focos.setMatrixAt(i, m);
    const conCharco = !LIG || i % 2 === 0;
    m.compose(new THREE.Vector3(hx, .3, hz), q, conCharco ? new THREE.Vector3(15, 1, 15) : esc0); NOCHE.charcos.setMatrixAt(i, m);
    hp.set([hx, 8.3, hz], i * 3);
  });
  const gh = new THREE.BufferGeometry(); gh.setAttribute('position', new THREE.BufferAttribute(hp, 3));
  NOCHE.halos = new THREE.Points(gh, new THREE.PointsMaterial({ size: 4.5, map: texHalo(255, 225, 170), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }));
  for (const im of [NOCHE.focos, NOCHE.charcos, NOCHE.halos]) { im.frustumCulled = false; scene.add(im); }
  NOCHE.halos.visible = NOCHE.charcos.visible = false;
  // los postes tumbados se llevan su foco y apagan su luz
  POSTES_COL.forEach((o, i) => {
    o.tumba.piezas.push([NOCHE.focos, i]);
    o.alTumbar = () => { m.makeScale(0, 0, 0); NOCHE.charcos.setMatrixAt(i, m); NOCHE.charcos.instanceMatrix.needsUpdate = true; hp[i * 3 + 1] = -200; gh.attributes.position.needsUpdate = true; };
  });
  // ---- iluminación de monumentos y faroles de los puentes (una sola malla de puntos) ----
  { const hp2 = new Float32Array(LUCES_HITO.length * 3); LUCES_HITO.forEach((p, i) => hp2.set(p, i * 3));
    const g2 = new THREE.BufferGeometry(); g2.setAttribute('position', new THREE.BufferAttribute(hp2, 3));
    NOCHE.hitos = new THREE.Points(g2, new THREE.PointsMaterial({ size: 13, map: texHalo(255, 214, 150), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
    NOCHE.hitos.frustumCulled = false; NOCHE.hitos.visible = false; scene.add(NOCHE.hitos); }
  // ---- faros del tráfico (puntos brillantes) ----
  const N = TRAF.length * 4;
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 3), 3));
  const col = new Float32Array(N * 3); for (let i = 0; i < N; i++) { const atras = (i % 4) > 1; col.set(atras ? [1, .12, .1] : [1, .95, .8], i * 3); }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  NOCHE.trafico = new THREE.Points(g, new THREE.PointsMaterial({ size: 1.3, map: texHalo(255, 255, 255), vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
  NOCHE.trafico.frustumCulled = false; NOCHE.trafico.visible = false; scene.add(NOCHE.trafico);
}
// luces de tu auto: se crean junto con el auto
function lucesJugador(g, frente, ancho, alto) {
  const tCono = new THREE.CanvasTexture(lienzo(128, 256, (x) => {
    const gr = x.createLinearGradient(0, 256, 0, 0); gr.addColorStop(0, 'rgba(255,240,200,.85)'); gr.addColorStop(1, 'rgba(255,240,200,0)');
    x.fillStyle = gr; x.beginPath(); x.moveTo(52, 256); x.lineTo(76, 256); x.lineTo(128, 0); x.lineTo(0, 0); x.closePath(); x.fill();
  }));
  const cono = new THREE.Mesh(new THREE.PlaneGeometry(14, 30).rotateX(-Math.PI / 2).rotateY(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: tCono, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }));
  cono.position.set(frente + 15, .08, 0); g.add(cono);
  const faros = [];
  for (const s of [-1, 1]) {
    const h = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 1.4), new THREE.MeshBasicMaterial({ map: texHalo(255, 248, 225), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }));
    h.position.set(frente + .1, alto, s * (ancho / 2 - .3)); h.rotation.y = Math.PI / 2; g.add(h); faros.push(h);
  }
  if (!NOCHE.foco) { // un solo foco real (la luz se ve sobre calles y edificios); con intensidad 0 de día
    NOCHE.foco = new THREE.SpotLight(0xfff1d6, 0, 70, .55, .45, 1.2); scene.add(NOCHE.foco); scene.add(NOCHE.foco.target);
  }
  NOCHE.cono = cono; NOCHE.faros = faros; NOCHE.frente = frente;
}
function alternaLuces() { CICLO.luces = !CICLO.luces; aviso('Luces ' + (CICLO.luces ? 'encendidas' : 'apagadas')); }
function textoHora() { const h = Math.floor(CICLO.hora) % 24, mi = Math.floor((CICLO.hora % 1) * 60); return (h < 10 ? '0' : '') + h + ':' + (mi < 10 ? '0' : '') + mi; }
const _c = new THREE.Color();
function actualizaNoche(dt, corre) {
  if (corre) CICLO.hora = (CICLO.hora + dt / 60) % 24;   // 1 minuto real = 1 hora
  const h = CICLO.hora, el = Math.sin((h - 5.6) / 13 * Math.PI);  // altura del sol (-1..1): sale a las 5:36 y se mete a las 18:36 (Jorge: un poquito más de día)
  const dia = clamp((el + .08) / .32, 0, 1), tarde = clamp(1 - Math.abs(el - .04) / .2, 0, 1);
  CICLO.dia = dia;
  // cielo, niebla y luz
  _c.copy(C_NOCHE).lerp(C_DIA, dia).lerp(C_TARDE, tarde * .55);
  scene.background.copy(_c); scene.fog.color.copy(_c);
  for (const o of window.__cieloObjs) o.material.color.setRGB(.13 + .87 * dia, .15 + .85 * dia, .24 + .76 * dia).lerp(_c.clone().multiplyScalar(1.6), tarde * .35);
  if (NOCHE.hemi) NOCHE.hemi.intensity = .16 + .62 * dia;
  const az = (h - 5.6) / 13 * Math.PI;
  sol.position.set(-Math.cos(az), Math.max(.05, el), .35); sol.intensity = .78 * Math.max(0, el) ** .6 * dia;
  sol.color.setRGB(1, .82 + .12 * dia - tarde * .15, .62 + .25 * dia - tarde * .2);
  for (const o of IMPOSTORES) o.m.material.color.setScalar(.22 + .73 * dia);
  // alumbrado público (se prende al oscurecer)
  const noche = 1 - dia;
  if (NOCHE.focos) {
    NOCHE.focos.material.color.setRGB(.4 + .6 * noche, .4 + .5 * noche, .4 + .25 * noche);
    const on = noche > .25; NOCHE.charcos.visible = NOCHE.halos.visible = on;
    NOCHE.charcos.material.opacity = .7 * noche; NOCHE.halos.material.opacity = .9 * noche;
    if (NOCHE.hitos) { NOCHE.hitos.visible = on; NOCHE.hitos.material.opacity = .85 * noche; }
  }
  // faros del tráfico
  if (NOCHE.trafico) {
    NOCHE.trafico.visible = noche > .3;
    if (NOCHE.trafico.visible) {
      const p = NOCHE.trafico.geometry.attributes.position.array; let k = 0;
      for (const v of TRAF) {
        const fx = v.hx, fz = v.hz, rx = -fz, rz = fx, L = v.largo / 2, W = v.ancho / 2 - .3, y = (v.y || 0) + .75;
        const vis = !v.volc && v.g && v.g.visible !== false;
        for (const [l, s] of [[L, 1], [L, -1], [-L, 1], [-L, -1]]) { if (vis) { p[k++] = v.x + fx * l + rx * W * s; p[k++] = y; p[k++] = v.z + fz * l + rz * W * s; } else { p[k++] = 0; p[k++] = -50; p[k++] = 0; } }
      }
      NOCHE.trafico.geometry.attributes.position.needsUpdate = true;
    }
  }
  // tus luces
  if (NOCHE.cono) {
    const on = CICLO.luces, f = on ? (.35 + .65 * noche) : 0;
    NOCHE.cono.material.opacity = on ? .85 * noche + .05 : 0; for (const h of NOCHE.faros) h.material.opacity = f;
    if (NOCHE.foco) {
      NOCHE.foco.intensity = on ? 3.5 * noche : 0;
      const g = JUG.g, c = Math.cos(g.rotation.y), s = Math.sin(g.rotation.y);
      // el auto mira a su +x local
      NOCHE.foco.position.set(g.position.x + c * NOCHE.frente, g.position.y + 1, g.position.z - s * NOCHE.frente);
      NOCHE.foco.target.position.set(g.position.x + c * (NOCHE.frente + 22), g.position.y, g.position.z - s * (NOCHE.frente + 22));
    }
  }
  if (!CICLO.luces && noche > .5 && !CICLO.avisoNoche && enJuego) { CICLO.avisoNoche = true; aviso('Está oscureciendo: prende tus luces con LB'); }
  if (dia > .8) CICLO.avisoNoche = false;
  const he = $('#hora'); const t = textoHora() + (dia > .7 ? ' ☀' : dia > .2 ? ' ◐' : ' ☾'); if (he && he.textContent !== t) he.textContent = t;
}
