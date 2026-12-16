// 1 · Main stage (simétrico respecto a x = 0)
import * as THREE from 'three';

const HW = 31.05 / 2;       // media tarima
const LW = 39.52 / 2;       // medio Layher
const XE = LW - 2.07;       // borde interior del vano de escalera
const Y_BUR = 1.93;         // línea del frente de burladeros
const Y_DJ = 5.80;          // fondo de la zona DJ (supuesto)
const Y_1 = 8.28;           // paso 1ª -> 2ª planchada (supuesto, 4 vanos)
const Y_3 = 14.49;          // inicio 3ª planchada (7 vanos)
const Y_BAN = 17.90;        // frente de la bancada técnica
const Y_BW = 19.70;         // frente del backwall
const Y_ARCO = 19.47;       // cara vista del marco
const ZC = 3.90;            // centro de la elipse
const EX = [18.525, 11.98], IN = [17.525, 10.98];
const TORRES = [{ n: 1, x: -8.28, h: 13.11, caja: 1.00 }, { n: 2, x: 0, h: 15.11, caja: 2.60, logo: true }, { n: 3, x: 8.28, h: 13.11, caja: 1.00 }];
const TW = 2.17, TD = 1.19, T_Y0 = 18.40, T_Z0 = 3.89, G = 0.018;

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
  k.panelar(`${cod} · fondo microperforado`, x0 + 0.19, x1 - 0.19, y1 - G, y1, T_Z0, z1, { us: [1.20, 0.59], vs: [2.40], mat: M.perf, n: 1, anc: { s: 1 } });
  k.panelar(`${cod} · cierre fondo izq.`, x0, x0 + 0.19, y1 - G, y1, T_Z0, z1, { vertical: true, n: 1, anc: { s: 1 } });
  k.panelar(`${cod} · cierre fondo dcho.`, x1 - 0.19, x1, y1 - G, y1, T_Z0, z1, { vertical: true, n: 1, anc: { s: 1 } });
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

function torrePA(k, s) {
  const M = k.M, cod = `PA-${s < 0 ? 'izq.' : 'dcha.'}`, x = s * 22.4, y = 1.2, zb = 1.50, zm = zb + 12.01, a = 1.115, b = 2.075, v = { vertical: true };
  // base en cruz: dos cajones 2,23 x 4,15 x 1,50 cruzados, forrados con tableros en vertical
  k.panelar(`${cod} · base frente`, x - a, x + a, y - b, y - b + G, 0, zb, v);
  k.panelar(`${cod} · base trasera`, x - a, x + a, y + b - G, y + b, 0, zb, { ...v, n: 1 });
  k.panelar(`${cod} · base testero izq.`, x - b, x - b + G, y - a, y + a, 0, zb, { ...v, n: -1 });
  k.panelar(`${cod} · base testero dcho.`, x + b - G, x + b, y - a, y + a, 0, zb, { ...v, n: 1 });
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) {
    const xf = x + sx * a, ya = y + sy * a, yb = y + sy * b, xa = x + sx * a, xb = x + sx * b, yf = y + sy * a;
    k.tab(`${cod} · base costado`, Math.min(xf, xf - sx * G), Math.max(xf, xf - sx * G), Math.min(ya, yb), Math.max(ya, yb), 0, zb, { n: sx });
    k.tab(`${cod} · base costado`, Math.min(xa, xb), Math.max(xa, xb), Math.min(yf, yf - sy * G), Math.max(yf, yf - sy * G), 0, zb, { n: sy });
  }
  k.panelar(`${cod} · tapa centro`, x - a, x + a, y - a, y + a, zb - G, zb, { eje: 'z' });
  for (const sg of [-1, 1]) {
    k.tab(`${cod} · tapa brazo`, x - a, x + a, y + sg * a + (sg < 0 ? -(b - a) : 0), y + sg * a + (sg > 0 ? b - a : 0), zb - G, zb, { eje: 'z' });
    k.tab(`${cod} · tapa brazo`, x + sg * a + (sg < 0 ? -(b - a) : 0), x + sg * a + (sg > 0 ? b - a : 0), y - a, y + a, zb - G, zb, { eje: 'z' });
  }
  // mástil 1,00 x 1,00 x 12,01 forrado por tramos de 2,44
  k.panelar(`${cod} · mástil frente`, x - .5, x + .5, y - .5, y - .5 + G, zb, zm, v);
  k.panelar(`${cod} · mástil trasera`, x - .5, x + .5, y + .5 - G, y + .5, zb, zm, { ...v, n: 1 });
  k.panelar(`${cod} · mástil izq.`, x - .5, x - .5 + G, y - .5 + G, y + .5 - G, zb, zm, { ...v, n: -1 });
  k.panelar(`${cod} · mástil dcho.`, x + .5 - G, x + .5, y - .5 + G, y + .5 - G, zb, zm, { ...v, n: 1 });
  k.tab(`${cod} · tapa mástil`, x - .5, x + .5, y - .5, y + .5, zm - G, zm, { eje: 'z' });
  k.layher(x - .42, x + .42, y - .42, y + .42, 0, zm - 0.05, { paso: 0.84, diag: false });
  k.layher(x - 1.035, x + 1.035, y - 1.995, y + 1.995, 0, zb - 0.05, { diag: false, interior: false });          // base en cruz: Layher a 8 cm por dentro del forro
  for (const sg of [-1, 1]) k.layher(Math.min(x + sg * 1.035, x + sg * 1.995), Math.max(x + sg * 1.035, x + sg * 1.995), y - 1.035, y + 1.035, 0, zb - 0.05, { diag: false, interior: false });
  for (const p of [-1, 1]) for (const q of [-1, 1]) k.cordon([[x + p * .54, y + q * .54, zb + 0.02], [x + p * .54, y + q * .54, zm]], 0.045);
  k.vegMata(x, y, zm + 0.05, 0.8, 420);
  // line array de referencia colgado por delante (por otros)
  k.tubo([x, y - 0.5, zm - 0.3], [x, y - 1.55, zm - 0.3], 0.05);
  let zz = zm - 0.75, yy = y - 1.25, ang = 0;
  for (let i = 0; i < 9; i++) { ang += 0.012 * i; k.iboxG('pa', 'ref', M.gris, [x, yy, zz], [1.15, 0.36, 0.62], new THREE.Euler(ang, 0, 0)); zz -= 0.385 * Math.cos(ang); yy += 0.385 * Math.sin(ang) * 0.9; }
}

export function construirMain(k, set = 'dj') {
  const M = k.M, dj = set === 'dj', z1a = dj ? 1.89 : 2.39, zf = dj ? 1.39 : 2.39;
  k.cotaH = 1.1;

  // ---------- Layher (verticales cada 2,07, horizontales por niveles, diagonales) ----------
  k.layher(-HW, HW, 0.05, Y_BUR - 0.05, 0, zf - 0.09, { nivel: 1.0 });
  if (dj) k.layher(-4.14, 4.14, Y_BUR + 0.153, Y_DJ, 0, 1.30, { nivel: 1.0, diag: false });
  for (const s of [-1, 1]) k.layher(Math.min(s * (dj ? 4.14 : 0), s * XE), Math.max(s * (dj ? 4.14 : 0), s * XE), Y_BUR + 0.153, Y_DJ, 0, z1a - 0.09, { nivel: 1.0 });
  k.layher(-LW, LW, Y_DJ, Y_1, 0, z1a - 0.09, { nivel: 1.0 });
  k.layher(-LW, LW, Y_1, Y_3, 0, 2.30, { nivel: 1.0 });
  k.layher(-LW, LW, Y_3, Y_BAN, 0, 2.80, { nivel: 1.25 });
  k.layher(-LW, LW, Y_BAN, Y_BW, 0, 3.80, { nivel: 1.75 });
  k.layher(-LW, LW, Y_BW + 0.1, 22.68, 0, 15.80, { nivel: 2.0 });

  // ---------- Tarima en plataformas de 2,07 ----------
  k.tarima(-HW, HW, 0, Y_BUR, zf);
  if (dj) { k.tarima(-4.14, 4.14, Y_BUR, Y_DJ, 1.39); k.tarima(-XE, -4.14, Y_BUR, Y_DJ, 1.89); k.tarima(4.14, XE, Y_BUR, Y_DJ, 1.89); }
  else k.tarima(-XE, XE, Y_BUR, Y_DJ, 2.39);
  k.tarima(-LW, LW, Y_DJ, Y_1, z1a); k.tarima(-LW, LW, Y_1, Y_3, 2.39); k.tarima(-LW, LW, Y_3, Y_BAN, 2.89); k.tarima(-LW, LW, Y_BAN, Y_BW, 3.89);
  if (dj) for (const s of [-1, 1]) for (let i = 0; i < 2; i++)                                 // dos peldaños de la zona DJ a la 1ª planchada
    k.ibox('peld', 'layher', M.fenolica, Math.min(s * 4.14, s * (4.14 - 0.3 * (2 - i))), Math.max(s * 4.14, s * (4.14 - 0.3 * (2 - i))), 3.0, 4.6, 1.39, 1.39 + 0.167 * (i + 1));

  // ---------- Escaleras laterales, barandillas y textil negro ----------
  const nEsc = dj ? 10 : 13, yEsc = Y_DJ - nEsc * 0.29;
  for (const s of [-1, 1]) {
    k.escalera({ x: s * (XE + LW) / 2, y: yEsc, eje: 'y', sent: 1, ancho: 1.7, z1: z1a, n: nEsc });
    // paño de escalera con la forma de la zanca + faldones laterales bajo tarima
    k.lona('textil', M.textil, [[yEsc - 0.1, 0], [Y_DJ, 0], [Y_DJ, z1a + 1.10], [yEsc - 0.1, 1.10]], s * (LW + 0.035));
    for (const [a, b, z] of [[Y_DJ, Y_1, z1a], [Y_1, Y_3, 2.39], [Y_3, Y_BAN, 2.89]]) {
      k.faldon('textil', M.textil, s * (LW + 0.035), a, s * (LW + 0.035), b, 0, z);
      k.baranda(s * LW, a, s * LW, b, z, { funda: true, lado: s });
    }
    k.faldon('textil', M.textil, s * (LW + 0.035), Y_BAN, s * (LW + 0.035), Y_BW, 0, 3.89);
    k.baranda(s * LW, Y_BAN, s * LW, Y_BW, 3.89, { h: 0.90, funda: true, lado: s });
    k.faldon('textil', M.textil, s * XE, Y_BUR, s * XE, Y_DJ, 0, z1a);                         // costado del hueco de escalera
    k.baranda(s * XE, Y_BUR, s * XE, Y_DJ, z1a, { funda: true, lado: s });
    k.faldon('textil', M.textil, s * HW, Y_BUR - 0.03, s * XE, Y_BUR - 0.03, 0, z1a);          // frente de las alas
    k.baranda(s * HW, Y_BUR, s * XE, Y_BUR, z1a, { funda: true, lado: 1 });
    k.faldon('textil', M.textil, s * (HW + 0.03), 0, s * (HW + 0.03), Y_BUR, 0, zf);           // testero del frente
    if (!dj) k.baranda(s * LW, Y_3, s * (HW + 2), Y_3, 2.89, { h: 0.90 });
  }
  k.faldon('textil', M.textil, -15.64, -0.035, 15.64, -0.035, dj ? 0.10 : 0, dj ? 1.30 : 2.39);     // 31,28 x 1,20 colgado del canto            // faldón del frente 31,28
  k.caja('textil', M.textil, -19.785, 19.785, Y_BAN - 0.03, Y_BAN, 0, 3.89);                   // bancada 39,57 x 3,89
  k.caja('textil', M.textil, -19.78, 19.78, Y_BW, Y_BW + 4.27, 0, 15.85);                      // backwall TEL-01 tensado
  for (let x = -19.5; x <= 19.51; x += 0.5) k.ollao([x, Y_BW - 0.002, 15.70]);
  for (let z = 0.4; z < 15.6; z += 0.5) for (const s of [-1, 1]) k.ollao([s * 19.62, Y_BW - 0.002, z]);
  k.suma('m2textil', 39.56 * 15.85 + 2 * 4.27 * 15.85 + 39.57 * 3.89);

  // ---------- Poyete de la bancada: listones de 20 cada 40 sobre tabla quemada, en los 39,57 m ----------
  const yP = T_Y0 - 0.10;
  k.panelar('POY · fondo tabla quemada', -19.785, 19.785, yP, yP + G, 3.89, 4.39, { mat: M.quemada });
  k.panelar('POY · tapa', -19.785, 19.785, yP - 0.02, yP + 0.14, 4.39, 4.39 + G, { eje: 'z' });
  for (let i = 0; i < 989; i++) { const x = -19.775 + i * 0.04; k.ibox('liston', 'madera', M.liston, x, x + 0.02, yP - 0.018, yP, 3.90, 4.385); }
  k.suma('listones', 989);

  // ---------- Pantalla LED grande (rellena el hueco del arco, supuesto) ----------
  {
    const s = new THREE.Shape(); s.moveTo(-IN[0], 0);
    for (let i = 0; i <= 72; i++) { const t = Math.PI - Math.PI * i / 72; s.lineTo(IN[0] * Math.cos(t), IN[1] * Math.sin(t)); }
    s.closePath();
    const o = new THREE.Mesh(new THREE.ShapeGeometry(s, 24), M.led); o.position.set(0, ZC, -(Y_ARCO + 0.16)); k.add('led', o, false);
  }

  arcoMadera(k);
  for (const t of TORRES) torre(k, t);

  // ---------- Burladeros: solo la línea del frente (9 uds) ----------
  const fila = ['03', '01', '01', '01', '02', '01', '01', '01', '03'];
  if (dj) {
    k.filaBurladeros(fila, Y_BUR, 3.05 - 1.62);
    // corralito del DJ: dos marcos con pantalla a los lados de la puerta, cabina y «A» pequeña
    for (const s of [-1, 1]) k.burladero('marco', s * 3.105, Y_DJ, 1.93, `MARCO DJ ${s < 0 ? 'izq.' : 'dcho.'}`, true);
    k.caja('mob', M.negro, -1.6, 1.6, 3.0, 3.85, 1.39, 2.39); k.caja('mob', M.negro, -1.7, 1.7, 2.95, 3.9, 2.39, 2.43);
    for (const dx of [-0.95, 0.95]) k.ibox('gris', 'mob', M.gris, dx - 0.2, dx + 0.2, 3.2, 3.65, 2.43, 2.53);
    k.ibox('gris', 'mob', M.gris, -0.25, 0.25, 3.15, 3.7, 2.43, 2.52);
    k.logo(0, 3.0, 1.50, 0.79, 0.04);
  } else {
    k.filaBurladeros(fila, Y_3, 2.93);                                                          // trasladados a la línea y = 14,49
  }

  for (const s of [-1, 1]) torrePA(k, s);

  // ---------- Luces de noche y cotas ----------
  k.luces.push([0, 9, 7, 0xffb060, 900], [0, 16.5, 9, 0x4aa0ff, 1500], [-12, 4, 5, 0xffc890, 500], [12, 4, 5, 0xffc890, 500]);
  k.cota([-LW, 0, 0], [LW, 0, 0], 'Layher 39,52', [0, -6, 0]);
  k.cota([-HW, 0, 0], [HW, 0, 0], 'Tarima 31,05', [0, -3.5, 0]);
  k.cota([-EX[0], Y_ARCO, ZC + EX[1]], [EX[0], Y_ARCO, ZC + EX[1]], 'Marco del arco 37,05', [0, 0, 5.2]);
  k.cota([LW, 0, 0], [LW, 22.68, 0], 'Fondo 22,68', [6.5, 0, 0]);
  k.cota([LW, Y_BW, 0], [LW, Y_BW, 15.85], 'Backwall 15,85', [2.2, 0, 0]);
  k.nivel([0, T_Y0, 19.0], 'TOR-2 +19,00'); k.nivel([-8.28, T_Y0, 17.0], '+17,00'); k.nivel([8.28, T_Y0, 17.0], '+17,00');
  k.nivel([0, Y_ARCO, ZC + EX[1]], 'Clave +15,88'); k.nivel([22.4, 1.2, 13.51], 'PA +13,51'); k.nivel([-22.4, 1.2, 13.51], 'PA +13,51');
  k.nivel([dj ? -11 : -11, dj ? Y_BUR - 0.3 : Y_3 - 0.3, dj ? 3.05 : 4.55], dj ? 'Burladeros +3,05' : 'Burladeros +4,55');
  k.cerrar();
}
