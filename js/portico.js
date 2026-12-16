// 4 · Pórtico de acceso (dos caras iguales, simétrico)
import { simbolo, SIM } from './simbolo.js';

const W = 20.66 / 2;          // medio ancho
const D = 2.61 / 2;           // medio fondo del cuerpo de madera
const PILAR = 2.30 / 2, PATA = 3.20, Z_PASO = 3.15, Z_CUERPO = 5.40, G = 0.018;
const RAN = [3.60, 4.90];     // ranura de pantalla

const CAB = [7.20, 7.20, 7.10, 6.99, 6.89, 6.79, 6.69, 6.58, 6.48, 6.38, 6.27, 6.17, 6.07, 5.96, 5.86, 5.76, 5.66, 5.55, 5.45];
const LAMAS = CAB.map((cab, i) => ({
  cod: 'L' + String(i + 1).padStart(2, '0'),
  x: i < 13 ? 0.15 + 0.55 * i : 7.43 + 0.55 * (i - 13),
  pie: i >= 2 && i <= 12 ? Z_PASO : 0,
  cab, corte: i >= 7 && i <= 16,
}));

export function construirPortico(k) {
  const M = k.M, v = { vertical: true };
  k.cotaH = 0.42;

  // ---------- Tres torres Layher dentro, a +5,33 (se ven al apagar la madera) ----------
  for (const [a, b] of [[-W + 0.15, -W + PATA - 0.15], [-PILAR + 0.15, PILAR - 0.15], [W - PATA + 0.15, W - 0.15]])
    k.layher(a, b, -D + 0.15, D - 0.15, 0, 5.33, { paso: 1.45, niveles: [0.3, 1.8, 3.3, 4.8, 5.27] });
  for (const y of [-D + 0.15, D - 0.15]) for (const z of [3.3, 4.8, 5.27]) k.horiz([-W + 0.15, y, z], [W - 0.15, y, z], 0.024, []);   // vigas del dintel

  // ---------- Cuerpo de madera en tableros ≤ 2,44 x 1,22: caras, testeros, jambas, intradós y tapa ----------
  for (const s of [-1, 1]) {
    const cara = s < 0 ? 'cara A' : 'cara B', ya = s * D - s * G, yb = s * D;
    k.panelar(`CUE · ${cara} · pata izq.`, -W, -W + PATA, ya, yb, 0, Z_PASO, { ...v, n: s });
    k.panelar(`CUE · ${cara} · pata dcha.`, W - PATA, W, ya, yb, 0, Z_PASO, { ...v, n: s });
    k.panelar(`CUE · ${cara} · pilar`, -PILAR, PILAR, ya, yb, 0, Z_PASO, { ...v, n: s });
    k.panelar(`CUE · ${cara} · dintel`, -W, W, ya, yb, Z_PASO, Z_CUERPO, { ...v, n: s });
    k.panelar(`CUE · testero ${s < 0 ? 'izq.' : 'dcho.'}`, s * W - s * G, s * W, -D + G, D - G, 0, Z_CUERPO, { ...v, n: s });
    k.panelar(`CUE · jamba pata ${s < 0 ? 'izq.' : 'dcha.'}`, s * (W - PATA), s * (W - PATA) + s * G, -D + G, D - G, 0, Z_PASO, { ...v, n: -s });
    k.panelar(`CUE · jamba pilar ${s < 0 ? 'izq.' : 'dcha.'}`, s * PILAR - s * G, s * PILAR, -D + G, D - G, 0, Z_PASO, { ...v, n: s });
    k.panelar(`CUE · intradós ${s < 0 ? 'izq.' : 'dcho.'}`, s * PILAR, s * (W - PATA), -D + G, D - G, Z_PASO, Z_PASO + G, { eje: 'z', n: -1 });
  }
  k.panelar('CUE · tapa', -W, W, -D, D, Z_CUERPO, Z_CUERPO + G, { eje: 'z' });

  // ---------- Lamas en cajón 0,26 x 0,12 al paso de 0,55, por tramos ≤ 2,44; L08–L17 cortadas en la ranura ----------
  for (const cara of [-1, 1]) for (const lado of [-1, 1]) for (const l of LAMAS) {
    const x0 = lado * l.x - 0.13, x1 = lado * l.x + 0.13, y0 = cara * (D + 0.10), y1 = cara * (D + 0.22);
    const segs = l.corte ? [[l.pie, RAN[0]], [RAN[1], l.cab]].filter(s => s[1] - s[0] > 0.01) : [[l.pie, l.cab]], trozos = [];
    for (const [a, b] of segs) { const n = Math.ceil((b - a) / 2.44 - 1e-6); for (let i = 0; i < n; i++) trozos.push([a + (b - a) * i / n, a + (b - a) * (i + 1) / n]); }
    trozos.forEach(([a, b], i) => k.tab(`${l.cod} · cara ${cara < 0 ? 'A' : 'B'} · ${lado < 0 ? 'izq.' : 'dcha.'} · ${i + 1}/${trozos.length}`, x0, x1, y0, y1, a, b, { tipo: 'lama', eje: 'y', n: cara, junta: 0.0015 }));
    k.suma('lamas');
  }

  // ---------- Pantallas LED: 4 bandas de 6,00 x 1,50 en módulos de 0,50, detrás de las lamas ----------
  for (const cara of [-1, 1]) for (const lado of [-1, 1]) {
    k.led(lado * 5.3 - 3, lado * 5.3 + 3, cara * (D + 0.03), cara * (D + 0.07), 3.50, 5.00);
    // placa «LOGO» en cada pata (EV la deja por definir)
    k.ibox('gris', 'led', M.gris, lado * 8.73 - 1.22, lado * 8.73 + 1.22, cara * (D + 0.225), cara * (D + 0.245), 1.55, 2.45);
    k.plano('led', M.rotulo, lado * 8.73, cara * (D + 0.25), 2.0, 2.40, 0.86, cara > 0);
  }

  // ---------- Símbolo central (silueta de EV): una losa por cara, de chapa perforada óxido con canto de madera ----------
  // Cada losa: cara de chapa despiezada (≤ 2,44 x 1,22) + canto de tablero de 0,30 de fondo (supuesto) siguiendo todo el contorno
  const S = simbolo(), yF = 3.41 / 2, T = 0.30, CH = 0.003;
  for (const cara of [-1, 1]) {
    const nom = cara < 0 ? 'cara A' : 'cara B', ya = cara < 0 ? -yF : yF - T, yb = ya + T;
    for (const p of S.piezas) k.forma(`SIM · ${nom} · chapa ${p.nom}`, p.pts, CH, { y: cara < 0 ? -yF - CH : yF, mat: M.oxido, tipo: 'chapa', n: [0, cara, 0], sin: 'atornillada al bastidor (chapa)' });
    let nc = 0; const cod = () => `SIM · ${nom} · canto ${++nc}`;
    for (const [R, a0, a1, dentro] of S.arcos) { const n = Math.ceil(R * (a1 - a0) / 2.44 - 1e-6);
      for (let i = 0; i < n; i++) k.curva(cod(), R, a0 + (a1 - a0) * i / n, a0 + (a1 - a0) * (i + 1) / n, ya, yb, SIM.cz, { dentro }); }
    for (const [p, q] of S.rectas) { const L = Math.hypot(q[0] - p[0], q[1] - p[1]), ang = Math.atan2(q[1] - p[1], q[0] - p[0]), n = Math.ceil(L / 2.44 - 1e-6);
      for (let i = 0; i < n; i++) { const t = (i + .5) / n; k.tabGirado(cod(), L / n, T, [p[0] + (q[0] - p[0]) * t, (ya + yb) / 2, p[1] + (q[1] - p[1]) * t], ang); } }
    const pts = []; for (let i = 0; i <= 48; i++) { const t = i / 48 * Math.PI * 2; pts.push([(SIM.Ri - 0.03) * Math.cos(t), cara * (yF + 0.03), SIM.cz + (SIM.Ri - 0.03) * Math.sin(t)]); }
    k.cordon(pts, 0.03);                                                           // halo ámbar en el canto interior del aro
  }
  k.suma('m2canto', 2 * S.perimetro * T); k.suma('mlCanto', 2 * S.perimetro);
  // pedestal gris claro bajo cada pie, plantas y focos cálidos de suelo entre las patas
  for (const s of [-1, 1]) {
    k.caja('mob', M.pedestal, Math.min(s * 1.30, s * 3.06), Math.max(s * 1.30, s * 3.06), -yF + T + 0.02, yF - T - 0.02, 0, 0.42);
    for (const cara of [-1, 1]) { k.vegMata(s * 0.95, cara * (yF + 0.12), 0.25, 0.32, 160); k.vegMata(s * 0.42, cara * (yF + 0.18), 0.2, 0.26, 110);
      k.ibox('negro', 'ref', M.negro, s * 0.68 - 0.07, s * 0.68 + 0.07, cara * (yF + 0.30) - 0.07, cara * (yF + 0.30) + 0.07, 0, 0.12);
      k.luces.push([s * 0.68, cara * (yF + 0.3), 0.5, 0xffb060, 60]); }
  }

  // ---------- Luces y cotas ----------
  k.luces.push([0, -3.2, 4.4, 0xffa040, 320], [0, 3.2, 4.4, 0xffa040, 320], [-5.3, -2.6, 3.4, 0x4aa0ff, 160], [5.3, -2.6, 3.4, 0x4aa0ff, 160]);
  k.cota([-W, -D, 0], [W, -D, 0], 'Ancho 20,66', [0, -4.2, 0]);
  k.cota([PILAR, -D, 0], [W - PATA, -D, 0], 'Paso 5,98', [0, -2.4, 0]); k.cota([-W + PATA, -D, 0], [-PILAR, -D, 0], 'Paso 5,98', [0, -2.4, 0]);
  k.cota([W, -D, 0], [W, D, 0], 'Fondo 2,61', [1.6, 0, 0]);
  k.cota([W, -D, 0], [W, -D, Z_CUERPO], 'Cuerpo +5,40', [1.6, -0.4, 0]);
  k.nivel([4.1, -D - 0.3, Z_PASO], 'Paso libre +3,15'); k.nivel([0, -yF, SIM.H], 'Símbolo +7,31'); k.nivel([-6.5, -D - 0.25, 7.2], 'Lamas +7,20 → +5,45');
  k.cerrar();
}
