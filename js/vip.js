// 2 y 3 · Gradas VIP (mismo sistema, distinta medida)
import * as THREE from 'three';
const VANO = 2.07, FILA = 4.14, G = 0.018;

export const VIP_G = { id: 'VG', vanos: 25, hileras: 3, total: 61.46, bur01: 12, central: '02', tablas: 12, traseraW: 47.61, traseraH: 1.60, sofas: 55, escalas: 6 };
export const VIP_P = { id: 'VP', vanos: 18, hileras: 2, total: 46.97, bur01: 8, central: '04', tablas: 9, traseraW: 35.19, traseraH: 1.75, sofas: 12, escalas: 4 };

export function construirVip(k, c) {
  const M = k.M, F = c.vanos * VANO, hw = F / 2, fondo = c.hileras * FILA, esc = (c.total - F) / 2;
  const nivel = i => 2.375 + 0.5 * i, zUlt = nivel(c.hileras - 1);
  k.cotaH = 0.8;

  // ---------- Layher, tarima y escaleras de los testeros ----------
  for (let i = 0; i < c.hileras; i++) {
    k.layher(-hw, hw, i * FILA + (i ? 0 : 0.153), (i + 1) * FILA, 0, nivel(i) - 0.09, { nivel: 1.05, niveles: i === 0 ? [2.23] : null });
    k.tarima(-hw, hw, i * FILA, (i + 1) * FILA, nivel(i));
  }
  { const hc = F - c.tablas * 4.14, nod = Array.from({ length: c.vanos + 1 }, (_, i) => -hw + VANO * i);                 // sin cruzar el paso central de la barra
    for (const z of [0.25, 0.85]) for (const [xa, xb] of hc > 0.01 ? [[-hw, -hc / 2], [hc / 2, hw]] : [[-hw, hw]]) k.horiz([xa, 0.153, z], [xb, 0.153, z], 0.021, nod); }   // horizontales del frente de barra (llevan las tablas)
  const nP = 13, run = nP * 0.29, rell = esc - run;
  for (const s of [-1, 1]) {
    k.escalera({ x: s * (hw + esc), y: 1.25, eje: 'x', sent: -s, ancho: 1.9, z1: 2.375, n: nP });
    k.tarima(Math.min(s * hw, s * (hw + rell)), Math.max(s * hw, s * (hw + rell)), 0.2, 2.3, 2.375);                    // rellano
    k.layher(Math.min(s * (hw + 0.05), s * (hw + rell)), Math.max(s * (hw + 0.05), s * (hw + rell)), 0.25, 2.25, 0, 2.28, { paso: 2.0, nivel: 1.0 });
    k.baranda(s * (hw + rell), 2.3, s * hw, 2.3, 2.375, {}); k.baranda(s * (hw + rell), 0.2, s * hw, 0.2, 2.375, {});
  }

  // ---------- Frente: burladeros con el pie a +2,23, jardinera y vegetación corrida ----------
  const mitad = Array(c.bur01 / 2).fill('01');
  k.filaBurladeros([...mitad, c.central, ...mitad], 0, 2.23, `${c.id}·BUR`);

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
  const hueco = F - c.tablas * 4.14, u1 = 2.44 / 4.14;
  for (let i = 0; i < c.tablas; i++) {
    const izq = i < c.tablas / 2; let x;
    if (hueco > 0.01) x = izq ? -hw + 4.14 * i : hueco / 2 + 4.14 * (i - Math.ceil(c.tablas / 2)); else x = -hw + 4.14 * i;
    k.tab(`${c.id}·TABLA ALMA nº ${i + 1} · 1/2`, x, x + 2.44, 0, G, 0, 1.0, { mat: M.tabla, uv: [0, u1, 0, 1] });
    k.tab(`${c.id}·TABLA ALMA nº ${i + 1} · 2/2`, x + 2.44, x + 4.14, 0, G, 0, 1.0, { mat: M.tabla, uv: [u1, 1, 0, 1] });
    k.ibox('negro', 'mob', M.negro, x + 0.01, x + 4.13, -0.12, 0.62, 1.0, 1.05);                                         // encimera
    k.ibox('mesa', 'mob', M.mesa, x + 0.01, x + 4.13, 0.56, 0.60, 0, 1.0);
    k.ibox('gris', 'mob', M.gris, x + 0.6, x + 3.5, 3.3, 3.9, 0, 0.9);                                                   // botelleros de trasbarra
  }
  k.caja('beige', M.beige, -hw, hw, FILA - 0.02, FILA, 0, 2.875);                                                      // fondo de barra de tela beige
  for (const s of [-1, 1]) k.lona('beige', M.beige, [[0, 0], [fondo, 0], [fondo, 2.375], [0, 2.375]], s * (hw + 0.03));   // testeros
  k.suma('m2beige', F * 2.875 + 2 * fondo * 2.375);

  // ---------- Trasera de madera corrida en tableros de 2,44 (1,22 + tira) ----------
  k.panelar(`${c.id}·TRASERA`, -c.traseraW / 2, c.traseraW / 2, fondo + 0.135, fondo + 0.135 + G, zUlt, zUlt + c.traseraH, { vs: [1.22, c.traseraH - 1.22], n: 1 });

  // ---------- Barandillas con funda de textil negro módulo a módulo (h 1,10) ----------
  for (let i = 1; i < c.hileras; i++) k.baranda(-hw, i * FILA, hw, i * FILA, nivel(i), { funda: true });
  for (const s of [-1, 1]) {
    k.baranda(s * hw, 2.3, s * hw, FILA, nivel(0), { funda: true, lado: s });
    for (let i = 1; i < c.hileras; i++) k.baranda(s * hw, i * FILA, s * hw, (i + 1) * FILA, nivel(i), { funda: true, lado: s });
  }
  k.baranda(-hw, fondo, hw, fondo, zUlt, { funda: true, lado: -1 });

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

  // ---------- Escalas con 4 wash cada una (por otros) ----------
  for (let e = 0; e < c.escalas; e++) {
    const x = -c.traseraW / 2 + c.traseraW * (e + 0.5) / c.escalas, y = fondo + 0.35, z0 = zUlt, z1 = zUlt + 4.2;
    for (const d of [-0.15, 0.15]) k.cil('truss', 'ref', M.negro, [x + d, y, z0], [x + d, y, z1], 0.025);
    for (let z = z0 + 0.3; z < z1; z += 0.4) k.cil('truss', 'ref', M.negro, [x - 0.15, y, z], [x + 0.15, y, z], 0.015);
    for (let w = 0; w < 4; w++) k.cabeza(x, y - 0.3, z0 + 1.9 + w * 0.7, false);
    k.suma('escalas');
  }

  // ---------- Luces y cotas ----------
  for (const x of [-hw * 0.6, 0, hw * 0.6]) k.luces.push([x, -0.5, 1.9, 0xffc890, 260]);
  k.cota([-hw, 0, 0], [hw, 0, 0], `Frente ${F.toFixed(2).replace('.', ',')} · ${c.vanos} vanos`, [0, -4.5, 0]);
  k.cota([-c.total / 2, 0, 0], [c.total / 2, 0, 0], `Total ${c.total.toFixed(2).replace('.', ',')}`, [0, -7, 0]);
  k.cota([hw, 0, 0], [hw, fondo, 0], `Fondo ${fondo.toFixed(2).replace('.', ',')}`, [esc + 2, 0, 0]);
  k.cota([-c.traseraW / 2, fondo, zUlt + c.traseraH], [c.traseraW / 2, fondo, zUlt + c.traseraH], `Trasera ${c.traseraW.toFixed(2).replace('.', ',')} x ${c.traseraH.toFixed(2).replace('.', ',')}`, [0, 0, 5]);
  k.nivel([-hw - 1.5, 0, 3.85], 'Burladeros +3,85'); k.nivel([-hw - 1.5, 0, 2.23], 'Paso libre +2,23');
  for (let i = 0; i < c.hileras; i++) k.nivel([hw + 1.5, (i + .5) * FILA, nivel(i)], `+${nivel(i).toFixed(3).replace('.', ',')}`);
  k.cerrar();
}
