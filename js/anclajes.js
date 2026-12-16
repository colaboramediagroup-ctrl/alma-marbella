// Anclaje de la madera al Layher con el «gancho tubo 48 con ala perforada» (el de MICE):
// el gancho cuelga de un horizontal; su ala queda a 135 mm del eje del tubo y ahí va un montante de listón 40 x 40
// atornillado al dorso del tablero. Si el dorso no queda a 135, el montante se separa con brazos de listón.
import * as THREE from 'three';

export const ALA = 0.135, MEDIA = 0.075, ROSETA = 0.16, BORDE = 0.07, D_MAX = 0.60, EXT = 1.5, BARRA = 2.44;
const TOL = 0.006, M40 = 0.04;

// ---------- Geometría ligera del gancho (ejes del gancho: x hacia el ala, y a lo ancho, z arriba; metros) ----------
// Contorno de gancho_tubo.rb con los arcos aligerados; dos pletinas de 4 mm, separadores y tornillo M10.
function contorno() {
  const arc = (cx, cz, r, a0, a1, n) => { const o = []; for (let i = 0; i <= n; i++) { const a = (a0 + (a1 - a0) * i / n) * Math.PI / 180; o.push([cx + r * Math.cos(a), cz + r * Math.sin(a)]); } return o; };
  return [[6, 0], [27, 0], [27, 50], ...arc(52, 50, 25, 180, 0, 8).slice(1), [77, 8], ...arc(85, 8, 8, 180, 270, 2).slice(1),
    [147, 0], [147, -20], [187, -20], [187, 120], [147, 120], [147, 100], [15, 100], [0, 85], [0, 6], ...arc(6, 6, 6, 180, 270, 2).slice(1, -1)];
}
let GEO_GANCHO = null;
export function geoGancho() {
  if (GEO_GANCHO) return GEO_GANCHO;
  const pos = [], nor = [];
  const mete = (g, f, gira = false) => { const n = g.index ? g.toNonIndexed() : g, p = n.attributes.position, q = n.attributes.normal, v = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) { const j = gira && i % 3 ? i + (i % 3 === 1 ? 1 : -1) : i;                    // el cambio de ejes es una simetría: se invierte el sentido del triángulo
      f(v.fromBufferAttribute(p, j), false); pos.push(v.x, v.y, v.z); f(v.fromBufferAttribute(q, j), true); nor.push(v.x, v.y, v.z); } n.dispose(); if (n !== g) g.dispose(); };
  const sh = new THREE.Shape(contorno().map(p => new THREE.Vector2(p[0] / 1000, p[1] / 1000)));
  for (const y0 of [0, 0.048]) mete(new THREE.ExtrudeGeometry(sh, { depth: 0.004, bevelEnabled: false }), (v, n) => { const z = v.y; v.y = v.z + (n ? 0 : y0); v.z = z; }, true);   // (x, z, grosor) -> (x, y, z)
  for (const [x0, z0, x1, z1] of [[85, 15, 89, 90], [135, 15, 139, 90]])
    mete(new THREE.BoxGeometry((x1 - x0) / 1000, 0.044, (z1 - z0) / 1000), (v, n) => { if (!n) v.set(v.x + (x0 + x1) / 2000, v.y + 0.026, v.z + (z0 + z1) / 2000); });
  mete(new THREE.CylinderGeometry(0.005, 0.005, 0.074, 6), (v, n) => { if (!n) v.set(v.x + 0.045, v.y + 0.015, v.z + 0.088); });                           // caña M10
  mete(new THREE.CylinderGeometry(0.0092, 0.0092, 0.0064, 6), (v, n) => { if (!n) v.set(v.x + 0.045, v.y + 0.0552, v.z + 0.088); });                      // cabeza
  mete(new THREE.CylinderGeometry(0.0092, 0.0092, 0.008, 6), (v, n) => { if (!n) v.set(v.x + 0.045, v.y - 0.0065, v.z + 0.088); });                       // tuerca
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.userData.compartida = true; g.userData.gancho = true;
  return (GEO_GANCHO = g);
}

const v3 = (x, y, z) => new THREE.Vector3(x, z, -y);
// Matriz del gancho: punto del eje del tubo (proyecto) y dirección horizontal hacia el ala (proyecto)
export function matGancho(p, d) {
  const bx = v3(d[0], d[1], 0), bz = new THREE.Vector3(0, 1, 0), by = v3(-d[1], d[0], 0);
  const o = v3(p[0], p[1], p[2]).addScaledVector(bx, -0.052).addScaledVector(by, -0.026).addScaledVector(bz, -0.0508);
  return new THREE.Matrix4().makeBasis(bx, by, bz).setPosition(o);
}

// ---------- Colocación ----------
export function anclar(k) {
  const R = { grapas: 0, ml: 0, tramos: 0, brazos: 0, mlBrazos: 0, conGrapa: 0, porMontante: 0, sinDecision: 0, sinTubo: 0, listaSinTubo: [], ganchos: [], montantes: [], brazosL: [] };
  const mm = v => Math.round(v * 1000), cols = new Map();
  for (const m of k.piezas) { const u = m.userData;
    if (!u.anc) { u.estado = 'no'; R.sinDecision++; continue; }
    const a = u.anc, key = [a.pl, mm(a.p), a.s, mm(a.u0), mm(a.u1)].join('|');
    if (!cols.has(key)) cols.set(key, []); cols.get(key).push(m); u.grapas = 0; u.estado = 'sinTubo';
  }
  const caja = (pl, u0, u1, d0, d1, z0, z1) => pl === 'y' ? [u0, u1, Math.min(d0, d1), Math.max(d0, d1), z0, z1] : [Math.min(d0, d1), Math.max(d0, d1), u0, u1, z0, z1];
  const choca = b => k.zonasSin.some(z => b[0] < z[1] && b[1] > z[0] && b[2] < z[3] && b[3] > z[2] && b[4] < z[5] && b[5] > z[4]);
  const mGan = k.inst('gancho', 'anc', geoGancho(), k.M.gancho, false);

  for (const ms of cols.values()) {
    ms.sort((p, q) => p.userData.anc.z0 - q.userData.anc.z0);
    const { pl, p, s, u0, u1 } = ms[0].userData.anc, dir = pl === 'y' ? 'x' : 'y', runs = [];
    for (const m of ms) { const a = m.userData.anc, r = runs[runs.length - 1]; if (r && a.z0 - r.z1 < 0.03) { r.z1 = Math.max(r.z1, a.z1); r.ms.push(m); } else runs.push({ z0: a.z0, z1: a.z1, ms: [m] }); }
    for (const run of runs) {
      let T = k.H.filter(t => t.dir === dir && (t.c - p) * s >= 0.025 && (t.c - p) * s <= D_MAX && t.z >= run.z0 + MEDIA - 1e-6 && t.z <= run.z1 - MEDIA + 1e-6 && Math.min(t.b, u1 - BORDE) - Math.max(t.a, u0 + BORDE) > 0.02);
      if (!T.length) continue;
      const dMin = Math.min(...T.map(t => (t.c - p) * s)); T = T.filter(t => (t.c - p) * s < dMin + 0.004);
      const d = dMin, c = T[0].c, inv = d < ALA - TOL, sep = inv ? d + 0.095 : Math.max(0, d - ALA) < TOL ? 0 : d - ALA;      // separación dorso -> montante
      const dm0 = p + s * sep, dm1 = p + s * (sep + M40), w = u1 - u0;
      const cubre = (t, u) => u >= t.a + 0.05 && u <= t.b - 0.05;
      const vale = u => u >= u0 + BORDE - 1e-6 && u <= u1 - BORDE + 1e-6 && T.some(t => cubre(t, u)) && !T.some(t => cubre(t, u) && t.nodos.some(n => Math.abs(n - u) < ROSETA - 1e-6));
      const cerca = o => { for (let i = 0; i <= w * 100; i++) for (const sg of [1, -1]) { const u = Math.round((o + sg * i * 0.01) * 1000) / 1000; if (vale(u)) return u; } return null; };
      let us = (w < 0.70 ? [(u0 + u1) / 2] : [u0 + Math.min(0.25, w * 0.18), u1 - Math.min(0.25, w * 0.18)]).map(cerca).filter(u => u !== null);
      if (us.length === 2 && Math.abs(us[0] - us[1]) < 0.30) us = [us[0]];
      for (const u of us) {
        const dAla = pl === 'y' ? [0, inv ? s : -s] : [inv ? s : -s, 0], zs = [];
        for (const t of T) if (cubre(t, u) && !zs.some(z => Math.abs(z - t.z) < 0.05)) zs.push(t.z);
        // tramos de montante: la columna menos las zonas ocupadas (pantallas)
        let segs = [[run.z0 + 0.01, run.z1 - 0.01]];
        for (const z of k.zonasSin) { const b = caja(pl, u - 0.02, u + 0.02, dm0, dm1, -1e3, 1e3);
          if (!(b[0] < z[1] && b[1] > z[0] && b[2] < z[3] && b[3] > z[2])) continue;
          segs = segs.flatMap(([a, b2]) => z[5] <= a || z[4] >= b2 ? [[a, b2]] : [[a, Math.min(b2, z[4])], [Math.max(a, z[5]), b2]].filter(q => q[1] - q[0] > 0.05)); }
        for (const [sa, sb] of segs) {
          const hz = zs.filter(z => z - MEDIA >= sa - 1e-6 && z + MEDIA <= sb + 1e-6 && !choca(caja(pl, u - 0.03, u + 0.03, c, c + (inv ? s : -s) * ALA, z - MEDIA, z + MEDIA))).sort((a, b) => a - b);
          if (!hz.length) continue;
          const m0 = Math.max(sa, hz[0] - EXT), m1 = Math.min(sb, hz[hz.length - 1] + EXT), L = m1 - m0, nt = Math.ceil(L / BARRA - 1e-6);
          for (const z of hz) { const pt = pl === 'y' ? [u, c, z] : [c, u, z]; mGan.ms.push(matGancho(pt, dAla)); R.ganchos.push({ p: pt, d: dAla, inv }); R.grapas++; }
          for (let i = 0; i < nt; i++) { const b = caja(pl, u - 0.02, u + 0.02, dm0, dm1, m0 + L * i / nt + (i ? 0.001 : 0), m0 + L * (i + 1) / nt - (i < nt - 1 ? 0.001 : 0));
            k.ibox('montante', 'anc', k.M.montante, ...b); R.montantes.push(b); }
          R.ml += L; R.tramos += nt;
          if (sep > 0.005) { const nb = L < 0.5 ? 1 : Math.max(2, Math.ceil(L / 1.2) + 1);
            for (let i = 0; i < nb; i++) { let z = nb === 1 ? (m0 + m1) / 2 : m0 + 0.04 + (L - 0.08) * i / (nb - 1);
              const cer = hz.find(h => Math.abs(h - z) < 0.11); if (cer !== undefined) z = cer + (z >= cer ? 0.11 : -0.11);
              z = Math.min(m1 - 0.02, Math.max(m0 + 0.02, z));
              const b = caja(pl, u - 0.02, u + 0.02, p, dm0, z - 0.02, z + 0.02); k.ibox('brazo', 'anc', k.M.montante, ...b); R.brazosL.push(b); R.brazos++; R.mlBrazos += sep; } }
          for (const m of run.ms) { const a = m.userData.anc; if (a.z1 < m0 + 0.02 || a.z0 > m1 - 0.02) continue;
            m.userData.estado = 'montante'; m.userData.grapas += hz.filter(z => z >= a.z0 && z <= a.z1).length; }
        }
      }
    }
  }
  for (const m of k.piezas) { const u = m.userData; if (!u.anc) continue;
    if (u.grapas > 0) { u.estado = 'grapa'; R.conGrapa++; } else if (u.estado === 'montante') R.porMontante++; else { R.sinTubo++; R.listaSinTubo.push(u.code); } }
  // barras de listón 40 x 40 de 2,70 necesarias: reparto de todos los tramos y brazos (mayor primero, 5 mm de corte)
  const largos = [...R.montantes.map(b => b[5] - b[4]), ...R.brazosL.map(b => Math.max(b[1] - b[0], b[3] - b[2]))].sort((x, y) => y - x), barras = [];
  for (const l of largos) { const i = barras.findIndex(r => r >= l + 0.005); if (i < 0) barras.push(2.70 - l - 0.005); else barras[i] -= l + 0.005; }
  R.barras270 = barras.length;
  return R;
}
