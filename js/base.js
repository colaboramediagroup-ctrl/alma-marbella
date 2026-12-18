// Kit de construcción: tableros de madera pieza a pieza, Layher instanciado, textil, vegetación, cotas…
// Coordenadas de proyecto: x = ancho, y = fondo (hacia atrás), z = altura.
// En three.js: X = x, Y = z, Z = -y  (la cámara mira el frente desde +Z).
import * as THREE from 'three';
import { MOD, rnd } from './texturas.js';
import { anclar } from './anclajes.js';
import { simbolo, SIM, area as areaPoli } from './simbolo.js';
export { crearMateriales } from './texturas.js';

export const CAPAS = [
  { id: 'layher', nombre: 'Estructura Layher y tarima', color: '#9aa0a6' },
  { id: 'madera', nombre: 'Madera',                    color: '#d8b98a' },
  { id: 'textil', nombre: 'Textil negro (por otros)',              color: '#0c0c0d' },
  { id: 'veg',    nombre: 'Vegetación (por otros)',                color: '#3f7d3a' },
  { id: 'led',    nombre: 'LED y pantallas',           color: '#3aa0ff' },
  { id: 'beige',  nombre: 'Camuflaje y toldo (por confirmar)',       color: '#d9c7a3' },
  { id: 'mob',    nombre: 'Mobiliario y barra (por otros)',        color: '#8a6f52' },
  { id: 'ref',    nombre: 'Referencias (por otros)',   color: '#5d636b' },
  { id: 'anc',    nombre: 'Anclajes (grapas tubo 48)', color: '#ffd400' },
  { id: 'cotas',  nombre: 'Cotas',                     color: '#06F4D9', apagada: true },
];

export const MAX_L = 2.44, MAX_A = 1.22, TOL = 0.0015;
const PASO = 2.07;
const PALETA = [[1.0, .86, .66], [.70, .95, .82], [1.0, .72, .62], [.74, .80, 1.0], [.98, .95, .62]];
const Y3 = new THREE.Vector3(0, 1, 0);

const comp = g => { g.userData.compartida = true; return g; };
const GEO = {
  caja: comp(new THREE.BoxGeometry(1, 1, 1)),
  tubo: comp(new THREE.CylinderGeometry(1, 1, 1, 6, 1, true)),
  disco: comp(new THREE.CylinderGeometry(1, 1, 1, 12, 1, false)),
  esfera: comp(new THREE.SphereGeometry(1, 10, 8)),
  hoja: comp((() => { const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, .42, .5, .14, 0, 1, 0, -.42, .5, .14], 3));
    g.setIndex([0, 1, 2, 0, 2, 3]); g.computeVertexNormals(); return g; })()),
};

// Trocea una longitud en piezas de «max» y un resto (si el resto es ridículo, reparte las dos últimas)
export function parte(L, max) {
  const a = []; let r = L;
  while (r > max + 1e-6) { a.push(max); r -= max; }
  if (r > 0.004) a.push(r);
  if (a.length > 1 && a[a.length - 1] < 0.12) { const s = a.pop() + a.pop(); a.push(s / 2, s / 2); }
  return a;
}
const tramos = (a, b, paso) => { const n = Math.max(1, Math.round(Math.abs(b - a) / paso)), o = []; for (let i = 0; i < n; i++) o.push([a + (b - a) * i / n, a + (b - a) * (i + 1) / n]); return o; };
export const arco = (cx, cz, r, a0, a1, n = 14) => { const o = []; for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n; o.push([cx + r * Math.cos(a), cz + r * Math.sin(a)]); } return o; };

// Caja mínima orientada de un polígono (fuerza bruta por ángulos): [largo, ancho]
function cajaMin(pts) {
  let mejor = [1e9, 1e9], area = 1e18;
  for (let d = 0; d < 180; d += 0.5) {
    const c = Math.cos(d * Math.PI / 180), s = Math.sin(d * Math.PI / 180); let a0 = 1e9, a1 = -1e9, b0 = 1e9, b1 = -1e9;
    for (const p of pts) { const u = p[0] * c + p[1] * s, v = -p[0] * s + p[1] * c; if (u < a0) a0 = u; if (u > a1) a1 = u; if (v < b0) b0 = v; if (v > b1) b1 = v; }
    const w = a1 - a0, h = b1 - b0; if (w * h < area) { area = w * h; mejor = [Math.max(w, h), Math.min(w, h)]; }
  }
  return mejor;
}

export class Kit {
  constructor(scene, M) {
    this.M = M; this.L = {}; this.cotaH = 0.9;
    for (const c of CAPAS) { const g = new THREE.Group(); g.name = c.id; g.visible = !c.apagada; scene.add(g); this.L[c.id] = g; }
    this._ini();
  }
  _ini() { this.piezas = []; this.I = new Map(); this.hojas = []; this.lineasCota = []; this.luces = []; this.R = rnd(11); this.cuenta = {}; this.modoDespiece = false; this.pivote = null;
    this.H = []; this.zonasSin = []; this.anc = null; this.sueltos = []; }
  limpiar() {
    for (const id in this.L) {
      this.L[id].traverse(o => { if (o.geometry && !o.geometry.userData.compartida) o.geometry.dispose(); if (o.isSprite) { o.material.map.dispose(); o.material.dispose(); } });
      this.L[id].clear();
    }
    this._ini();
  }
  add(capa, obj, sombra = true) { if (sombra && obj.isMesh) { obj.castShadow = true; obj.receiveShadow = true; } this.L[capa].add(obj); return obj; }
  suma(k, n = 1) { this.cuenta[k] = (this.cuenta[k] || 0) + n; }

  // ======================= MADERA: una malla por tablero =======================
  _registra(mesh, code, a, b, e, o, n3) {
    const g = mesh.geometry, n = g.attributes.position.count;
    if (!g.userData.f) g.userData.f = new Float32Array(n).fill(1);
    g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    mesh.userData = { code, a: Math.max(a, b), b: Math.min(a, b), e, tipo: o.tipo || 'tablero', base: mesh.position.clone(), n: n3,
      idx: this.piezas.length, tono: .93 + this.R() * .12, ex: o._ex, anc: o._anc || null, sin: o._sin || 'atornillado', area: o._area };
    this.piezas.push(mesh); this._color(mesh);
    return this.add(o.capa || 'madera', mesh);
  }
  _color(m, resalta = false) {
    const u = m.userData, f = m.geometry.userData.f, c = m.geometry.attributes.color;
    let r = u.tono, g = u.tono, b = u.tono;
    if (this.modoDespiece) { const p = PALETA[u.idx % PALETA.length]; r *= p[0] * 1.05; g *= p[1] * 1.05; b *= p[2] * 1.05; }
    if (resalta) { r = r * .45 + .25; g = g * .6 + .75; b = b * .6 + .65; }
    for (let i = 0; i < f.length; i++) c.setXYZ(i, r * f[i], g * f[i], b * f[i]);
    c.needsUpdate = true;
  }
  resaltar(m, si) { this._color(m, si); }
  despiece(si) {
    this.modoDespiece = si;
    for (const m of this.piezas) {
      this._color(m);
      if (si && !m.userData.linea) { const l = new THREE.LineSegments(new THREE.EdgesGeometry(m.geometry, 25), this.M.junta); m.add(l); m.userData.linea = l; }
      if (m.userData.linea) m.userData.linea.visible = si;
    }
  }
  explotar(t) {
    if (!this.pivote) { const b = new THREE.Box3(); for (const m of this.piezas) b.expandByPoint(m.userData.base); this.pivote = b.getCenter(new THREE.Vector3()); }
    for (const m of this.piezas) { const u = m.userData;
      m.position.set(u.base.x + (u.n.x * .45 + (u.base.x - this.pivote.x) * .05) * t, u.base.y + (u.n.y * .45 + (u.base.y - this.pivote.y) * .05) * t, u.base.z + (u.n.z * .45 + (u.base.z - this.pivote.z) * .05) * t); }
  }
  resumen() {
    let tableros = 0, area = 0, lamas = 0, mlLamas = 0, chapas = 0, areaChapa = 0, areaCanto = 0; const fuera = [];
    for (const m of this.piezas) { const u = m.userData;
      if (u.tipo === 'lama') { lamas++; mlLamas += u.a; } else if (u.tipo === 'chapa') { chapas++; areaChapa += u.area; } else { tableros++; area += u.a * u.b; if (u.canto) areaCanto += u.a * u.b; }
      if (u.a > MAX_L + TOL || u.b > MAX_A + TOL) fuera.push(`${u.code} (${Math.round(u.a * 1000)} x ${Math.round(u.b * 1000)})`);
    }
    return { piezas: this.piezas.length, tableros, area, lamas, mlLamas, chapas, areaChapa, areaCanto, fuera };
  }

  _uvCaja(g, sx, sz, sy, mat, princ, uvRect) {
    const m = mat.userData.mod || MOD, uv = g.attributes.uv, ou = this.R() * 9, ov = this.R() * 9, f = new Float32Array(24);
    const dims = [[sy, sz], [sy, sz], [sx, sy], [sx, sy], [sx, sz], [sx, sz]];
    for (let i = 0; i < 24; i++) {
      const cara = i >> 2, par = cara >> 1; f[i] = par === princ ? 1 : .55;
      if (uvRect && par === princ) uv.setXY(i, uvRect[0] + (uvRect[1] - uvRect[0]) * uv.getX(i), uvRect[2] + (uvRect[3] - uvRect[2]) * uv.getY(i));
      else if (uvRect) uv.setXY(i, 0.002, 0.002);
      else uv.setXY(i, uv.getX(i) * dims[cara][0] / m + ou, uv.getY(i) * dims[cara][1] / m + ov);
    }
    g.userData.f = f;
  }

  // Tablero ortogonal entre cotas de proyecto. El eje fino (grosor) se detecta solo.
  // o: { mat, eje:'x'|'y'|'z', n: ±1 sentido de la cara vista, tipo, capa, uv:[u0,u1,v0,v1], junta }
  tab(code, x0, x1, y0, y1, z0, z1, o = {}) {
    const dx = Math.abs(x1 - x0), dy = Math.abs(y1 - y0), dz = Math.abs(z1 - z0);
    const eje = o.eje || (dy <= dx && dy <= dz ? 'y' : dx <= dz ? 'x' : 'z'), J = o.junta ?? 0.002, mat = o.mat || this.M.madera;
    const sx = eje === 'x' ? dx : dx - 2 * J, sy = eje === 'y' ? dy : dy - 2 * J, sz = eje === 'z' ? dz : dz - 2 * J;
    const g = new THREE.BoxGeometry(sx, sz, sy);
    this._uvCaja(g, sx, sz, sy, mat, eje === 'x' ? 0 : eje === 'z' ? 1 : 2, o.uv);
    const mesh = new THREE.Mesh(g, mat), cx = (x0 + x1) / 2;
    mesh.position.set(cx, (z0 + z1) / 2, -(y0 + y1) / 2);
    const n3 = eje === 'x' ? new THREE.Vector3(o.n ?? (cx >= 0 ? 1 : -1), 0, 0) : eje === 'y' ? new THREE.Vector3(0, 0, -(o.n ?? -1)) : new THREE.Vector3(0, o.n ?? 1, 0);
    const [a, b, e] = eje === 'x' ? [dy, dz, dx] : eje === 'y' ? [dx, dz, dy] : [dx, dy, dz];
    const X = [Math.min(x0, x1), Math.max(x0, x1)], Y = [Math.min(y0, y1), Math.max(y0, y1)], Z = [Math.min(z0, z1), Math.max(z0, z1)];
    const oo = { ...o, _ex: { t: 'caja', c: [cx, (y0 + y1) / 2, (z0 + z1) / 2], s: [sx, sy, sz] } };
    if (o.tipo === 'lama') oo._sin = 'atornillada al cuerpo'; else if (eje === 'z') oo._sin = 'atornillado (pieza horizontal)'; else if (o.anc === false) oo._sin = o.sin || 'atornillado';
    else if (a < 0.30) oo._sin = 'atornillado a la pieza contigua (pieza estrecha)';
    else { const ns = eje === 'x' ? (o.n ?? (cx >= 0 ? 1 : -1)) : (o.n ?? -1), sd = o.anc?.s ?? -ns, T = eje === 'x' ? X : Y, U = eje === 'x' ? Y : X;
      oo._anc = { pl: eje, p: sd > 0 ? T[1] : T[0], s: sd, u0: U[0], u1: U[1], z0: Z[0], z1: Z[1] }; }
    return this._registra(mesh, code, a, b, e, oo, n3);
  }

  // Paño ortogonal despiezado en tableros ≤ 2,44 x 1,22 (vertical: 1,22 de ancho x 2,44 de alto).
  // o.us / o.vs fuerzan los anchos / altos; el resto de opciones pasa a tab().
  panelar(code, x0, x1, y0, y1, z0, z1, o = {}) {
    const dx = Math.abs(x1 - x0), dy = Math.abs(y1 - y0), dz = Math.abs(z1 - z0);
    const eje = o.eje || (dy <= dx && dy <= dz ? 'y' : dx <= dz ? 'x' : 'z');
    const [U0, U1, V0, V1] = eje === 'y' ? [x0, x1, z0, z1] : eje === 'x' ? [y0, y1, z0, z1] : [x0, x1, y0, y1];
    const LU = Math.abs(U1 - U0), LV = Math.abs(V1 - V0), sU = Math.sign(U1 - U0) || 1, sV = Math.sign(V1 - V0) || 1;
    const ajusta = (arr, L) => { const a = []; let r = L; for (const v of arr) { if (r <= 0.004) break; a.push(Math.min(v, r)); r -= v; } return r > 0.004 ? a.concat(parte(r, arr[arr.length - 1])) : a; };
    const us = o.us ? ajusta(o.us, LU) : parte(LU, o.maxU ?? (o.vertical ? MAX_A : MAX_L));
    const vs = o.vs ? ajusta(o.vs, LV) : parte(LV, o.maxV ?? (o.vertical ? MAX_L : MAX_A));
    const n = us.length * vs.length, out = []; let k = 0, v = V0;
    for (const dv of vs) { let u = U0;
      for (const du of us) { k++; const c = n > 1 ? `${code} · ${k}/${n}` : code, u2 = u + sU * du, v2 = v + sV * dv, oo = { ...o, eje };
        out.push(eje === 'y' ? this.tab(c, u, u2, y0, y1, v, v2, oo) : eje === 'x' ? this.tab(c, x0, x1, u, u2, v, v2, oo) : this.tab(c, u, u2, v, v2, z0, z1, oo));
        u = u2; }
      v = v + sV * dv; }
    return out;
  }

  // Pieza recortada (polígono en x / altura) de grosor g con la cara vista en o.y mirando al frente
  forma(code, pts, g, o = {}) {
    const mat = o.mat || this.M.madera, s = new THREE.Shape(pts.map(p => new THREE.Vector2(p[0], p[1])));
    for (const h of o.huecos || []) s.holes.push(new THREE.Path(h.map(p => new THREE.Vector2(p[0], p[1]))));
    const geo = new THREE.ExtrudeGeometry(s, { depth: g, bevelEnabled: false });
    const m = mat.userData.mod || MOD, uv = geo.attributes.uv, ou = o.sinDesfase ? 0 : this.R() * 9, ov = o.sinDesfase ? 0 : this.R() * 9;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / m + ou, uv.getY(i) / m + ov);
    const f = new Float32Array(uv.count).fill(1), lat = geo.groups[1];
    if (lat) for (let i = lat.start; i < lat.start + lat.count; i++) f[i] = .55;
    geo.userData.f = f;
    let mesh;
    if (o.mats) mesh = new THREE.Mesh(geo, o.mats); else { geo.clearGroups(); mesh = new THREE.Mesh(geo, mat); }
    mesh.position.set(0, 0, -(o.y || 0) - g);
    const nn = o.n || [0, -1, 0], [a, b] = o.nominal || cajaMin(pts);
    const oo = { ...o, _ex: { t: 'poli', pts, huecos: o.huecos || [], y: o.y || 0, g }, _sin: o.sin || 'bastidor propio', _area: areaPoli(pts) };
    if (o.anc) { const xs = pts.map(q => q[0]), zs = pts.map(q => q[1]); const sd = o.anc.s ?? 1; oo._anc = { pl: 'y', p: sd > 0 ? (o.y || 0) + g : (o.y || 0), s: sd, u0: Math.min(...xs), u1: Math.max(...xs), z0: o.anc.z0 ?? Math.min(...zs), z1: o.anc.z1 ?? Math.max(...zs) }; }
    return this._registra(mesh, code, a, b, g, oo, new THREE.Vector3(nn[0], nn[2], -nn[1]));
  }

  // Tablero curvado (canto de un aro de eje y): radio R, ángulos a0..a1 en el plano x / altura
  curva(code, R, a0, a1, yA, yB, zc, o = {}) {
    const h = Math.abs(yB - yA), mat = o.mat || this.M.madera, L = R * Math.abs(a1 - a0);
    const geo = new THREE.CylinderGeometry(R, R, h - 0.004, 10, 1, true, a0 + Math.PI / 2, a1 - a0 - 0.004 / R); geo.rotateX(Math.PI / 2);
    const uv = geo.attributes.uv, ou = this.R() * 9, ov = this.R() * 9;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * L / MOD + ou, uv.getY(i) * h / MOD + ov);
    const mesh = new THREE.Mesh(geo, mat); mesh.position.set(0, zc, -(yA + yB) / 2);
    const am = (a0 + a1) / 2, s = o.dentro ? -1 : 1;
    const Rb = o.dentro ? R + 0.018 : R - 0.018, np = 10, pts = [];
    for (let i = 0; i <= np; i++) { const a = a0 + (a1 - a0) * i / np; pts.push([R * Math.cos(a), zc + R * Math.sin(a)]); }
    for (let i = np; i >= 0; i--) { const a = a0 + (a1 - a0) * i / np; pts.push([Rb * Math.cos(a), zc + Rb * Math.sin(a)]); }
    const m = this._registra(mesh, code, L, h, 0.018, { ...o, _ex: { t: 'poli', pts, huecos: [], y: Math.min(yA, yB) + 0.002, g: h - 0.004 }, _sin: 'atornillado al bastidor (canto)' }, new THREE.Vector3(Math.cos(am) * s, Math.sin(am) * s, 0));
    m.userData.canto = true; return m;
  }

  // Tablero girado en el plano x / altura (cantos inclinados): largo L según el ángulo, fondo d según y
  tabGirado(code, L, d, c, ang, o = {}) {
    const mat = o.mat || this.M.madera, t = 0.018, g = new THREE.BoxGeometry(L - 0.004, t, d - 0.004);
    this._uvCaja(g, L, t, d, mat, 1);
    const mesh = new THREE.Mesh(g, mat); mesh.position.set(c[0], c[2], -c[1]); mesh.rotation.z = ang;
    const s = o.n ?? 1;
    const ca = Math.cos(ang), sa = Math.sin(ang), hl = L / 2 - 0.002, ht = t / 2, pts = [[-hl, -ht], [hl, -ht], [hl, ht], [-hl, ht]].map(([a, b]) => [c[0] + a * ca - b * sa, c[2] + a * sa + b * ca]);
    const m = this._registra(mesh, code, L, d, t, { ...o, _ex: { t: 'poli', pts, huecos: [], y: c[1] - d / 2 + 0.002, g: d - 0.004 }, _sin: 'atornillado al bastidor (canto)' }, new THREE.Vector3(-Math.sin(ang) * s, Math.cos(ang) * s, 0));
    m.userData.canto = true; return m;
  }

  // ======================= PIEZAS GENÉRICAS =======================
  caja(capa, mat, x0, x1, y0, y1, z0, z1, sombra = true) {
    const w = Math.abs(x1 - x0), d = Math.abs(y1 - y0), h = Math.abs(z1 - z0), g = new THREE.BoxGeometry(w, h, d);
    if (mat.userData.mod) { const m = mat.userData.mod, uv = g.attributes.uv, dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
      for (let i = 0; i < 24; i++) { const f = dims[i >> 2]; uv.setXY(i, uv.getX(i) * f[0] / m, uv.getY(i) * f[1] / m); } }
    const o = new THREE.Mesh(g, mat); o.position.set((x0 + x1) / 2, (z0 + z1) / 2, -(y0 + y1) / 2);
    return this.add(capa, o, sombra);
  }
  plano(capa, mat, xc, y, zc, w, h, trasera = false) {
    const o = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat); o.position.set(xc, zc, -y); if (trasera) o.rotation.y = Math.PI;
    return this.add(capa, o, false);
  }
  // Pantalla LED (UV en metros para la retícula de módulos de 0,50)
  led(x0, x1, y0, y1, z0, z1) {
    const w = Math.abs(x1 - x0), d = Math.abs(y1 - y0), h = Math.abs(z1 - z0), g = new THREE.BoxGeometry(w, h, d), uv = g.attributes.uv;
    const dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]], o = Math.floor(this.R() * 40) * .5;
    for (let i = 0; i < 24; i++) { const f = dims[i >> 2]; uv.setXY(i, uv.getX(i) * f[0] + o, uv.getY(i) * f[1] + o); }
    const m = new THREE.Mesh(g, this.M.led); m.position.set((x0 + x1) / 2, (z0 + z1) / 2, -(y0 + y1) / 2);
    this.suma('led', Math.max(w, d) * h);
    return this.add('led', m, false);
  }
  // Paño plano de tela en un plano x = cte (polígono en y / altura): testeros, paños de escalera
  lona(capa, mat, pts, x) {
    const g = new THREE.ShapeGeometry(new THREE.Shape(pts.map(p => new THREE.Vector2(p[0], p[1])))), uv = g.attributes.uv, m = mat.userData.mod || 1;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / m, uv.getY(i) / m);
    const o = new THREE.Mesh(g, mat); o.rotation.y = Math.PI / 2; o.position.set(x, 0, 0);
    return this.add(capa, o);
  }
  // Igual que lona() pero en un plano y = cte (polígono en x / altura)
  lonaY(capa, mat, pts, y) {
    const g = new THREE.ShapeGeometry(new THREE.Shape(pts.map(p => new THREE.Vector2(p[0], p[1])))), uv = g.attributes.uv, m = mat.userData.mod || 1;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / m, uv.getY(i) / m);
    const o = new THREE.Mesh(g, mat); o.position.set(0, 0, -y); return this.add(capa, o);
  }
  // Escalera lateral: baja hacia fuera en x desde el canto de la grada; paño negro a los dos lados
  escaleraLat(s, xCanto, largo, y0, y1, z) {
    const n = Math.round(z / 0.2), xp = s * (xCanto + largo);
    this.escalera({ x: xp, y: (y0 + y1) / 2, eje: 'x', sent: -s, ancho: y1 - y0 - 0.14, z1: z, n, huella: largo / n });
    for (const y of [y0 + 0.01, y1 - 0.01]) this.lonaY('textil', this.M.textil, [[s * xCanto, z - 0.35], [xp, 0.18], [xp, 1.15], [s * xCanto, z + 0.94]], y);
  }
  // Faldón con ligera caída (pliegues) entre dos puntos en planta
  faldon(capa, mat, ax, ay, bx, by, z0, z1, pliegue = 0.035) {
    const L = Math.hypot(bx - ax, by - ay), H = z1 - z0, n = Math.max(2, Math.round(L / 0.14));
    const g = new THREE.PlaneGeometry(L, H, n, 2), p = g.attributes.position, uv = g.attributes.uv, m = mat.userData.mod || 1;
    for (let i = 0; i < p.count; i++) { const t = (p.getY(i) / H + .5);                                  // 0 abajo, 1 arriba
      p.setZ(i, Math.sin(p.getX(i) / 0.3 * 6.283 + Math.sin(p.getX(i) * 1.7) * 2) * pliegue * (1.15 - t));
      uv.setXY(i, uv.getX(i) * L / m, uv.getY(i) * H / m); }
    g.computeVertexNormals();
    const o = new THREE.Mesh(g, mat); o.rotation.y = Math.atan2(by - ay, bx - ax); o.position.set((ax + bx) / 2, (z0 + z1) / 2, -(ay + by) / 2);
    return this.add(capa, o);
  }
  cordon(pts, radio = 0.05) {
    const v = pts.map(p => new THREE.Vector3(p[0], p[2], -p[1]));
    const c = v.length > 2 ? new THREE.CatmullRomCurve3(v, false, 'centripetal') : new THREE.LineCurve3(v[0], v[1]);
    let L = 0; for (let i = 1; i < v.length; i++) L += v[i].distanceTo(v[i - 1]); this.suma('cordon', L);
    return this.add('led', new THREE.Mesh(new THREE.TubeGeometry(c, v.length > 2 ? v.length * 2 : 1, radio, 6, false), this.M.ambar), false);
  }

  // ======================= INSTANCIADOS =======================
  inst(clave, capa, geo, mat, sombra = true) {
    const kk = clave + '|' + capa; let e = this.I.get(kk); if (!e) { e = { capa, geo, mat, sombra, ms: [] }; this.I.set(kk, e); } return e;
  }
  _m(cx, cy, cz, sx, sy, sz, e) {
    const q = new THREE.Quaternion(); if (e) q.setFromEuler(e);
    return new THREE.Matrix4().compose(new THREE.Vector3(cx, cz, -cy), q, new THREE.Vector3(sx, sy, sz));
  }
  ibox(clave, capa, mat, x0, x1, y0, y1, z0, z1, sombra = true) {
    this.inst(clave, capa, GEO.caja, mat, sombra).ms.push(this._m((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, Math.abs(x1 - x0), Math.abs(z1 - z0), Math.abs(y1 - y0)));
  }
  // caja instanciada girada: centro de proyecto, tamaño three [X, Y, Z] y Euler three
  iboxG(clave, capa, mat, c, s, e) { this.inst(clave, capa, GEO.caja, mat).ms.push(this._m(c[0], c[1], c[2], s[0], s[1], s[2], e)); }
  cil(clave, capa, mat, a, b, r, geo = GEO.tubo, sombra = true) {
    if (typeof geo === 'string') geo = GEO[geo];
    const va = new THREE.Vector3(a[0], a[2], -a[1]), vb = new THREE.Vector3(b[0], b[2], -b[1]), d = vb.clone().sub(va), L = d.length();
    const q = new THREE.Quaternion().setFromUnitVectors(Y3, d.normalize());
    this.inst(clave, capa, geo, mat, sombra).ms.push(new THREE.Matrix4().compose(va.add(vb).multiplyScalar(.5), q, new THREE.Vector3(r, L, r)));
  }
  esfera(clave, capa, mat, p, r) { this.inst(clave, capa, GEO.esfera, mat).ms.push(this._m(p[0], p[1], p[2], r, r, r)); }
  tubo(a, b, r = 0.024) { this.cil('tubo', 'layher', this.M.galva, a, b, r); }
  // Horizontal de Layher que puede llevar grapas: queda registrado con sus nudos (verticales) para respetar la roseta
  horiz(a, b, r = 0.021, nodos = []) {
    this.tubo(a, b, r);
    if (Math.abs(a[2] - b[2]) > 0.001) return;
    if (Math.abs(a[1] - b[1]) < 0.001) this.H.push({ dir: 'x', c: a[1], z: a[2], a: Math.min(a[0], b[0]), b: Math.max(a[0], b[0]), nodos });
    else if (Math.abs(a[0] - b[0]) < 0.001) this.H.push({ dir: 'y', c: a[0], z: a[2], a: Math.min(a[1], b[1]), b: Math.max(a[1], b[1]), nodos });
  }
  // Barandilla Layher detrás de una fila de burladeros: postes cada 2,07 y dos horizontales con el eje a 135 del dorso
  barandal(x0, x1, y, zPie) {
    const yt = y + 0.018 + 0.135, n = Math.max(1, Math.round((x1 - x0) / PASO)), xs = [];
    for (let i = 0; i <= n; i++) { const x = x0 + 0.035 + (x1 - x0 - 0.07) * i / n; xs.push(x);
      this.tubo([x, yt, zPie - 0.04], [x, yt, zPie + 1.56]); this.tubo([x, yt, zPie + 1.50], [x, yt + 0.75, zPie], 0.02); }
    for (const z of [zPie + 0.16, zPie + 1.48]) this.horiz([xs[0], yt, z], [xs[n], yt, z], 0.021, xs);
  }
  // Logo de chapa perforada óxido (misma silueta que el símbolo del pórtico), de altura «alto», con la base en z0 y la cara vista en y
  logo(xc, y, z0, alto, extr = 0.11, cara = -1) {
    const S = simbolo(), k = alto / SIM.H, sh = new THREE.Shape(S.ext.map(p => new THREE.Vector2(p[0] * k, p[1] * k)));
    for (const h of S.huecos) sh.holes.push(new THREE.Path(h.map(p => new THREE.Vector2(p[0] * k, p[1] * k))));
    const g = new THREE.ExtrudeGeometry(sh, { depth: extr, bevelEnabled: false, curveSegments: 4 }), uv = g.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / 0.12, uv.getY(i) / 0.12);
    const m = new THREE.Mesh(g, this.M.oxido); m.position.set(xc, z0, cara < 0 ? -y : -y - extr); m.userData.nombre = `Logo Alma ${Math.round(SIM.W * k * 1000)} x ${Math.round(alto * 1000)}`;
    this.suma('logos'); return this.add('madera', m);
  }
  ollao(p, eje = 'y') { const d = 0.012; this.cil('ollao', 'textil', this.M.galva, p, eje === 'y' ? [p[0], p[1] - d, p[2]] : eje === 'x' ? [p[0] + d, p[1], p[2]] : [p[0], p[1], p[2] + d], 0.035, GEO.disco, false); }

  // Bloque Layher: verticales Ø48 en cada nudo, horizontales por niveles, diagonales y bases
  layher(x0, x1, y0, y1, z0, z1, { paso = PASO, nivel = 2.0, niveles = null, interior = true, diag = true } = {}) {
    const nx = Math.max(1, Math.round((x1 - x0) / paso)), ny = Math.max(1, Math.round((y1 - y0) / paso));
    const xs = [], ys = []; for (let i = 0; i <= nx; i++) xs.push(x0 + (x1 - x0) * i / nx); for (let j = 0; j <= ny; j++) ys.push(y0 + (y1 - y0) * j / ny);
    let zs = niveles; if (!zs) { zs = []; for (let z = z0 + Math.min(.3, (z1 - z0) / 3); z < z1 - .25; z += nivel) zs.push(z); zs.push(z1 - 0.06); }
    for (let i = 0; i <= nx; i++) for (let j = 0; j <= ny; j++) {
      const borde = i === 0 || i === nx || j === 0 || j === ny; if (!borde && !interior) continue;
      this.tubo([xs[i], ys[j], z0 + 0.03], [xs[i], ys[j], z1]);
      if (z0 < 0.02) this.cil('base', 'layher', this.M.galva, [xs[i], ys[j], 0], [xs[i], ys[j], 0.025], 0.085, GEO.disco);
    }
    for (const z of zs) {
      for (let j = 0; j <= ny; j++) if (interior || j === 0 || j === ny) this.horiz([x0, ys[j], z], [x1, ys[j], z], 0.021, xs);
      for (let i = 0; i <= nx; i++) if (interior || i === 0 || i === nx) this.horiz([xs[i], y0, z], [xs[i], y1, z], 0.021, ys);
    }
    if (diag) for (let k = 0; k < zs.length - 1; k++) {
      for (let i = k % 2; i < nx; i += 3) for (const y of [y0, y1]) this.tubo([xs[i], y, zs[k]], [xs[i + 1], y, zs[k + 1]], 0.02);
      for (let j = k % 2; j < ny; j += 3) for (const x of [x0, x1]) this.tubo([x, ys[j], zs[k]], [x, ys[j + 1], zs[k + 1]], 0.02);
    }
  }
  // Tarima en plataformas de 2,07 con junta
  tarima(x0, x1, y0, y1, z) {
    for (const [a, b] of tramos(x0, x1, PASO)) for (const [c, d] of tramos(y0, y1, PASO)) {
      this.ibox('plat', 'layher', this.M.fenolica, a + .004, b - .004, c + .004, d - .004, z - 0.09, z); this.suma('plataformas'); }
  }
  // Barandilla con postes cada 2,07, pasamanos y rodapié intermedio; con funda de textil módulo a módulo si se pide
  baranda(ax, ay, bx, by, z, { h = 1.10, funda = false, lado = 1, capaFunda = 'textil', mat = null } = {}) {
    const L = Math.hypot(bx - ax, by - ay), n = Math.max(1, Math.round(L / PASO)), enX = Math.abs(bx - ax) > Math.abs(by - ay);
    const nod = [];
    for (let i = 0; i <= n; i++) { const x = ax + (bx - ax) * i / n, y = ay + (by - ay) * i / n; this.tubo([x, y, z], [x, y, z + h], 0.022); nod.push(enX ? x : y); }
    this.horiz([ax, ay, z + h], [bx, by, z + h], 0.022, nod); this.horiz([ax, ay, z + h / 2], [bx, by, z + h / 2], 0.018, nod);
    if (funda) for (let i = 0; i < n; i++) {
      const xa = ax + (bx - ax) * i / n, xb = ax + (bx - ax) * (i + 1) / n, ya = ay + (by - ay) * i / n, yb = ay + (by - ay) * (i + 1) / n, s = 0.03 * lado;
      if (enX) this.ibox('funda' + capaFunda, capaFunda, mat || this.M.funda, xa + .01, xb - .01, ya - s - .008, ya - s + .008, z + 0.02, z + h + 0.02);
      else this.ibox('funda' + capaFunda, capaFunda, mat || this.M.funda, xa + s - .008, xa + s + .008, ya + .01 * Math.sign(yb - ya), yb - .01 * Math.sign(yb - ya), z + 0.02, z + h + 0.02);
      this.suma('fundas'); this.suma('m2fundas', L / n * h);
    }
  }
  // Escalera de peldaños reales con zancas y pasamanos. (x, y) = centro del arranque; sube según el eje y sentido dados
  escalera({ x, y, eje = 'y', sent = 1, ancho = 1.6, z0 = 0, z1, n, huella = 0.29 }) {
    const P = (s, t, z) => eje === 'y' ? [x + t, y + sent * s, z] : [x + sent * s, y + t, z];
    for (let i = 0; i < n; i++) { const z = z0 + (z1 - z0) * (i + 1) / n, s0 = i * huella, s1 = (i + 1) * huella + 0.02, a = P(s0, -ancho / 2, z - 0.045), b = P(s1, ancho / 2, z);
      this.ibox('peld', 'layher', this.M.fenolica, a[0], b[0], a[1], b[1], a[2], b[2]); }
    const largo = n * huella;
    for (const t of [-ancho / 2, ancho / 2]) {
      this.cil('zanca', 'layher', this.M.galva, P(-0.1, t, z0), P(largo, t, z1 - 0.06), 0.045);
      this.tubo(P(0, t, z0 + 1.0), P(largo, t, z1 + 1.0), 0.02);
      for (let i = 0; i <= 3; i++) { const s = largo * i / 3, zb = z0 + (z1 - z0) * i / 3; this.tubo(P(s, t, zb), P(s, t, zb + 1.0), 0.02); }
    }
    this.suma('peldaños', n);
  }

  // ======================= VEGETACIÓN (hojas instanciadas) =======================
  vegCorrida(x0, x1, y, z, { fondo = 0.3, alto = 0.45, dens = 70, cae = 0.5 } = {}) {
    const n = Math.round(Math.abs(x1 - x0) * dens), R = this.R;
    for (let i = 0; i < n; i++) { const c = R() < .3 ? -R() * cae : R() * alto;
      this.hojas.push([x0 + (x1 - x0) * R(), y + (R() - .5) * fondo - (c < 0 ? fondo * .45 : 0), z + c, .13 + R() * .15]); }
  }
  vegCascada(x, y0, y1, zTop, largo, n = 700, ancho = 0.4) {
    const R = this.R;
    for (let i = 0; i < n; i++) { const t = Math.pow(R(), 1.9);                                           // densa arriba, se aclara al caer
      this.hojas.push([x + (R() - .5) * ancho * (1 - .45 * t), y0 + (y1 - y0) * R(), zTop - t * largo, (.16 + R() * .16) * (1 - .35 * t)]); }
  }
  vegMata(x, y, z, radio, n = 350) {
    const R = this.R;
    for (let i = 0; i < n; i++) { const a = R() * 6.283, q = Math.sqrt(R()) * radio; this.hojas.push([x + Math.cos(a) * q, y + Math.sin(a) * q, z + R() * radio * .8 - (q > radio * .7 ? R() * radio * 1.2 : 0), .15 + R() * .17]); }
  }

  // ======================= REFERENCIAS =======================
  // Cabeza móvil simplificada: base + yugo + cabeza (colgada si cuelga = true)
  cabeza(x, y, z, cuelga = false, giro = 0) {
    const s = cuelga ? -1 : 1, N = this.M.negro;
    this.ibox('negro', 'ref', N, x - .16, x + .16, y - .14, y + .14, z, z + s * .10);
    for (const d of [-.15, .15]) this.ibox('negro', 'ref', N, x + d - .025, x + d + .025, y - .05, y + .05, z + s * .10, z + s * .40);
    this.iboxG('negro', 'ref', N, [x, y, z + s * .30], [.24, .30, .22], new THREE.Euler(.5 * s + giro, 0, 0));
    this.cil('lente', 'ref', this.M.foco, [x, y - .10, z + s * .30 - .14 * s * .4 - 0.06], [x, y - .16, z + s * .30 - .16 * s * .4 - 0.09], 0.085, GEO.disco, false);
    this.suma('focos');
  }

  // ======================= COTAS =======================
  _sprite(txt, p, alto) {
    const c = document.createElement('canvas'), g = c.getContext('2d'), F = 44; g.font = `600 ${F}px Bahnschrift, "Segoe UI", Arial, sans-serif`;
    const w = Math.ceil(g.measureText(txt).width) + 28; c.width = w; c.height = 64;
    g.font = `600 ${F}px Bahnschrift, "Segoe UI", Arial, sans-serif`; g.fillStyle = 'rgba(17,17,19,.86)'; g.beginPath(); g.roundRect(0, 0, w, 64, 10); g.fill();
    g.fillStyle = '#06F4D9'; g.textBaseline = 'middle'; g.textAlign = 'center'; g.fillText(txt, w / 2, 35);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthTest: false, transparent: true, toneMapped: false }));
    s.scale.set(alto * w / 64, alto, 1); s.position.set(p[0], p[2], -p[1]); s.renderOrder = 10;
    this.L.cotas.add(s);
  }
  // Cota entre dos puntos de proyecto, con testigos en los extremos
  cota(a, b, txt, d = [0, 0, 0]) {
    const A = [a[0] + d[0], a[1] + d[1], a[2] + d[2]], B = [b[0] + d[0], b[1] + d[1], b[2] + d[2]], l = this.lineasCota;
    l.push(A[0], A[2], -A[1], B[0], B[2], -B[1], a[0], a[2], -a[1], A[0], A[2], -A[1], b[0], b[2], -b[1], B[0], B[2], -B[1]);
    this._sprite(txt, [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2, (A[2] + B[2]) / 2], this.cotaH);
  }
  nivel(p, txt) { this.lineasCota.push(p[0] - .6, p[2], -p[1], p[0] + .6, p[2], -p[1]); this._sprite(txt, [p[0], p[1], p[2] + this.cotaH * .75], this.cotaH * .85); }

  // ======================= CIERRE =======================
  cerrar() {
    this.anc = anclar(this);
    for (const e of this.I.values()) {
      const im = new THREE.InstancedMesh(e.geo, e.mat, e.ms.length);
      e.ms.forEach((m, i) => im.setMatrixAt(i, m)); im.instanceMatrix.needsUpdate = true;
      im.userData.clave = [...this.I.entries()].find(q => q[1] === e)[0];
      this.add(e.capa, im, e.sombra); if (!e.sombra) { im.castShadow = false; im.receiveShadow = false; }
    }
    if (this.hojas.length) {
      const im = new THREE.InstancedMesh(GEO.hoja, this.M.hoja, this.hojas.length), R = this.R;
      const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), c = new THREE.Color(), v = new THREE.Vector3(), s = new THREE.Vector3();
      this.hojas.forEach((h, i) => {
        e.set(R() * 2.6 - 2.0, R() * 6.283, (R() - .5) * 1.2, 'YXZ'); q.setFromEuler(e);
        m.compose(v.set(h[0], h[2], -h[1]), q, s.set(h[3] * (.7 + R() * .5), h[3] * 1.5, h[3]));
        im.setMatrixAt(i, m); c.setHSL(.24 + R() * .12, .42 + R() * .3, .13 + R() * .2); im.setColorAt(i, c);
      });
      im.instanceColor.needsUpdate = true; im.castShadow = true; im.receiveShadow = true;
      this.L.veg.add(im); this.suma('hojas', this.hojas.length);
    }
    if (this.lineasCota.length) {
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.lineasCota, 3));
      const l = new THREE.LineSegments(g, this.M.cota); l.renderOrder = 9; this.L.cotas.add(l);
    }
    if (this.modoDespiece) this.despiece(true);
  }

  // ======================= BURLADEROS =======================
  // Tablero de 1,62 de alto con el pie en zPie y la cara vista en y (mira al frente).
  // '01' = 4,14 en 4 piezas con la pastilla recortada y pantalla 4,00 x 1,00 detrás · '02' = 2,07 · '03' = 2,12 · '04' = 4,14 liso
  // 'marco' = marco 4,14 x 1,62 con pantalla 4 x 1 dentro
  burladero(tipo, xc, y, zPie, cod, solo = false, lg = [0.36, 1.06, 0.15]) {
    const W = { '01': 4.14, '02': 2.07, '03': 2.12, '04': 4.14, marco: 4.14 }[tipo], H = 1.62, g = 0.018, x0 = xc - W / 2, x1 = xc + W / 2, xj = x0 + 2.44;
    if (tipo === '01') {
      const zc = zPie + 0.82, r = 0.40, cl = xc - 1.5, cr = xc + 1.5, J = 0.002, an = { anc: true, sin: '' };
      this.forma(`${cod} · 1/4`, [[x0 + J, zPie + J], [xj - J, zPie + J], [xj - J, zc - r], ...arco(cl, zc, r, -Math.PI / 2, -Math.PI * 1.5), [x0 + J, zPie + 1.22 - J]], g, { y, nominal: [2.44, 1.22], ...an });
      this.forma(`${cod} · 2/4`, [[xj + J, zPie + J], [x1 - J, zPie + J], [x1 - J, zPie + 1.22 - J], ...arco(cr, zc, r, Math.PI / 2, -Math.PI / 2), [xj + J, zc - r]], g, { y, nominal: [1.70, 1.22], ...an });
      this.tab(`${cod} · 3/4`, x0, xj, y, y + g, zPie + 1.22, zPie + H); this.tab(`${cod} · 4/4`, xj, x1, y, y + g, zPie + 1.22, zPie + H);
      this.ibox('negro', 'led', this.M.negro, xc - 2.03, xc + 2.03, y + 0.07, y + 0.10, zPie + 0.29, zPie + 1.35);
      this.led(xc - 2, xc + 2, y + 0.04, y + 0.07, zPie + 0.32, zPie + 1.32);
      this.zonasSin.push([xc - 2.03, xc + 2.03, y + 0.019, y + 0.12, zPie + 0.27, zPie + 1.37]);
    } else if (tipo === 'marco') {
      const zb = zPie + 0.31, zt = zPie + 1.31;
      this.panelar(`${cod} · peana`, x0, x1, y, y + g, zPie, zb, { us: [2.44, 1.70] }); this.panelar(`${cod} · cabecero`, x0, x1, y, y + g, zt, zPie + H, { us: [2.44, 1.70] });
      this.tab(`${cod} · montante izq.`, x0, x0 + 0.07, y, y + g, zb, zt); this.tab(`${cod} · montante dcho.`, x1 - 0.07, x1, y, y + g, zb, zt);
      this.led(xc - 2, xc + 2, y + 0.02, y + 0.05, zb, zt);
      this.zonasSin.push([xc - 2.03, xc + 2.03, y + 0.019, y + 0.12, zb - 0.02, zt + 0.02]);
    } else this.panelar(cod, x0, x1, y, y + g, zPie, zPie + H, { us: tipo === '04' ? [2.44, 1.70] : [W], vs: [1.22, 0.40] });
    if (solo) this.barandal(x0, x1, y, zPie);
    if (tipo === '02' || tipo === '04') this.logo(xc, y, zPie + lg[0], lg[1], lg[2]);               // VIP: 0,84 x 1,06 · escenario: 0,63 x 0,79
    return W;
  }
  // Fila de burladeros centrada en x = 0, con jardinera y vegetación en la coronación. zPie: una cota o una por pieza
  filaBurladeros(tipos, y, zPie, pref = 'BUR', lg) {
    const an = { '01': 4.14, '02': 2.07, '03': 2.12, '04': 4.14 }, total = tipos.reduce((a, t) => a + an[t], 0), cnt = {}, zs = tipos.map((_, i) => Array.isArray(zPie) ? zPie[i] : zPie), gr = []; let x = -total / 2;
    tipos.forEach((t, i) => { cnt[t] = (cnt[t] || 0) + 1; this.burladero(t, x + an[t] / 2, y, zs[i], `${pref}-${t} nº ${cnt[t]}`, false, lg);
      const g = gr[gr.length - 1]; if (g && g.z === zs[i]) g.b = x + an[t]; else gr.push({ a: x, b: x + an[t], z: zs[i] }); x += an[t]; });
    for (const g of gr) { const zc = g.z + 1.62;
      this.barandal(g.a, g.b, y, g.z);
      for (const [a, b] of tramos(g.a, g.b, PASO)) this.ibox('jard', 'veg', this.M.jardinera, a + .01, b - .01, y + 0.02, y + 0.30, zc - 0.02, zc + 0.16);
      this.vegCorrida(g.a, g.b, y + 0.16, zc + 0.14); }
    this.suma('mlVeg', total);
    return total;
  }
}
