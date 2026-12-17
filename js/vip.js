// 2 y 3 · Gradas VIP (mismo sistema, distinta medida)
import * as THREE from 'three';
const VANO = 2.07, FILA = 4.14, G = 0.018;

export const VIP_G = { id: 'VG', vanos: 25, hileras: 3, total: 55.89, bur01: 12, central: '02', tablas: 12, traseraH: 1.60, sofas: 55,
  tramos: [[-25.875, -9.315], [-7.245, 7.245], [9.315, 25.875]], accesos: [{ x0: -9.315, x1: -7.245, s: -1, larg: 4.70 }, { x0: 7.245, x1: 9.315, s: 1, larg: 4.70 }], torres: [-16.56, 0, 16.56] };
export const VIP_P = { id: 'VP', vanos: 18, hileras: 2, total: 41.40, bur01: 8, central: '04', tablas: 9, traseraH: 1.75, sofas: 12,
  tramos: [[-18.63, -2.07], [0, 18.63]], accesos: [{ x0: -2.07, x1: 0, s: 1, larg: 4.70 }], torres: [-9.315, 9.315] };

export function construirVip(k, c) {
  const M = k.M, F = c.vanos * VANO, hw = F / 2, fondo = c.hileras * FILA;
  const nivel = i => 2.375 + 0.5 * i, zUlt = nivel(c.hileras - 1);
  k.cotaH = 0.8;

  // ---------- Layher, tarima y escaleras de los testeros ----------
  for (let i = 0; i < c.hileras; i++) {
    k.layher(-hw, hw, i * FILA + (i ? 0 : 0.153), (i + 1) * FILA, 0, nivel(i) - 0.09, { nivel: 1.05, niveles: i === 0 ? [2.23] : null });
    k.tarima(-hw, hw, i * FILA, (i + 1) * FILA, nivel(i));
  }
  { const nod = Array.from({ length: c.vanos + 1 }, (_, i) => -hw + VANO * i);
    for (const z of [0.25, 0.85]) k.horiz([-hw, 0.093, z], [hw, 0.093, z], 0.021, nod); }                                 // horizontales del frente de barra (llevan las tablas)
  // Escaleras de los testeros: paralelas a la grada; arrancan delante (y = 1,52) y suben hasta un descansillo de 2,07 x 2,07 a +2,875
  const zT = 2.875;
  for (const s of [-1, 1]) {
    const xa = Math.min(s * hw, s * (hw + VANO)), xb = Math.max(s * hw, s * (hw + VANO)), xe = s * (hw + VANO), n = 15, r = 6.21 - 1.52;
    k.escalera({ x: (xa + xb) / 2, y: 1.52, eje: 'y', sent: 1, ancho: 1.86, z1: zT, n, huella: r / n });
    for (const x of [xa + 0.12, xb - 0.07]) k.lona('textil', M.textil, [[1.52, 0.02], [1.52, 1.40], [6.21, 4.02], [6.21, zT - 0.30]], x);
    k.layher(xa + 0.05, xb - 0.05, 6.21, 8.28, 0, zT - 0.09, { nivel: 1.2 }); k.tarima(xa, xb, 6.21, 8.28, zT);
    k.baranda(xe, 6.21, xe, 8.28, zT, { funda: true, lado: s }); k.baranda(s * hw, 8.28, xe, 8.28, zT, { funda: true, lado: -1 });
    k.panelar(`${c.id}·DESCANSILLO ${s < 0 ? 'izq.' : 'dcho.'} · fondo`, xa, xb, 8.40, 8.40 + G, 2.72, 4.47, { vs: [1.22, 0.53], n: 1 });
    k.panelar(`${c.id}·DESCANSILLO ${s < 0 ? 'izq.' : 'dcho.'} · costado`, Math.min(xe + s * .135, xe + s * (.135 + G)), Math.max(xe + s * .135, xe + s * (.135 + G)), 6.21, 8.28, 2.72, 4.47, { vs: [1.22, 0.53], n: s });
  }
  // Escaleras traseras: descansillo detrás de la última hilera y tramo que baja hacia fuera en paralelo a la grada
  for (const a of c.accesos) {
    const y0 = fondo, y1 = fondo + VANO, xs = a.s > 0 ? a.x1 : a.x0, xc = a.s > 0 ? a.x0 : a.x1, n = Math.round(zUlt / 0.19), cod = `${c.id}·ACCESO TRASERO ${a.x0 < -5 ? 'izq.' : a.x0 > 5 ? 'dcho.' : ''}`;
    k.layher(a.x0 + .05, a.x1 - .05, y0 + .05, y1 - .05, 0, zUlt - 0.09, { nivel: 1.2 }); k.tarima(a.x0, a.x1, y0, y1, zUlt);
    k.escalera({ x: xs + a.s * a.larg, y: (y0 + y1) / 2, eje: 'x', sent: -a.s, ancho: 1.9, z1: zUlt, n, huella: a.larg / n });
    for (const y of [y0 + .17, y1 + .02]) k.lonaY('textil', M.textil, [[xs, zUlt - .35], [xs + a.s * a.larg, .18], [xs + a.s * a.larg, 1.2], [xs, zUlt + 1.1]], y);
    k.baranda(a.x0, y1, a.x1, y1, zUlt, { funda: true, lado: -1 }); k.baranda(xc, y0, xc, y1, zUlt, { funda: true, lado: -a.s });
    k.panelar(`${cod} · fondo`, a.x0, a.x1, y1 + .135, y1 + .135 + G, zUlt - .155, zUlt - .155 + c.traseraH, { vs: [1.22, c.traseraH - 1.22], n: 1 });
    k.panelar(`${cod} · costado`, Math.min(xc + a.s * .10, xc + a.s * (.10 + G)), Math.max(xc + a.s * .10, xc + a.s * (.10 + G)), y0 + .155, y1, zUlt - .155, zUlt - .155 + c.traseraH, { vs: [1.22, c.traseraH - 1.22], n: -a.s, anc: false, sin: 'atornillado a la trasera' });
    // escalones de 0,50 para pasar de una hilera a otra, en línea con el acceso
    for (let i = 1; i < c.hileras; i++) k.ibox('peld', 'layher', M.fenolica, a.x0 + .08, a.x1 - .08, i * FILA - .50, i * FILA, nivel(i - 1), nivel(i) - .25);
    for (let i = 1; i < c.hileras; i++) for (const x of [a.x0 + .06, a.x1 - .06]) k.ibox('funda', 'textil', M.funda, x - .05, x + .05, i * FILA - .95, i * FILA, nivel(i - 1), nivel(i - 1) + 1.4);
  }

  // ---------- Frente: burladeros con el pie a +2,23, jardinera y vegetación corrida ----------
  const mitad = Array(c.bur01 / 2).fill('01');
  k.filaBurladeros([...mitad, c.central, ...mitad], -0.135, 2.24, `${c.id}·BUR`);

  // ---------- Toldo de camuflaje 2 x 2 por vano a +2,23, con caída y ollaos ----------
  const gT = new THREE.PlaneGeometry(1.98, 1.98, 6, 6); gT.rotateX(-Math.PI / 2);
  { const p = gT.attributes.position; for (let i = 0; i < p.count; i++) { const u = p.getX(i) / .99, v = p.getZ(i) / .99; p.setY(i, -0.2 * (1 - u * u) * (1 - v * v)); } gT.computeVertexNormals(); }
  for (let i = 0; i < c.vanos; i++) {
    const x = -hw + VANO * (i + 0.5);
    k.inst('toldo', 'beige', gT, M.toldo).ms.push(new THREE.Matrix4().makeTranslation(x, 2.23, 1.0));
    for (const dx of [-.93, .93]) for (const y of [-1.93, -0.07]) k.cil('ollaoT', 'beige', M.galva, [x + dx, y, 2.22], [x + dx, y, 2.24], 0.035, 'disco', false);
    k.suma('toldos'); k.suma('m2toldo', 4);
  }
  for (let i = 0; i <= c.vanos; i++) { const x = -hw + VANO * i; k.tubo([x, -2, 0], [x, -2, 2.26], 0.022); k.tubo([x, -2, 2.23], [x, 0, 2.23], 0.018);
    k.cil('base', 'layher', M.galva, [x, -2, 0], [x, -2, 0.025], 0.085, 'disco'); }
  k.tubo([-hw, -2, 2.23], [hw, -2, 2.23], 0.02);

  // ---------- Barra bajo la grada: tablas impresas 4,14 x 1,00 (2,44 + 1,70), encimera y trasbarra ----------
  const u1 = 2.44 / 4.14;                                                                                                // corridas y centradas; en la grande sobra 1,03 en cada punta
  for (let i = 0; i < c.tablas; i++) {
    const x = -c.tablas * 4.14 / 2 + 4.14 * i;
    k.tab(`${c.id}·TABLA ALMA nº ${i + 1} · 1/2`, x, x + 2.44, -0.06, -0.06 + G, 0, 1.0, { mat: M.tabla, uv: [0, u1, 0, 1] });
    k.tab(`${c.id}·TABLA ALMA nº ${i + 1} · 2/2`, x + 2.44, x + 4.14, -0.06, -0.06 + G, 0, 1.0, { mat: M.tabla, uv: [u1, 1, 0, 1] });
    k.ibox('negro', 'mob', M.negro, x + 0.01, x + 4.13, -0.12, 0.62, 1.0, 1.05);                                         // encimera
    k.ibox('mesa', 'mob', M.mesa, x + 0.01, x + 4.13, 0.56, 0.60, 0, 1.0);
    k.ibox('gris', 'mob', M.gris, x + 0.6, x + 3.5, 3.3, 3.9, 0, 0.9);                                                   // botelleros de trasbarra
  }
  k.caja('beige', M.beige, -hw, hw, FILA - 0.02, FILA, 0, 2.875);                                                      // fondo de barra de tela beige
  for (const s of [-1, 1]) k.lona('beige', M.beige, [[0, 0], [fondo, 0], [fondo, 2.375], [0, 2.375]], s * (hw + 0.03));   // testeros
  k.suma('m2beige', F * 2.875 + 2 * fondo * 2.375);

  // ---------- Trasera de madera en tableros de 2,44 (1,22 + tira), abierta en los accesos ----------
  c.tramos.forEach(([a, b], i) => k.panelar(`${c.id}·TRASERA T${i + 1}`, a, b, fondo + 0.135, fondo + 0.135 + G, zUlt - 0.155, zUlt - 0.155 + c.traseraH, { vs: [1.22, c.traseraH - 1.22], n: 1 }));

  // ---------- Barandillas con funda negra, abiertas en los pasos ----------
  for (let i = 1; i < c.hileras; i++) c.tramos.forEach(([a, b]) => k.baranda(a, i * FILA, b, i * FILA, nivel(i), { h: 0.90, funda: true }));
  for (const s of [-1, 1]) {
    k.baranda(s * hw, 0, s * hw, FILA, nivel(0), { funda: true, lado: s }); k.baranda(s * hw, FILA, s * hw, 6.21, nivel(1), { funda: true, lado: s });
    for (let i = 2; i < c.hileras; i++) k.baranda(s * hw, i * FILA, s * hw, (i + 1) * FILA, nivel(i), { funda: true, lado: s });
  }
  c.tramos.forEach(([a, b]) => k.baranda(a, fondo, b, fondo, zUlt, { funda: true, lado: -1 }));

  // ---------- Palcos: sofás y mesas bajas ----------
  const porFila = Array(c.hileras).fill(0); for (let i = 0; i < c.sofas; i++) porFila[i % c.hileras]++;
  porFila.forEach((n, f) => {
    for (let j = 0; j < n; j++) {
      const x = -hw + F * (j + 0.5) / n, y = f * FILA + 3.0, z = nivel(f);
      k.ibox('sofa', 'mob', M.sofa, x - 0.9, x + 0.9, y - 0.42, y + 0.30, z + 0.05, z + 0.42);
      k.ibox('sofa', 'mob', M.sofa, x - 0.9, x + 0.9, y + 0.20, y + 0.42, z + 0.42, z + 0.80);
      for (const d of [-0.9, 0.78]) k.ibox('sofa', 'mob', M.sofa, x + d, x + d + 0.12, y - 0.42, y + 0.42, z + 0.42, z + 0.60);
      k.cil('mesaB', 'mob', M.mesa, [x, y - 1.25, z + 0.32], [x, y - 1.25, z + 0.38], 0.36, 'disco');
      k.cil('mesaP', 'mob', M.negro, [x, y - 1.25, z], [x, y - 1.25, z + 0.32], 0.04, 'disco');
      k.suma('sofás');
    }
  });

  // ---------- Torres de atrás: camuflaje a dos aguas (+10,27 delante, +8,27 detrás), pantalla vertical de 3,00 x 5,00 y dos escalas de wash ----------
  for (const xt of c.torres) {
    const a = xt - 1.115, b = xt + 1.115, y0 = fondo, y1 = fondo + 2.15, y2 = fondo + 4.22;
    k.layher(a + .08, b - .08, y0 + .08, y1 - .03, zUlt, 10.2, { nivel: 2.0 }); k.layher(a + .08, b - .08, y1, y2 - .08, 0, 8.2, { nivel: 2.0 });
    for (const x of [a, b]) k.lona('beige', M.camo, [[y0, 0], [y2, 0], [y2, 8.27], [y1, 10.27], [y0, 10.27]], x);
    k.lonaY('beige', M.camo, [[a, 0], [b, 0], [b, 8.27], [a, 8.27]], y2); k.lonaY('beige', M.camo, [[a, 8.27], [b, 8.27], [b, 10.27], [a, 10.27]], y1);
    k.suma('m2camo', 2 * (2.15 * 10.27 + 2.07 * 9.27) + 2.23 * 10.27); k.suma('torres');
    k.ibox('negro', 'led', M.negro, xt - 1.5, xt + 1.5, fondo - .33, fondo - .27, 4.83, 9.82); k.led(xt - 1.5, xt + 1.5, fondo - .41, fondo - .34, 4.83, 9.82);
    k.ibox('beigeV', 'beige', M.beige, xt - 2.5, xt + 2.5, fondo - .40, fondo - .28, 9.98, 10.35);
    for (const s of [-1, 1]) { const x = xt + s * 2.0, y = fondo - .37;
      for (const d of [-.36, .36]) k.cil('truss', 'ref', M.negro, [x + d, y, 6.39], [x + d, y, 10.22], 0.025);
      for (let z = 6.45; z < 10.2; z += 0.6) k.cil('truss', 'ref', M.negro, [x - .36, y, z], [x + .36, y, z], 0.015);
      for (let w = 0; w < 4; w++) k.cabeza(x, y - .1, 6.5 + w * 0.95, false);
      k.suma('escalas'); }
  }

  // ---------- Luces y cotas ----------
  for (const x of [-hw * 0.6, 0, hw * 0.6]) k.luces.push([x, -0.5, 1.9, 0xffc890, 260]);
  k.cota([-hw, 0, 0], [hw, 0, 0], `Frente ${F.toFixed(2).replace('.', ',')} · ${c.vanos} vanos`, [0, -4.5, 0]);
  k.cota([-c.total / 2, 0, 0], [c.total / 2, 0, 0], `Total ${c.total.toFixed(2).replace('.', ',')}`, [0, -7, 0]);
  k.cota([hw, 0, 0], [hw, fondo, 0], `Fondo ${fondo.toFixed(2).replace('.', ',')}`, [VANO + 2, 0, 0]);
k.nivel([c.torres[0], fondo, 10.35], 'Torres +10,27'); k.nivel([hw + 1.0, 7.2, 4.5], 'Descansillo +2,875'); for (const a of c.accesos) k.nivel([(a.x0 + a.x1) / 2, fondo + 1, zUlt + 1.7], 'Acceso trasero');
  k.nivel([-hw - 1.5, 0, 3.85], 'Burladeros +3,86'); k.nivel([-hw - 1.5, 0, 2.23], 'Paso libre +2,23');
  for (let i = 0; i < c.hileras; i++) k.nivel([hw + 1.5, (i + .5) * FILA, nivel(i)], `+${nivel(i).toFixed(3).replace('.', ',')}`);
  k.cerrar();
}
