// 1 · Main stage (simétrico respecto a x = 0)
import * as THREE from 'three';

// Medidas de proyecto
const HW = 15.525;          // media tarima (15 módulos de 2,07)
const LB = 19.665;          // media bancada y backwall (19 módulos)
const Y0 = 2.07, Y_FOSO = 5.175, Y_1 = 8.28, Y_2 = 14.49, Y_3 = 18.63;   // cantos de la zona DJ y de las tres planchadas
const Y_BUR = 1.93;         // línea del frente de burladeros
const Y_BW = 19.72, Y_FIN = 23.86;                                       // backwall
const Y_ARCO = 19.47, Z_BAN = 4.39;
const ZC = 3.90;            // centro de la elipse
const EX = [18.525, 11.98], IN = [17.525, 10.98];
const TORRES = [{ n: 1, x: -8.28, h: 12.61, caja: 1.00 }, { n: 2, x: 0, h: 14.61, caja: 2.60, logo: true }, { n: 3, x: 8.28, h: 12.61, caja: 1.00 }];
const TW = 2.17, TD = 1.19, T_Y0 = 18.58, T_Z0 = Z_BAN, G = 0.018;
// escaleras de cada lado: [cota, y inicial, y final, vuelo hacia fuera]
const ESC = [[1.89, 6.21, 8.28, 2.56], [2.39, 10.35, 12.42, 3.20], [2.89, 14.49, 16.56, 4.16]];
// silueta del backwall (media cara): x, altura
const BWP = [[0, 15.87], [2, 15.82], [4, 15.63], [5, 15.44], [6, 15.25], [7, 15.04], [8.3, 14.62], [9.5, 14.25], [10.5, 13.78], [11.5, 13.32], [12.5, 12.81], [13.5, 12.16], [14.5, 11.45], [15.5, 10.57], [16.5, 9.49], [17.2, 8.49], [17.7, 7.61], [18.0, 7.01], [18.2, 6.40], [18.5, 5.47], [19.78, 5.47]];
const zBW = x => { x = Math.abs(x); for (let i = 1; i < BWP.length; i++) if (x <= BWP[i][0]) { const [a, b] = [BWP[i - 1], BWP[i]]; return a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0]); } return 5.47; };

const pe = (e, t) => [e[0] * Math.cos(t), ZC + e[1] * Math.sin(t)];

// Divide el tramo [t0, t1] de la elipse exterior en n partes de igual longitud de arco
function repartoArco(t0, t1, n) {
  const N = 600, L = [0]; let p = pe(EX, t0);
  for (let i = 1; i <= N; i++) { const q = pe(EX, t0 + (t1 - t0) * i / N); L.push(L[i - 1] + Math.hypot(q[0] - p[0], q[1] - p[1])); p = q; }
  const out = [t0]; let j = 0;
  for (let k = 1; k < n; k++) { const obj = L[N] * k / n; while (L[j] < obj) j++; out.push(t0 + (t1 - t0) * j / N); }
  out.push(t1); return out;
}

function arcoMadera(k) {
  const hol = 0.03, xa = 8.28 + TW / 2 + hol, xb = 8.28 - TW / 2 - hol, xc = TW / 2 + hol;
  // tramos del lado derecho: [código, nº dovelas, x inicial, x final]; el corte en las torres es vertical
  const tr = [['A', 7, EX[0], xa], ['B', 3, xb, xc]];
  for (const [letra, n, xi, xf] of tr) {
    const to0 = Math.acos(xi / EX[0]), to1 = Math.acos(xf / EX[0]), ti0 = Math.acos(Math.min(1, xi / IN[0])), ti1 = Math.acos(xf / IN[0]);
    const to = repartoArco(to0, to1, n), ti = to.slice(); ti[0] = ti0; ti[n] = ti1;
    for (const lado of [1, -1]) {
      const ext = [], int = [];
      for (let i = 0; i < n; i++) {
        const pts = [], M = 10;
        for (let j = 0; j <= M; j++) { const p = pe(EX, to[i] + (to[i + 1] - to[i]) * j / M); pts.push([lado * p[0], p[1]]); }
        for (let j = 0; j <= M; j++) { const p = pe(IN, ti[i + 1] + (ti[i] - ti[i + 1]) * j / M); pts.push([lado * p[0], p[1]]); }
        k.forma(`MAR-${letra}.${i + 1} ${lado > 0 ? 'dcha.' : 'izq.'}`, pts, G, { y: Y_ARCO });
      }
      for (let j = 0; j <= 40; j++) { const a = pe(EX, to0 + (to1 - to0) * j / 40), b = pe(IN, ti0 + (ti1 - ti0) * j / 40);
        ext.push([lado * a[0], Y_ARCO - 0.05, a[1] + 0.04]); int.push([lado * b[0], Y_ARCO - 0.05, b[1] - 0.04]); }
      k.cordon(ext, 0.055); k.cordon(int, 0.055);                                    // cordón LED en canto exterior e interior
    }
  }
}

function torre(k, t) {
  const M = k.M, cod = `TOR-${t.n}`, x0 = t.x - TW / 2, x1 = t.x + TW / 2, y0 = T_Y0, y1 = T_Y0 + TD, z1 = T_Z0 + t.h, zc = z1 - t.caja;
  // laterales: tableros 1,19 x 2,44 en vertical apilados + 30 listones 20 x 18 (20 sí / 20 no)
  for (const [nom, xa, xb, s] of [['lateral izq.', x0, x0 + G, -1], ['lateral dcho.', x1 - G, x1, 1]]) {
    k.panelar(`${cod} · ${nom}`, xa, xb, y0, y1, T_Z0, z1, { vertical: true, n: s });
    for (let z = T_Z0; z < z1 - 0.01; z += 2.44) for (let i = 0; i < 30; i++) {
      const y = y0 + 0.005 + i * 0.04, xl = s < 0 ? xa - 0.018 : xb;
      k.ibox('liston', 'madera', M.liston, xl, xl + 0.018, y, y + 0.02, z + 0.003, Math.min(z + 2.44, z1) - 0.003);
    }
    k.suma('listones', 30);
  }
  // fondo microperforado: columnas de 1,20 + 0,59, filas de 2,40; cierres laterales de 0,19
  k.panelar(`${cod} · fondo microperforado`, x0 + 0.19, x1 - 0.19, y1 - G, y1, T_Z0, z1, { us: [1.20, 0.59], vs: [2.40], mat: M.perf, n: 1, anc: { s: -1 } });
  k.panelar(`${cod} · cierre fondo izq.`, x0, x0 + 0.19, y1 - G, y1, T_Z0, z1, { vertical: true, n: 1, anc: { s: -1 } });
  k.panelar(`${cod} · cierre fondo dcho.`, x1 - 0.19, x1, y1 - G, y1, T_Z0, z1, { vertical: true, n: 1, anc: { s: -1 } });
  k.caja('led', M.ambar, x0 + 0.25, x1 - 0.25, y1 + 0.03, y1 + 0.05, T_Z0 + 0.2, z1 - 0.2, false);        // caja de luz ámbar tras el microperforado
  // Layher dentro (vano 2,07 x 1,09): verticales en las esquinas y horizontales cada 2,00; delante de cada vertical, barra LED
  const niv = [T_Z0 + 0.25]; for (let z = T_Z0 + 2; z < zc - 0.4; z += 2) niv.push(z); if (t.caja > 1.5) niv.push(zc + 0.25); niv.push(z1 - 0.15);
  k.layher(x0 + 0.05, x1 - 0.05, y0 + 0.05, y1 - 0.05, T_Z0, z1 - 0.05, { niveles: niv });
  for (const xm of [x0, x1 - 0.07]) k.ibox('barra', 'led', M.barra, xm + 0.015, xm + 0.055, y0 - 0.05, y0 - 0.015, T_Z0 + 0.25, zc - 0.15, false);
  k.ibox('barra', 'led', M.barra, t.x - 0.02, t.x + 0.02, y1 - 0.12, y1 - 0.08, T_Z0 + 0.25, zc - 0.15, false);
  // dos cabezas móviles colgadas de cada horizontal delantera
  for (let z = T_Z0 + 2; z < zc - 0.4; z += 2) for (const dx of [-0.52, 0.52]) k.cabeza(t.x + dx, y0 + 0.36, z - 0.04, true);
  // coronación
  if (t.logo) {
    k.panelar(`${cod} · frente superior`, x0, x1, y0, y0 + G, zc, z1, { vs: [0.87, 0.87, 0.86] });
    k.logo(t.x, y0, zc + (t.caja - 1.82) / 2, 1.82, 0.11);                                   // LOG-01: 1,45 x 1,82 · extrusión 0,11
  } else {
    k.tab(`${cod} · frente cajón`, x0, x1, y0, y0 + G, zc, z1);
    k.tab(`${cod} · base cajón`, x0 + G, x1 - G, y0 + G, y1 - G, zc, zc + G, { n: -1 });
    k.ibox('negro', 'ref', M.negro, t.x - 0.80, t.x + 0.80, y0 - 0.14, y0 - 0.01, zc + 0.12, zc + 0.88);      // cegadora 2 x 4
    for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++)
      k.cil('lente', 'ref', M.foco, [t.x - 0.57 + i * 0.38, y0 - 0.14, zc + 0.31 + j * 0.38], [t.x - 0.57 + i * 0.38, y0 - 0.16, zc + 0.31 + j * 0.38], 0.15, 'disco', false);
  }
  k.tab(`${cod} · tapa`, x0, x1, y0, y1, z1 - G, z1);
  // vegetación en cascada por los costados desde la coronación
  for (const s of [-1, 1]) k.vegCascada(t.x + s * (TW / 2 + 0.2), y0 - 0.1, y1, z1 + 0.25, 6.2, 800);
  k.vegCorrida(x0 - 0.2, x1 + 0.2, (y0 + y1) / 2, z1 + 0.02, { fondo: TD + 0.3, alto: 0.5, dens: 110, cae: 0.9 });
}

// Torre de PA: mástil forrado sobre una cruz de apoyos; solo se forran los dos brazos que salen de la tarima (frente y costado)
function torrePA(k, s) {
  const M = k.M, cod = `PA-${s < 0 ? 'izq.' : 'dcha.'}`, x = s * 14.49, y = 3.105, zb = 1.50, z0 = 1.46, zm = 13.47, v = { vertical: true, anc: false, sin: 'bastidor propio' };
  const X = (a, b) => [Math.min(s * a, s * b), Math.max(s * a, s * b)];
  { const [a, b] = X(13.37, 15.60), ya = -2.08, yb = 2.07;                                  // cajón del frente 2,23 x 4,15 x 1,50
    k.panelar(`${cod} · pata frente · cara`, a, b, ya, ya + G, 0, zb, { ...v, n: -1 });
    k.panelar(`${cod} · pata frente · costado izq.`, a, a + G, ya + G, yb, 0, zb, { ...v, n: -1 }); k.panelar(`${cod} · pata frente · costado dcho.`, b - G, b, ya + G, yb, 0, zb, { ...v, n: 1 });
    k.panelar(`${cod} · pata frente · techo`, a, b, ya, yb, zb, zb + G, { eje: 'z' }); }
  { const [a, b] = X(15.60, 19.68), ya = 1.99, yb = 4.22, xe = s * 19.68;                   // cajón del costado 4,08 x 2,23 x 1,50
    k.panelar(`${cod} · pata costado · testero`, Math.min(xe, xe - s * G), Math.max(xe, xe - s * G), ya, yb, 0, zb, { ...v, n: s });
    k.panelar(`${cod} · pata costado · frente`, a, b, ya, ya + G, 0, zb, { ...v, n: -1 }); k.panelar(`${cod} · pata costado · trasera`, a, b, yb - G, yb, 0, zb, { ...v, n: 1 });
    k.panelar(`${cod} · pata costado · techo`, a, b, ya, yb, zb, zb + G, { eje: 'z' }); }
  k.panelar(`${cod} · mástil frente`, x - .5, x + .5, y - .5, y - .5 + G, z0, zm, v);
  k.panelar(`${cod} · mástil trasera`, x - .5, x + .5, y + .5 - G, y + .5, z0, zm, { ...v, n: 1 });
  k.panelar(`${cod} · mástil izq.`, x - .5, x - .5 + G, y - .5 + G, y + .5 - G, z0, zm, { ...v, n: -1 });
  k.panelar(`${cod} · mástil dcho.`, x + .5 - G, x + .5, y - .5 + G, y + .5 - G, z0, zm, { ...v, n: 1 });
  // estructura: cruz de apoyos, mástil y cabezal en cruz de celosía (por otros)
  const barra = (a, b, r = 0.03) => k.cil('trussPA', 'layher', M.galva, a, b, r);
  for (const d of [-.45, .45]) for (const z of [0.31, 1.30]) { barra([x - s * 4.7, y + d, z], [x + s * 4.7, y + d, z]); barra([x + d, y - 4.7, z], [x + d, y + 4.7, z]); }
  for (const p of [-.4, .4]) for (const q of [-.4, .4]) barra([x + p, y + q, 0.3], [x + p, y + q, 14.53]);
  for (const z of [13.50, 14.50]) for (const d of [-.4, .4]) { barra([x - 2.6, y + d, z], [x + 2.6, y + d, z]); barra([x + d, y - 3.4, z], [x + d, y + 2.4, z]); }
  for (let i = 0; i < 6; i++) { const a = -2.6 + i * 5.2 / 6, b = a + 5.2 / 6, c = -3.4 + i * 5.8 / 6, e = c + 5.8 / 6, u = i % 2;
    for (const d of [-.4, .4]) { barra([x + a, y + d, u ? 14.5 : 13.5], [x + b, y + d, u ? 13.5 : 14.5], 0.02); barra([x + d, y + c, u ? 14.5 : 13.5], [x + d, y + e, u ? 13.5 : 14.5], 0.02); } }
  for (const p of [-1, 1]) for (const q of [-1, 1]) k.cordon([[x + p * .52, y + q * .52, z0 + 0.04], [x + p * .52, y + q * .52, zm]], 0.03);
  for (const p of [-1, 1]) k.vegCascada(x + p * 0.62, y - 0.6, y + 0.6, zm + 0.1, 6.1, 420, 0.25);
  // line array de referencia, colgado del brazo delantero (por otros)
  let zz = 11.75, yy = 0.40, ang = 0;
  k.tubo([x, yy, 13.5], [x, yy, zz + 0.2], 0.03);
  for (let i = 0; i < 14; i++) { ang += 0.004 * i; k.iboxG('pa', 'ref', M.gris, [x, yy, zz], [1.33, 0.36, 0.62], new THREE.Euler(ang, 0, 0)); zz -= 0.38 * Math.cos(ang); yy += 0.38 * Math.sin(ang) * 0.6; }
}

export function construirMain(k, set = 'dj') {
  const M = k.M, dj = set === 'dj', xm = 13.455;                                             // xm: borde interior de las salas de monitores (concierto)
  k.cotaH = 1.1;

  // ---------- Layher y tarima, por planchadas ----------
  const pl = dj ? [[-HW, -Y_FOSO, Y0, Y_FOSO, 1.89], [Y_FOSO, HW, Y0, Y_FOSO, 1.89], [-Y_FOSO, Y_FOSO, Y0, Y_FOSO, 1.39], [-HW, HW, Y_FOSO, Y_1, 1.89]]
    : [[-HW, HW, Y0, 4.14, 2.39], [-xm, xm, 4.14, Y_1, 2.39], [-17.595, -xm, 4.14, Y_1, 1.89], [xm, 17.595, 4.14, Y_1, 1.89]];
  pl.push([-HW, HW, Y_1, Y_2, 2.39], [-HW, HW, Y_2, Y_3, 2.89]);
  for (const [a, b, c, d, z] of pl) { k.layher(a, b, c, d, 0, z - 0.09, { nivel: 1.0, diag: z !== 1.39 }); k.tarima(a, b, c, d, z); }
  k.layher(-LB, LB, Y_3, 19.69, 0, Z_BAN - 0.09, { nivel: 1.45 }); k.tarima(-LB, LB, Y_3, 19.69, Z_BAN);
  for (let i = 0; i < 19; i++) { const a = -LB + 2.07 * i, b = a + 2.07; k.layher(a, b, Y_BW + 0.05, Y_FIN, 0, Math.min(zBW(a), zBW(b)) - 0.15, { nivel: 2.0 }); }
  // bandeja de FX delante de la tarima
  k.ibox('plat', 'layher', M.fenolica, -HW, HW, 1.30, 2.05, 1.20, 1.24);
  if (dj) for (const s of [1]) k.ibox('peld', 'layher', M.fenolica, -1.02, 1.02, 4.87, 5.17, 1.39, 1.64);      // cajón de la puerta de la zona DJ

  // ---------- Escaleras: tres por lado, se descargan hacia fuera ----------
  for (const s of [-1, 1]) {
    for (const [z, a, b, l] of (dj ? ESC : ESC.slice(1))) {
      k.escaleraLat(s, HW, l, a, b, z);
      for (const y of [a, b]) for (const xf of [HW, HW + l - 0.45]) k.ibox('forro', 'textil', M.textil, s * xf - .09, s * xf + .09, y - .09, y + .09, 0, xf === HW ? z + 0.92 : 1.2);   // forros negros de los verticales
    }
    const lat = (y0, y1, z) => k.baranda(s * HW, y0, s * HW, y1, z, { funda: true, lado: s });
    if (dj) { lat(Y0, 6.21, 1.89); k.baranda(s * xm, 4.14, s * HW, 4.14, 1.89, { funda: true });
      k.baranda(s * Y_FOSO, Y0, s * Y_FOSO, Y_FOSO, 1.89, { funda: true, lado: s }); k.baranda(s * 1.035, Y_FOSO, s * Y_FOSO, Y_FOSO, 1.89, { funda: true }); }
    else { lat(Y0, 4.14, 2.39); k.baranda(s * 17.595, 4.14, s * 17.595, Y_1, 1.89, { funda: true, lado: s }); for (const y of [4.14, Y_1]) k.baranda(s * HW, y, s * 17.595, y, 1.89, { funda: true });
      k.faldon('textil', M.textil, s * xm, 4.14, s * xm, Y_1, 1.89, 2.39); }
    lat(Y_1, 10.35, 2.39); lat(12.42, Y_2, 2.39); lat(16.56, Y_3, 2.89);
    k.faldon('textil', M.textil, s * 15.76, 1.95, s * 15.76, Y_1, 0.02, dj ? 1.89 : 1.80); k.faldon('textil', M.textil, s * 15.76, Y_1, s * 15.76, Y_2, 0.02, 2.39); k.faldon('textil', M.textil, s * 15.76, Y_2, s * 15.76, 18.45, 0.02, 2.89);
  }
  // cantos de las planchadas
  k.faldon('textil', M.textil, -HW, Y_2 - 0.08, HW, Y_2 - 0.08, 2.39, 2.89, 0.01); k.baranda(-HW, Y_2, HW, Y_2, 2.89, { h: 0.90, funda: true });
  if (dj) { k.faldon('textil', M.textil, -HW, Y_1 - 0.11, HW, Y_1 - 0.11, 1.89, 2.39, 0.01); k.baranda(-HW, Y_1, HW, Y_1, 2.39, { h: 0.90, funda: true });
    k.baranda(-Y_FOSO, Y0 + 0.1, Y_FOSO, Y0 + 0.1, 1.39, { funda: true }); for (const s of [-1, 1]) k.baranda(s * Y_FOSO, Y0 + 0.1, s * HW, Y0 + 0.1, 1.89, { funda: true });
    k.faldon('textil', M.textil, -15.64, 1.24, 15.64, 1.24, 0.02, 1.22); }
  else k.faldon('textil', M.textil, -15.64, 1.94, 15.64, 1.94, 0.02, 2.37);
  // backwall negro con la curva del arco (no es un rectángulo)
  { const p = [...BWP.map(([x, z]) => [x, z]), [19.78, 0], [-19.78, 0], ...[...BWP].reverse().map(([x, z]) => [-x, z])];
    const g = new THREE.ExtrudeGeometry(new THREE.Shape(p.map(q => new THREE.Vector2(q[0], q[1]))), { depth: 4.27, bevelEnabled: false });
    const o = new THREE.Mesh(g, M.textil); o.position.z = -(Y_BW + 4.27); k.add('textil', o); }

  // ---------- Paredes bajo la pantalla: frente 31,2 x 1,50 y dos laterales 4,2 x 4,39, listones de 20 cada 40 ----------
  const yP = 18.49;
  k.panelar('BAN · frente', -15.60, 15.60, yP, yP + G, 2.89, Z_BAN, { mat: M.quemada });
  for (const s of [-1, 1]) k.panelar(`BAN · lateral ${s < 0 ? 'izq.' : 'dcho.'}`, Math.min(s * 15.6, s * 19.785), Math.max(s * 15.6, s * 19.785), yP, yP + G, 0, Z_BAN, { mat: M.quemada, vertical: true });
  let nl = 0;
  for (let i = 0; i < 989; i++) { const x = -19.775 + i * 0.04, f = Math.abs(x + .01) < 15.6;
    for (const [a, b] of f ? [[2.90, 4.385]] : [[0.01, 2.43], [2.45, 4.385]]) { k.ibox('liston', 'madera', M.liston, x, x + 0.02, yP - 0.018, yP, a, b); nl++; } }
  k.suma('listones', nl);

  // ---------- Pantalla LED grande ----------
  {
    const s = new THREE.Shape(); s.moveTo(-17.5, Z_BAN - ZC); const t0 = Math.asin((Z_BAN - ZC) / IN[1]);
    for (let i = 0; i <= 72; i++) { const t = Math.PI - t0 - (Math.PI - 2 * t0) * i / 72; s.lineTo(IN[0] * Math.cos(t), IN[1] * Math.sin(t)); }
    s.closePath();
    const o = new THREE.Mesh(new THREE.ShapeGeometry(s, 24), M.led); o.position.set(0, ZC, -(Y_ARCO + 0.05)); k.add('led', o, false);
  }

  arcoMadera(k);
  for (const t of TORRES) torre(k, t);

  // ---------- Burladeros: 9 piezas; los 5 del centro no van a la misma altura que los de fuera ----------
  const fila = ['03', '01', '01', '01', '02', '01', '01', '01', '03'], lg = [0.66, 0.79, 0.11];
  if (dj) {
    k.filaBurladeros(fila, Y_BUR, [1.27, 1.27, 1.27, 0.77, 0.77, 0.77, 1.27, 1.27, 1.27], 'BUR', lg);
    for (const s of [-1, 1]) k.burladero('marco', s * 3.105, 5.03, 1.39, `MARCO DJ ${s < 0 ? 'izq.' : 'dcho.'}`);
    for (const s of [-1, 1]) for (const z of [1.55, 2.86]) k.horiz([s * 3.105 - 2.07, 5.183, z], [s * 3.105 + 2.07, 5.183, z], 0.021, [s * 3.105 - 2.07, s * 3.105, s * 3.105 + 2.07]);
    k.caja('mob', M.negro, -4, 4, 2.25, 3.05, 2.35, 2.39); k.caja('mob', M.negro, -4, 4, 2.25, 2.28, 1.39, 2.35);      // mesa de DJ de 8 m
    for (const s of [-1, 1]) k.caja('mob', M.negro, s * 3.97, s * 4, 2.25, 3.05, 1.39, 2.35);
    for (const dx of [-0.69, -0.35, 0.35, 0.69]) k.ibox('gris', 'mob', M.gris, dx - 0.16, dx + 0.16, 2.42, 2.88, 2.39, 2.50);
    k.ibox('gris', 'mob', M.gris, -0.17, 0.17, 2.45, 2.85, 2.39, 2.50);
  } else k.filaBurladeros(fila, 14.35, 2.27, 'BUR', lg);

  for (const s of [-1, 1]) torrePA(k, s);

  // ---------- Luces de noche y cotas ----------
  k.luces.push([0, 9, 7, 0xffb060, 900], [0, 16.5, 9, 0x4aa0ff, 1500], [-12, 4, 5, 0xffc890, 500], [12, 4, 5, 0xffc890, 500]);
  k.cota([-LB, 0, 0], [LB, 0, 0], 'Layher 39,52', [0, -7, 0]);
  k.cota([-HW, 0, 0], [HW, 0, 0], 'Tarima 31,05', [0, -4.5, 0]);
  k.cota([-EX[0], Y_ARCO, ZC + EX[1]], [EX[0], Y_ARCO, ZC + EX[1]], 'Marco del arco 37,05', [0, 0, 5.2]);
  k.cota([LB, 1.24, 0], [LB, 23.92, 0], 'Fondo 22,68', [6.5, 0, 0]);
  if (dj) k.nivel([HW + 2.6, 7.2, 1.2], 'Escalera a +1,89');
  k.nivel([HW + 3.2, 11.4, 1.2], 'Escalera a +2,39'); k.nivel([HW + 4.2, 15.5, 1.2], 'Escalera a +2,89');
  k.nivel([0, T_Y0, 19.0], 'Torre central +19,00'); k.nivel([-8.28, T_Y0, 17.0], '+17,00'); k.nivel([8.28, T_Y0, 17.0], '+17,00');
  k.nivel([0, Y_ARCO, ZC + EX[1]], 'Clave +15,88'); for (const s of [-1, 1]) k.nivel([s * 14.49, 3.1, 14.53], 'PA +14,53');
  k.nivel([-11, dj ? Y_BUR - 0.3 : 14.0, dj ? 2.89 : 3.89], dj ? 'Burladeros +2,89' : 'Burladeros +3,89'); if (dj) k.nivel([0, Y_BUR - 0.3, 2.39], '+2,39');
  k.cerrar();
}
