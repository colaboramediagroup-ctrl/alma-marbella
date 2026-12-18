import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { CAPAS, Kit, crearMateriales } from './base.js';
import { construirMain } from './main.js';
import { construirVip, VIP_G, VIP_P } from './vip.js';
import { construirPortico } from './portico.js';

const PROYECTOS = {
  main: {
    titulo: 'Main stage', sets: true, construir: (k, set) => construirMain(k, set),
    med: [['Layher', '39,52 x 22,68 m'], ['Marco del arco', '37,05 m · 20 dovelas'], ['Madera (proyecto)', '513 m²'], ['Escaleras', '3 por lado · +1,89 / +2,39 / +2,89'],
      ['Vegetación', '94 m²'], ['Cordón LED', '178 ml'], ['Microperforado', '26.299 agujeros']],
  },
  vipg: {
    titulo: 'VIP grande', construir: k => construirVip(k, VIP_G),
    med: [['Frente / fondo', '51,75 x 12,42 m'], ['Madera (proyecto)', '188 m²'], ['Escaleras', '2 en testeros · 2 traseras'], ['Torres traseras', '3 · camuflaje + pantalla 3 x 5'],
      ['Toldo', '100 m² · 25 uds'], ['Vegetación', '51,75 ml'], ['Sofás / escalas', '55 · 6 x 4 wash']],
  },
  vipp: {
    titulo: 'VIP pequeña', construir: k => construirVip(k, VIP_P),
    med: [['Frente / fondo', '37,26 x 8,28 m'], ['Madera (proyecto)', '143 m²'], ['Escaleras', '2 en testeros · 1 trasera'], ['Torres traseras', '2 · camuflaje + pantalla 3 x 5'],
      ['Toldo', '72 m² · 18 uds'], ['Vegetación', '37,26 ml'], ['Sofás / escalas', '12 · 4 x 4 wash']],
  },
  portico: {
    titulo: 'Pórtico de acceso', construir: k => construirPortico(k),
    med: [['Ancho / fondo', '20,66 x 3,05 m'], ['Pasos libres', '2 x 5,98 m · h 3,15'], ['Frente', 'Tablero fresado a CNC, sin cajones'], ['Cumbrera', 'Vértice a +7,20 · extremos +5,40'], ['Cubierta', 'Molton negro M1 · 55 m²'], ['Ventanas en óvalo', '4 de 5,80 x 1,30 · +3,60 a +4,90'], ['LED (por otros)', '36 m² · 4 pantallas de 6,00 x 1,50'], ['Símbolo', '5,79 x 7,31 m · dos caras']],
  },
};
// direcciones de vista en ejes three (X ancho, Y altura, Z hacia el público)
const VISTAS = { persp: [-0.50, 0.21, 0.84], frente: [0, 0.06, 1], planta: [0, 1, 0.015], lateral: [-1, 0.08, 0.02] };

const id = location.hash.slice(1) || 'main';
const P = PROYECTOS[id];
const $ = s => document.querySelector(s);
const fmt = (n, d = 0) => n.toLocaleString('es-ES', { minimumFractionDigits: d, maximumFractionDigits: d });

function fallo(msg) { const e = $('#error'); e.style.display = 'flex'; e.textContent = msg; }

if (!P) fallo('Proyecto no encontrado. Vuelve a la portada.');
else { try { iniciar(); } catch (e) { console.error(e); fallo('No se ha podido iniciar el visor 3D en este dispositivo (WebGL no disponible).'); } }

function iniciar() {
  document.title = `${P.titulo} · Alma Marbella · Decoración`;
  $('#titulo').textContent = P.titulo;

  const movil = Math.min(innerWidth, innerHeight) < 720 || matchMedia('(pointer: coarse)').matches;
  const canvas = $('#lienzo');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.shadowMap.enabled = !movil; renderer.shadowMap.type = THREE.PCFShadowMap;      // sombras solo en escritorio renderer.shadowMap.autoUpdate = false;
  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(0xc9b08c, 120, 480);

  const M = crearMateriales();
  const hemi = new THREE.HemisphereLight(0xffe2c0, 0x6b5a44, 1.0); scene.add(hemi);
  const sol = new THREE.DirectionalLight(0xffe0bf, 2.2); scene.add(sol); scene.add(sol.target);
  sol.castShadow = !movil; sol.shadow.mapSize.set(2048, 2048); sol.shadow.radius = 2.5; sol.shadow.bias = -0.0006; sol.shadow.normalBias = 0.04;
  const relleno = new THREE.DirectionalLight(0xbfd0ff, 0.45); relleno.position.set(40, 30, -60); scene.add(relleno);

  const cielo = new THREE.Mesh(new THREE.SphereGeometry(560, 24, 16), new THREE.MeshBasicMaterial({ map: M.cieloDia, side: THREE.BackSide, fog: false, depthWrite: false }));
  scene.add(cielo);
  M.suelo.map.repeat.set(50, 50);
  const suelo = new THREE.Mesh(new THREE.CircleGeometry(300, 64), M.suelo);
  suelo.rotation.x = -Math.PI / 2; suelo.position.y = -0.01; suelo.receiveShadow = true; scene.add(suelo);

  const camera = new THREE.PerspectiveCamera(40, 1, 0.3, 1400);
  const controls = new OrbitControls(camera, canvas);
  controls.enableDamping = true; controls.dampingFactor = 0.1;
  controls.maxPolarAngle = Math.PI / 2 - 0.015; controls.minDistance = 1.5; controls.maxDistance = 220; controls.zoomToCursor = true;

  let sucio = true; const pide = () => { sucio = true; };
  controls.addEventListener('change', pide);

  // ---------- Modelo ----------
  const kit = new Kit(scene, M);
  let set = 'dj', noche = false, despiece = false, explT = 0, explObj = 0;
  const luces = [];
  const caja = new THREE.Box3(), centro = new THREE.Vector3(), esq = new THREE.Vector3(), dir = new THREE.Vector3();

  function cajaModelo() { caja.makeEmpty(); for (const c of CAPAS) if (c.id !== 'cotas' && c.id !== 'ref') caja.expandByObject(kit.L[c.id]); caja.getCenter(centro); }
  function sombras() {
    const r = caja.getSize(esq).length() * 0.56, c = sol.shadow.camera;
    sol.target.position.copy(centro); sol.position.copy(centro).add(new THREE.Vector3(-0.55, 0.62, 0.72).multiplyScalar(r * 2.2));
    c.left = -r; c.right = r; c.top = r; c.bottom = -r; c.near = 1; c.far = r * 4.6; c.updateProjectionMatrix();
    renderer.shadowMap.needsUpdate = true; pide();
  }
  function encuadrar(v = 'persp') {
    dir.fromArray(VISTAS[v]).normalize();
    camera.position.copy(centro).add(dir); camera.up.set(0, 1, 0); camera.lookAt(centro); camera.updateMatrixWorld();
    const tv = Math.tan(camera.fov * Math.PI / 360), th = tv * camera.aspect, inv = camera.matrixWorldInverse;
    const mh = innerWidth < 720 ? 1.04 : 1.12, mv = 1.16; let d = 1;
    for (let i = 0; i < 8; i++) {
      esq.set(i & 1 ? caja.max.x : caja.min.x, i & 2 ? caja.max.y : caja.min.y, i & 4 ? caja.max.z : caja.min.z).applyMatrix4(inv);
      d = Math.max(d, 1 + esq.z + Math.abs(esq.x) / th * mh, 1 + esq.z + Math.abs(esq.y) / tv * mv);
    }
    camera.position.copy(centro).addScaledVector(dir, d);
    controls.maxDistance = Math.max(220, d * 2.2); controls.target.copy(centro); controls.update(); pide();
  }
  function ajustar() { renderer.setSize(innerWidth, innerHeight, false); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); pide(); }

  function mediciones() {
    const r = kit.resumen(), ok = r.fuera.length === 0, f = [...P.med];
    f.push(['Piezas de madera (modelo)', `${fmt(r.tableros)} uds · ${fmt(r.area)} m²`]);
    f.push(['Equivale a tableros 2440 x 1220', `≈ ${fmt(Math.ceil(r.area / (2.44 * 1.22)))} uds`]);
    if (r.lamas) f.push(['Lamas (modelo)', `${fmt(kit.cuenta.lamas)} uds · ${fmt(r.lamas)} tramos · ${fmt(r.mlLamas)} ml`]);
    if (kit.cuenta.listones) f.push(['Listones 20 x 18', `${fmt(kit.cuenta.listones)} uds`]);
    if (r.chapas) f.push(['Símbolo · chapa perforada', `${fmt(r.chapas)} piezas · ${fmt(r.areaChapa, 1)} m²`], ['Símbolo · canto de madera', `${fmt(kit.cuenta.mlCanto, 1)} ml · ${fmt(r.areaCanto, 1)} m²`]);
    const a = kit.anc;
    const ng = $('#ngrapas'); if (ng) { ng.hidden = !a; if (a) ng.innerHTML = `<b>${fmt(a.grapas)}</b> grapas`; }
    if (a) f.push(['Grapas tubo 48', `${fmt(a.grapas)} uds`], ['Montante 40 x 40', `${fmt(a.ml, 1)} ml · ${fmt(a.tramos)} tramos`], ['Brazos separadores', `${fmt(a.brazos)} uds · ${fmt(a.mlBrazos, 1)} ml`],
      ['Listón 40 x 40 de 2,70', `${fmt(a.barras270)} barras`], ['Piezas ancladas', `${fmt(a.conGrapa + a.porMontante)} (${fmt(a.conGrapa)} con grapa propia)`],
      ['Sin grapa (atornilladas / bastidor)', `${fmt(a.sinDecision)} piezas`], ['Sin tubo al alcance', `${fmt(a.sinTubo)} piezas`]);
    $('#medlista').innerHTML = f.map(m => `<li><span>${m[0]}</span><b>${m[1]}</b></li>`).join('') +
      `<li class="${ok ? 'ok' : 'mal'}"><span>Máx. 1220 x 2440</span><b>${ok ? 'Todas las piezas caben' : r.fuera.length + ' piezas se pasan'}</b></li>` +
      (ok ? '' : `<li class="mal"><span>${r.fuera.slice(0, 6).join(' · ')}</span></li>`);
    return r;
  }
  function construir() {
    kit.limpiar(); P.construir(kit, set);
    kit.despiece(despiece); if (explT) kit.explotar(explT);
    luces.forEach(l => scene.remove(l)); luces.length = 0;
    for (const [x, y, z, col, i] of kit.luces) { const l = new THREE.PointLight(col, i, 60, 2); l.position.set(x, z, -y); l.visible = noche; scene.add(l); luces.push(l); }
    cajaModelo(); sombras(); mediciones();
  }
  ajustar(); construir(); encuadrar('persp');
  addEventListener('resize', ajustar);
  addEventListener('orientationchange', () => setTimeout(() => { ajustar(); encuadrar('persp'); }, 250));

  // ---------- Capas ----------
  const lista = $('#lista');
  for (const c of CAPAS) {
    if (!kit.L[c.id].children.length) continue;
    const l = document.createElement('label'); l.className = 'capa';
    l.innerHTML = `<input type="checkbox" ${c.apagada ? '' : 'checked'} data-capa="${c.id}"><i style="background:${c.color}"></i><span>${c.nombre}</span>`;
    l.firstChild.addEventListener('change', e => { kit.L[c.id].visible = e.target.checked; renderer.shadowMap.needsUpdate = true; pide(); });
    lista.appendChild(l);
  }
  { const l = document.createElement('label'); l.className = 'capa modo';
    l.innerHTML = `<input type="checkbox" id="cDespiece"><i style="background:linear-gradient(90deg,#ffdba8 33%,#b3f2d1 33% 66%,#bdccff 66%)"></i><span>Despiece de tableros</span>`;
    l.firstChild.addEventListener('change', e => ponDespiece(e.target.checked)); lista.appendChild(l); }
  { const l = document.createElement('label'); l.className = 'capa modo';
    l.innerHTML = `<input type="checkbox" id="cAnc"><i style="background:#ffd400"></i><span>Resaltar anclajes</span>`;
    l.firstChild.addEventListener('change', e => ponAnclajes(e.target.checked)); lista.appendChild(l); }
  const MAD = [M.madera, M.quemada, M.perf, M.tabla, M.oxido, M.liston];
  function ponAnclajes(si) {
    $('#cAnc').checked = si;
    for (const m of MAD) { m.transparent = si; m.opacity = si ? 0.2 : 1; m.depthWrite = !si; m.needsUpdate = true; }
    M.gancho.color.set(si ? 0xffd400 : 0xb0b5ba); M.gancho.emissive.set(si ? 0x7a6200 : 0x000000);
    M.montante.color.set(si ? 0xffe14d : 0xd9bd8c); M.montante.emissive.set(si ? 0x5c4a00 : 0x000000);
    if (si && !kit.L.anc.visible) { kit.L.anc.visible = true; const c = document.querySelector('[data-capa="anc"]'); if (c) c.checked = true; }
    renderer.shadowMap.needsUpdate = true; pide();
  }
  function ponDespiece(si) { despiece = si; $('#cDespiece').checked = si; kit.despiece(si); pide(); }

  if (P.sets) {
    const cj = $('#sets'); cj.hidden = false;
    cj.querySelectorAll('button').forEach(b => b.addEventListener('click', () => {
      if (b.dataset.set === set) return; set = b.dataset.set;
      cj.querySelectorAll('button').forEach(o => o.classList.toggle('on', o === b)); quitaTip(); construir();
    }));
  }

  // ---------- Día / Noche ----------
  function ponNoche(si) {
    noche = si; $('#bNoche').textContent = si ? 'Día' : 'Noche'; $('#bNoche').classList.toggle('on', si);
    cielo.material.map = si ? M.cieloNoche : M.cieloDia; cielo.material.needsUpdate = true;
    scene.fog.color.set(si ? 0x14141a : 0xc9b08c);
    hemi.intensity = si ? 0.16 : 1.15; hemi.color.set(si ? 0x8fa2d8 : 0xfff0e0); hemi.groundColor.set(si ? 0x18161a : 0x6b5a44);
    sol.intensity = si ? 0.22 : 2.3; sol.color.set(si ? 0x9db4ff : 0xffe0bf); relleno.intensity = si ? 0.05 : 0.45;
    M.led.uniforms.brillo.value = si ? 1.25 : 0.9; M.perf.emissiveIntensity = si ? 1.05 : 0.8; M.oxido.emissiveIntensity = si ? 1.7 : 0.7;
    M.foco.color.set(si ? 0xfff2d8 : 0xb9b4a8); M.barra.color.set(si ? 0xe6f2ff : 0xc4d2e0);
    luces.forEach(l => { l.visible = si; }); pide();
  }
  $('#bNoche').addEventListener('click', () => ponNoche(!noche));
  ponNoche(false);

  // ---------- Vistas y explosionado ----------
  document.querySelectorAll('#barra [data-vista]').forEach(b => b.addEventListener('click', () => {
    document.querySelectorAll('#barra [data-vista]').forEach(o => o.classList.toggle('on', o === b)); encuadrar(b.dataset.vista);
  }));
  function ponExplosion(si) { explObj = si ? 1 : 0; $('#bExp').classList.toggle('on', si); $('#bExp').textContent = si ? 'Recomponer' : 'Explosionar'; pide(); }
  $('#bExp').addEventListener('click', () => ponExplosion(!explObj));

  // ---------- Etiqueta al pasar por una pieza de madera ----------
  const rayo = new THREE.Raycaster(), punt = new THREE.Vector2(), tip = $('#tip'); let sel = null, pend = null, bajo = null;
  function quitaTip() { if (sel) { if (sel.parent) kit.resaltar(sel, false); sel = null; pide(); } tip.style.display = 'none'; }
  function busca(cx, cy) {
    if (!kit.L.madera.visible) return quitaTip();
    const r = canvas.getBoundingClientRect(); punt.set((cx - r.left) / r.width * 2 - 1, -(cy - r.top) / r.height * 2 + 1);
    rayo.setFromCamera(punt, camera);
    const h = rayo.intersectObjects(kit.piezas, false)[0], m = h ? h.object : null;
    if (m !== sel) { if (sel && sel.parent) kit.resaltar(sel, false); sel = m; if (m) kit.resaltar(m, true); pide(); }
    if (!m) { tip.style.display = 'none'; return; }
    const u = m.userData;
    const an = u.estado === 'grapa' ? `anclaje: ${u.grapas} ${u.grapas === 1 ? 'grapa' : 'grapas'}` : u.estado === 'montante' ? 'anclaje: por montante continuo' : u.estado === 'sinTubo' ? 'sin tubo al alcance' : `sin grapa (${u.sin})`;
    tip.innerHTML = `<b>${u.code}</b><span>${fmt(Math.round(u.a * 1000))} x ${fmt(Math.round(u.b * 1000))} mm${u.tipo === 'lama' ? ' · cajón 260 x 120' : ' · e ' + Math.round(u.e * 1000)}</span><span>${an}</span>`;
    tip.style.display = 'block';
    tip.style.left = Math.min(cx + 16, innerWidth - tip.offsetWidth - 8) + 'px'; tip.style.top = Math.max(8, cy - tip.offsetHeight - 12) + 'px';
  }
  canvas.addEventListener('pointermove', e => { if (e.pointerType !== 'mouse' || e.buttons) return; pend = [e.clientX, e.clientY]; });
  canvas.addEventListener('pointerleave', quitaTip);
  canvas.addEventListener('pointerdown', e => { bajo = [e.clientX, e.clientY]; if (e.pointerType === 'mouse') tip.style.display = 'none'; });
  canvas.addEventListener('pointerup', e => { if (bajo && Math.hypot(e.clientX - bajo[0], e.clientY - bajo[1]) < 7) busca(e.clientX, e.clientY); bajo = null; });

  if (innerWidth < 720) { $('#med details').open = false; $('#capas details').open = false; }

  // ---------- Bucle: se pinta bajo demanda; solo la animación de LED mantiene ~22 fps ----------
  let ult = 0, tAnt = performance.now();
  function bucle(t) {
    requestAnimationFrame(bucle);
    if (document.hidden) return;
    const dt = Math.min(0.05, (t - tAnt) / 1000); tAnt = t;
    controls.update();
    if (pend) { busca(pend[0], pend[1]); pend = null; }
    if (explT !== explObj) {
      explT += Math.sign(explObj - explT) * Math.min(Math.abs(explObj - explT), dt * 1.8);
      const s = explT * explT * (3 - 2 * explT); kit.explotar(s); if (explT === explObj) renderer.shadowMap.needsUpdate = true; sucio = true;
    }
    const anim = kit.L.led.visible && t - ult > 45;
    if (!sucio && !anim) return;
    M.led.uniforms.t.value = t / 1000;
    const p = (noche ? 1.0 : 0.82) * (0.9 + 0.1 * Math.sin(t / 700)); M.ambar.color.setRGB(1.0 * p, 0.62 * p, 0.17 * p);
    renderer.render(scene, camera); ult = t; sucio = false;
  }
  requestAnimationFrame(bucle);

  window.__visor = { listo: true, renderer, scene, camera, controls, kit, encuadrar, ponNoche, ponDespiece, ponExplosion, busca, mediciones, pide, ponAnclajes, M,
    set: s => $(`#sets [data-set="${s}"]`).click(), explT: () => explT };
}
