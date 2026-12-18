// 4 · Pórtico de acceso (dos caras iguales, simétrico) · v5: sin cajones, frente plano fresado a CNC, vértice +7,20, ventanas en óvalo
import * as THREE from 'three';
import { simbolo, SIM } from './simbolo.js';

const W = 20.66 / 2;          // medio ancho
const D = 2.61 / 2;           // medio fondo del cuerpo de madera
const PILAR = 2.30 / 2, PATA = 3.20, Z_PASO = 3.15, Z_CUERPO = 5.40, G = 0.018;
const X_REC = 9.38, Z_VERT = 7.20;                       // la cumbrera sube recta desde +5,40 (a 9,38 del eje) hasta el vértice a +7,20
const techo = x => Math.abs(x) >= X_REC ? Z_CUERPO : Z_CUERPO + (X_REC - Math.abs(x)) * (Z_VERT - Z_CUERPO) / X_REC;
const VEN = { cx: 6.48, L: 5.80, z0: 3.60, z1: 4.90 };    // ventana en óvalo para la pantalla (una por lado y cara)
const RV = (VEN.z1 - VEN.z0) / 2, ZV = (VEN.z0 + VEN.z1) / 2, XV = [VEN.cx - VEN.L / 2, VEN.cx + VEN.L / 2];
const semi = x => { const d = Math.max(0, XV[0] + RV - Math.abs(x), Math.abs(x) - (XV[1] - RV)); return Math.sqrt(Math.max(0, RV * RV - d * d)); };
const pie = x => { const a = Math.abs(x); return a > PILAR + 1e-6 && a < W - PATA - 1e-6 ? Z_PASO : 0; };
const enVentana = x => Math.abs(x) > XV[0] + 1e-6 && Math.abs(x) < XV[1] - 1e-6;
const CORTES = [0, PILAR, XV[0], W - PATA, XV[1], W];     // juntas verticales obligadas de media cara
const RANURA = 0.305;                                     // paso del fresado vertical (4 por tablero)

export function construirPortico(k) {
  const M = k.M, v = { vertical: true };
  k.cotaH = 0.42;

  // ---------- Tres torres Layher dentro, a +5,33 (se ven al apagar la madera) ----------
  for (const [a, b] of [[-W + 0.15, -W + PATA - 0.15], [-PILAR + 0.15, PILAR - 0.15], [W - PATA + 0.15, W - 0.15]])
    k.layher(a, b, -D + 0.15, D - 0.15, 0, 5.33, { paso: 1.45, niveles: [0.3, 1.8, 3.3, 4.8, 5.27] });
  for (const y of [-D + 0.15, D - 0.15]) for (const z of [3.3, 4.8, 5.27]) k.horiz([-W + 0.15, y, z], [W - 0.15, y, z], 0.024, []);   // vigas del dintel

  // ---------- Estructura de la cumbrera: dos escalones de Layher sobre las torres ----------
  k.layher(-6.2, 6.2, -D + 0.15, D - 0.15, 5.33, 5.80, { niveles: [5.75], diag: false, interior: false });
  k.layher(-3.0, 3.0, -D + 0.15, D - 0.15, 5.80, 6.50, { niveles: [6.45], diag: false, interior: false });

  // ---------- Frentes SIN cajones: tablero plano fresado a CNC, recortado con la cumbrera y las ventanas en óvalo ----------
  // Cada columna (≤ 1,22 de ancho) se parte en alturas ≤ 2,44; las que caen en una ventana llevan el arco fresado.
  const poli = (x0, x1, zb, zt, n) => { const p = []; for (let i = 0; i <= n; i++) { const x = x0 + (x1 - x0) * i / n; p.push([x, zb(x)]); }
    for (let i = n; i >= 0; i--) { const x = x0 + (x1 - x0) * i / n; p.push([x, zt(x)]); } return p; };
  for (const cara of [-1, 1]) { let nf = 0;
    const o = { y: cara < 0 ? -D : D - G, n: [0, cara, 0], anc: { s: -cara }, sin: 'atornillado al bastidor' }, nom = cara < 0 ? 'cara A' : 'cara B';
    const pon = (x0, x1, zb, zt, n = 1) => { const pts = poli(x0, x1, zb, zt, n); if (Math.max(...pts.map(q => q[1])) - Math.min(...pts.map(q => q[1])) < 0.02) return;
      const xs = [x0, (x0 + x1) / 2, x1], za = Math.max(...xs.map(zb)), zc = Math.min(...xs.map(zt)) - 0.03;                      // el montante no asoma por la cumbrera ni cruza la ventana
      k.forma(`FRE · ${nom} · ${String(++nf).padStart(3, '0')}`, pts, G, zc - za > 0.25 ? { ...o, anc: { s: -cara, z0: za, z1: zc } } : { ...o, anc: null, sin: 'atornillado a la pieza contigua' }); };
    for (const lado of [-1, 1]) for (let c = 0; c < CORTES.length - 1; c++) {
      const a = CORTES[c], b = CORTES[c + 1], n = Math.ceil((b - a) / 1.22 - 1e-6);
      for (let i = 0; i < n; i++) {
        const u0 = a + (b - a) * i / n, u1 = a + (b - a) * (i + 1) / n, x0 = lado > 0 ? u0 : -u1, x1 = lado > 0 ? u1 : -u0, xm = (x0 + x1) / 2, p0 = pie(xm);
        const sube = (zIni, zt, m) => { let z = zIni; const alto = () => Math.max(zt(x0), zt(x1), zt(xm)) - z, bajo = () => Math.min(zt(x0), zt(x1), zt(xm)) - z;
          while (alto() > 2.44 + 1e-6) { const z2 = z + Math.min(2.44, bajo() > 2.44 + 0.35 ? 2.44 : bajo() / 2); pon(x0, x1, () => z, () => z2); z = z2; }
          const zz = z; pon(x0, x1, () => zz, zt, m); };
        if (enVentana(xm)) { sube(p0, x => ZV - semi(x), 28); pon(x0, x1, x => ZV + semi(x), techo, 28); }
        else sube(p0, techo, 1);
      }
    }
    // fresado vertical (ranura de CNC) cada 0,305
    for (let x = -W + RANURA / 2; x < W; x += RANURA) { const p0 = pie(x), y0 = cara * (D - 0.001), y1 = cara * (D + 0.003);
      const tr = enVentana(x) && semi(x) > 0.01 ? [[p0, ZV - semi(x)], [ZV + semi(x), techo(x) - 0.01]] : [[p0, techo(x) - 0.01]];
      for (const [z0, z1] of tr) if (z1 - z0 > 0.03) k.ibox('ranura', 'madera', M.ranura, x - 0.004, x + 0.004, y0, y1, z0, z1, false); }
  }
  // ---------- Resto del cuerpo: testeros, jambas, intradós y cubierta inclinada ----------
  for (const s of [-1, 1]) {
    k.panelar(`CUE · testero ${s < 0 ? 'izq.' : 'dcho.'}`, s * W - s * G, s * W, -D + G, D - G, 0, Z_CUERPO, { ...v, n: s });
    k.panelar(`CUE · jamba pata ${s < 0 ? 'izq.' : 'dcha.'}`, s * (W - PATA), s * (W - PATA) + s * G, -D + G, D - G, 0, Z_PASO, { ...v, n: -s });
    k.panelar(`CUE · jamba pilar ${s < 0 ? 'izq.' : 'dcha.'}`, s * PILAR - s * G, s * PILAR, -D + G, D - G, 0, Z_PASO, { ...v, n: s });
    k.panelar(`CUE · intradós ${s < 0 ? 'izq.' : 'dcho.'}`, s * PILAR, s * (W - PATA), -D + G, D - G, Z_PASO, Z_PASO + G, { eje: 'z', n: -1 });
    // cubierta en molton negro M1 (sin madera): paño plano en el extremo y paño inclinado hasta el vértice
    k.caja('textil', M.textil, s * X_REC, s * (W - G), -D + G, D - G, Z_CUERPO - 0.03, Z_CUERPO - 0.026, false);
    const Lr = Math.hypot(X_REC, Z_VERT - Z_CUERPO), ang = Math.atan2(Z_VERT - Z_CUERPO, X_REC);
    const tela = new THREE.Mesh(new THREE.BoxGeometry(Lr, 0.004, 2 * D - 2 * G), M.textil); tela.position.set(s * X_REC / 2, (Z_CUERPO + Z_VERT) / 2 - 0.03, 0); tela.rotation.z = s > 0 ? -ang : ang;
    k.add('textil', tela, false); k.suma('m2molton', (Lr + W - G - X_REC) * (2 * D - 2 * G));
  }

  // ---------- Pantallas LED: 4 de 6,00 x 1,50 en módulos de 0,50, detrás de las ventanas ----------
  for (const cara of [-1, 1]) for (const lado of [-1, 1]) {
    k.led(lado * VEN.cx - 3, lado * VEN.cx + 3, cara * (D - G - 0.03), cara * (D - G - 0.09), 3.50, 5.00);
    // placa «LOGO» en cada pata (EV la deja por definir)
    k.ibox('gris', 'led', M.gris, lado * 8.73 - 1.22, lado * 8.73 + 1.22, cara * (D + 0.005), cara * (D + 0.025), 1.95, 2.95);
    k.plano('led', M.rotulo, lado * 8.73, cara * (D + 0.03), 2.45, 2.40, 0.86, cara > 0);
  }

  // ---------- Símbolo central (silueta de EV): una losa por cara, de chapa perforada óxido con canto de madera ----------
  // Cada losa: cara de chapa despiezada (≤ 2,44 x 1,22) + canto de tablero de 0,30 de fondo (supuesto) siguiendo todo el contorno
  const S = simbolo(), yF = 3.41 / 2, CH = 0.003;
  for (const cara of [-1, 1]) {
    const nom = cara < 0 ? 'cara A' : 'cara B', ya = cara * yF;
    for (const p of S.piezas) k.forma(`SIM · ${nom} · chapa ${p.nom}`, p.pts, CH, { y: cara < 0 ? -yF - CH : yF, mat: M.oxido, tipo: 'chapa', n: [0, cara, 0], sin: 'atornillada al bastidor (chapa)' });
    const pts = []; for (let i = 0; i <= 48; i++) { const t = i / 48 * Math.PI * 2; pts.push([(SIM.Ri - 0.03) * Math.cos(t), cara * (yF + 0.03), SIM.cz + (SIM.Ri - 0.03) * Math.sin(t)]); }
    k.cordon(pts, 0.03);                                                           // halo ámbar en el canto interior del aro
  }
  // Canto de madera: el símbolo es un cuerpo macizo que une las dos caras (3,11 de fondo); solo se ve lo que sale del pórtico
  { let nc = 0; const cod = () => `SIM · canto ${++nc}`, yi = yF - 0.15, dentroCuerpo = (x, z) => z < techo(x) && (z > Z_PASO || Math.abs(x) < PILAR);
    const fondos = (x, z, hueco) => hueco || dentroCuerpo(x, z) ? [[-yi, -D], [D, yi]] : [0, 1, 2].map(i => [-yi + i * 2 * yi / 3, -yi + (i + 1) * 2 * yi / 3]);
    for (const [R, a0, a1, dentro] of S.arcos) { const n = Math.ceil(R * (a1 - a0) / 1.22 - 1e-6);
      for (let i = 0; i < n; i++) { const p = a0 + (a1 - a0) * i / n, q = a0 + (a1 - a0) * (i + 1) / n, m = (p + q) / 2;
        for (const [ya, yb] of fondos(R * Math.cos(m), SIM.cz + R * Math.sin(m), dentro)) { k.curva(cod(), R, p, q, ya, yb, SIM.cz, { dentro }); k.suma('mlCanto', R * (q - p)); } } }
    S.rectas.forEach(([p, q], ir) => { const hueco = ir % 8 === 2 || ir % 8 === 3, L = Math.hypot(q[0] - p[0], q[1] - p[1]), ang = Math.atan2(q[1] - p[1], q[0] - p[0]), n = Math.ceil(L / 2.44 - 1e-6);
      for (let i = 0; i < n; i++) { const t = (i + .5) / n, x = p[0] + (q[0] - p[0]) * t, z = p[1] + (q[1] - p[1]) * t;
        for (const [ya, yb] of fondos(x, z, hueco)) { k.tabGirado(cod(), L / n, yb - ya, [x, (ya + yb) / 2, z], ang); k.suma('mlCanto', L / n); } } }); }
  // pedestal gris claro bajo cada pie, plantas y focos cálidos de suelo entre las patas
  for (const s of [-1, 1]) {
    for (const cara of [-1, 1]) { k.vegMata(s * 0.95, cara * (yF + 0.12), 0.25, 0.32, 160); k.vegMata(s * 0.42, cara * (yF + 0.18), 0.2, 0.26, 110);
      k.ibox('negro', 'ref', M.negro, s * 0.68 - 0.07, s * 0.68 + 0.07, cara * (yF + 0.30) - 0.07, cara * (yF + 0.30) + 0.07, 0, 0.12);
      k.luces.push([s * 0.68, cara * (yF + 0.3), 0.5, 0xffb060, 60]); }
  }

  // ---------- Luces y cotas ----------
  k.luces.push([0, -3.2, 4.4, 0xffa040, 320], [0, 3.2, 4.4, 0xffa040, 320], [-6.48, -2.6, 3.4, 0x4aa0ff, 160], [6.48, -2.6, 3.4, 0x4aa0ff, 160]);
  k.cota([-W, -D, 0], [W, -D, 0], 'Ancho 20,66', [0, -4.2, 0]);
  k.cota([PILAR, -D, 0], [W - PATA, -D, 0], 'Paso 5,98', [0, -2.4, 0]); k.cota([-W + PATA, -D, 0], [-PILAR, -D, 0], 'Paso 5,98', [0, -2.4, 0]);
  k.cota([W, -D, 0], [W, D, 0], 'Fondo 2,61', [1.6, 0, 0]);
  k.cota([W, -D, 0], [W, -D, Z_CUERPO], 'Cuerpo +5,40', [1.6, -0.4, 0]);
  k.nivel([4.1, -D - 0.3, Z_PASO], 'Paso libre +3,15'); k.nivel([0, -yF, SIM.H], 'Símbolo +7,31'); k.nivel([-1.6, -D - 0.25, Z_VERT], 'Vértice +7,20'); k.nivel([-6.48, -D - 0.25, VEN.z1], 'Ventana +3,60 / +4,90');
  k.cerrar();
}
