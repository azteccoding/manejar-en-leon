'use strict';
// ============================================================
//  DAÑOS: humo, árboles y postes que se caen, autos que se vuelcan
// ============================================================

// ---------- Humo (partículas con tamaño y transparencia propios) ----------
const HUMO = (() => {
  const N = LIG ? 280 : 650;
  const pos = new Float32Array(N * 3), tam = new Float32Array(N), alfa = new Float32Array(N), gris = new Float32Array(N);
  const vida = new Float32Array(N), vel = new Float32Array(N * 3); let sig = 0;
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('tam', new THREE.BufferAttribute(tam, 1));
  g.setAttribute('alfa', new THREE.BufferAttribute(alfa, 1)); g.setAttribute('gris', new THREE.BufferAttribute(gris, 1));
  const tx = new THREE.CanvasTexture(lienzo(64, 64, (x) => { const r = x.createRadialGradient(32, 32, 2, 32, 32, 31); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(.6, 'rgba(255,255,255,.45)'); r.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = r; x.fillRect(0, 0, 64, 64); }));
  const mat = new THREE.ShaderMaterial({
    uniforms: { map: { value: tx }, escala: { value: 400 } },
    vertexShader: 'attribute float tam; attribute float alfa; attribute float gris; varying float vA; varying float vG; uniform float escala; void main(){ vA=alfa; vG=gris; vec4 mv=modelViewMatrix*vec4(position,1.0); gl_PointSize = tam * escala / max(.5,-mv.z); gl_Position = projectionMatrix*mv; }',
    fragmentShader: 'uniform sampler2D map; varying float vA; varying float vG; void main(){ vec4 t = texture2D(map, gl_PointCoord); gl_FragColor = vec4(vec3(vG), t.a*vA); }',
    transparent: true, depthWrite: false,
  });
  const pts = new THREE.Points(g, mat); pts.frustumCulled = false; pts.renderOrder = 5; scene.add(pts);
  const _s = new THREE.Vector2();
  return {
    emite(x, y, z, gr, t0) {
      const i = sig++ % N; pos[i * 3] = x; pos[i * 3 + 1] = y; pos[i * 3 + 2] = z;
      vel[i * 3] = (Math.random() - .5) * .8; vel[i * 3 + 1] = 1.2 + Math.random() * .9; vel[i * 3 + 2] = (Math.random() - .5) * .8;
      vida[i] = 0; tam[i] = t0; gris[i] = gr; alfa[i] = .6;
    },
    actualiza(dt) {
      renderer.getDrawingBufferSize(_s); mat.uniforms.escala.value = _s.y / (2 * Math.tan(camera.fov * Math.PI / 360));
      for (let i = 0; i < N; i++) {
        if (alfa[i] <= 0) continue;
        vida[i] += dt; pos[i * 3] += vel[i * 3] * dt; pos[i * 3 + 1] += vel[i * 3 + 1] * dt; pos[i * 3 + 2] += vel[i * 3 + 2] * dt;
        tam[i] += dt * 1.6; alfa[i] = Math.max(0, .6 * (1 - vida[i] / 2.8));
      }
      g.attributes.position.needsUpdate = g.attributes.tam.needsUpdate = g.attributes.alfa.needsUpdate = g.attributes.gris.needsUpdate = true;
    },
  };
})();
// arroja humo según la salud (0-100) de un vehículo; acum guarda el sobrante entre cuadros
function humoDe(ent, x, y, z, dt) {
  const s = ent.salud ?? 100; if (s >= 72) return;
  ent.acHumo = (ent.acHumo || 0) + dt * (4 + (72 - s) * .35);
  while (ent.acHumo > 1) { ent.acHumo -= 1; HUMO.emite(x + (Math.random() - .5) * .5, y, z + (Math.random() - .5) * .5, s < 30 ? .12 : s < 50 ? .35 : .75, s < 30 ? 1.3 : .9); }
}

// ---------- Árboles y postes que se caen ----------
// colAgrega(...{ tumba: { piezas: [[mallaInstanciada, índice], ...], umbral } })  umbral en m/s del golpe
const _mA = new THREE.Matrix4(), _mB = new THREE.Matrix4(), _mC = new THREE.Matrix4(), _ax = new THREE.Vector3();
function tumbar(o, dx, dz) {
  o.off = true; if (o.alTumbar) o.alTumbar();
  const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l;
  const eje = new THREE.Vector3(dz, 0, -dx);
  const base = o.tumba.piezas.map(([m, i]) => { const M = new THREE.Matrix4(); m.getMatrixAt(i, M); return [m, i, M]; });
  let t = 0; const lim = Math.PI / 2 - .05 + (Math.random() - .5) * .15;
  const f = (dt) => {
    t = Math.min(1, t + dt * 1.3); const ang = lim * t * t;
    _mA.makeTranslation(o.x, 0, o.z); _mB.makeRotationAxis(eje, ang); _mC.makeTranslation(-o.x, 0, -o.z);
    const R = _mA.clone().multiply(_mB).multiply(_mC);
    for (const [m, i, M] of base) { m.setMatrixAt(i, R.clone().multiply(M)); m.instanceMatrix.needsUpdate = true; }
    if (t >= 1) { const k = ANIMA.indexOf(f); if (k >= 0) ANIMA.splice(k, 1); }
  };
  ANIMA.push(f);
  sonidoGolpe(.5);
}

// ---------- Autos del tráfico: daños y volcaduras ----------
const VOLCADOS = [];
function volcarAuto(v, ix, iz, fuerza) {
  const i = v.carril.coches.indexOf(v); if (i >= 0) v.carril.coches.splice(i, 1);
  const lado = Math.sign(ix * -v.hz + iz * v.hx) || 1; // hacia qué costado se va
  v.volc = { vx: ix * fuerza * .55, vz: iz * fuerza * .55, roll: 0, rollV: lado * (4 + fuerza * .25), meta: lado * (fuerza > 17 ? Math.PI : Math.PI / 2), y0: v.y, quieto: 0 };
  v.v = 0; VOLCADOS.push(v);
}
function actualizaVolcados(dt) {
  for (let k = VOLCADOS.length - 1; k >= 0; k--) {
    const v = VOLCADOS[k], s = v.volc;
    v.x += s.vx * dt; v.z += s.vz * dt; const fr = Math.exp(-1.6 * dt); s.vx *= fr; s.vz *= fr;
    if (Math.abs(s.roll) < Math.abs(s.meta)) { s.roll += s.rollV * dt; if (Math.abs(s.roll) > Math.abs(s.meta)) s.roll = s.meta; }
    const th = Math.abs(s.roll), o = TIPOS[v.tipo], W = o.W, H = o.H;
    v.y = s.y0 + (th <= Math.PI / 2 ? Math.sin(th) * W / 2 : Math.sin(th) * W / 2 + H * (1 - Math.sin(th)));
    const yaw = Math.atan2(-v.hz, v.hx);
    v.g.rotation.order = 'YXZ'; v.g.rotation.set(s.roll, yaw, 0); v.g.position.set(v.x, v.y, v.z);
    v.g.visible = traficoOn;
    if (Math.hypot(s.vx, s.vz) < .3 && th === Math.abs(s.meta)) s.quieto += dt;
    // después de un rato, cuando ya no lo ves, se lo lleva la grúa
    if (s.quieto > 40 && Math.hypot(v.x - JUG.x, v.z - JUG.z) > 220) {
      v.volc = null; v.salud = 100; v.golpe = 0; v.g.rotation.set(0, 0, 0); VOLCADOS.splice(k, 1); respawn(v);
    }
  }
}
function humoTrafico(dt) {
  for (const v of TRAF) {
    if ((v.salud ?? 100) >= 72 || !v.g.visible) continue;
    if (Math.abs(v.x - camera.position.x) > 300 || Math.abs(v.z - camera.position.z) > 300) continue;
    const k = v.largo * .35; humoDe(v, v.x + v.hx * k, v.y + (v.volc ? .6 : 1.1), v.z + v.hz * k, dt);
  }
}
