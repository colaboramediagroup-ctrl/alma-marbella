// Símbolo de Alma (silueta única, simétrica): aro + «A» de dos patas rectas que atraviesan el aro y bajan a dos pies.
// Medidas reales del pórtico en metros (x desde el eje, z desde el suelo): 5,79 de ancho x 7,31 de alto.
export const SIM = { W: 5.79, H: 7.31, cz: 4.45, Re: 2.857, Ri: 2.143 };

const { cz, Re, Ri } = SIM;
const A0 = [0.738, 6.462], PIE_E = [2.410, 0.762], APICE = [0, 6.414], PIE_I = [1.662, 0.762], ZP = 0.762, X_PIE = [1.39, 2.895];
const mE = (PIE_E[0] - A0[0]) / (A0[1] - PIE_E[1]), mI = PIE_I[0] / (APICE[1] - PIE_I[1]);
const xE = z => A0[0] + mE * (A0[1] - z), xI = z => mI * (APICE[1] - z);                       // canto exterior e interior de la pata derecha

// corte inferior de la recta x = x0 + m (zt - z) con el círculo de radio R
function corte(x0, m, zt, R) {
  const h = zt - cz, a = m * m + 1, b = 2 * (x0 * m - h), c = x0 * x0 + h * h - R * R, w = (-b + Math.sqrt(b * b - 4 * a * c)) / (2 * a);
  return [x0 + m * w, zt - w];
}
const ang = p => Math.atan2(p[1] - cz, p[0]);
const arc = (R, a0, a1, n) => { const o = []; for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n; o.push([R * Math.cos(a), cz + R * Math.sin(a)]); } return o; };
const esp = pts => pts.map(p => [-p[0], p[1]]).reverse();
const nArc = (R, a0, a1) => Math.max(3, Math.ceil(Math.abs(a1 - a0) * R / 0.16));

const B = corte(A0[0], mE, A0[1], Ri);       // canto exterior con el círculo interior (abajo)
const P = corte(A0[0], mE, A0[1], Re);       // canto exterior con el círculo exterior (abajo)
const C = corte(0, mI, APICE[1], Ri);        // canto interior con el círculo interior (abajo)
const Q = corte(0, mI, APICE[1], Re);        // canto interior con el círculo exterior (abajo)
const aA = ang(A0), aB = ang(B), aP = ang(P), aC = ang(C), aQ = ang(Q), PI = Math.PI;

export function simbolo() {
  // ---- contorno exterior (antihorario) y los tres huecos ----
  const ext = [[X_PIE[0], 0], [X_PIE[1], 0], [X_PIE[1], ZP], PIE_E, ...arc(Re, aP, PI - aP, nArc(Re, aP, PI - aP)),
    [-PIE_E[0], ZP], [-X_PIE[1], ZP], [-X_PIE[1], 0], [-X_PIE[0], 0], [-X_PIE[0], ZP], [-PIE_I[0], ZP],
    ...arc(Re, PI - aQ, 2 * PI + aQ, nArc(Re, PI - aQ, 2 * PI + aQ)), PIE_I, [X_PIE[0], ZP]];
  const central = [APICE, ...arc(Ri, aC, -PI - aC, nArc(Ri, aC, -PI - aC))];
  const gajoD = [...arc(Ri, aA, aB, nArc(Ri, aA, aB))], gajoI = esp(gajoD);
  // ---- despiece de una cara en piezas ≤ 2,44 x 1,22 (sin solapes): 8 sectores de aro, 4 tramos de pata dentro, 2 fuera y 2 pies ----
  const piezas = [];
  for (let i = 0; i < 8; i++) { const a0 = -PI / 2 + i * PI / 4, a1 = a0 + PI / 4; piezas.push({ nom: `aro ${i + 1}/8`, pts: [...arc(Re, a0, a1, 8), ...arc(Ri, a1, a0, 8)] }); }
  const zs = 4.50, Lo = [xE(zs), zs], Li = [xI(zs), zs];
  const supD = [A0, Lo, Li, APICE, ...arc(Ri, PI / 2, aA, 5)], infD = [Lo, ...arc(Ri, aB, aC, 5), Li];
  const bajoD = [PIE_I, PIE_E, ...arc(Re, aP, aQ, 5)], pieD = [[X_PIE[0], 0], [X_PIE[1], 0], [X_PIE[1], ZP], [X_PIE[0], ZP]];
  for (const [nom, pts] of [['pata sup.', supD], ['pata inf.', infD], ['pata bajo aro', bajoD], ['pie', pieD]]) {
    piezas.push({ nom: nom + ' dcha.', pts }); piezas.push({ nom: nom + ' izq.', pts: esp(pts) });
  }
  // ---- cantos (perímetro sin el apoyo de los pies en el suelo): rectas [p, q] y arcos [R, a0, a1, dentro] ----
  const rectasD = [[PIE_E, P], [Q, PIE_I], [A0, B], [C, APICE], [[X_PIE[1], 0], [X_PIE[1], ZP]], [[X_PIE[1], ZP], PIE_E], [PIE_I, [X_PIE[0], ZP]], [[X_PIE[0], ZP], [X_PIE[0], 0]]];
  const rectas = [...rectasD, ...rectasD.map(([p, q]) => [[-q[0], q[1]], [-p[0], p[1]]])];
  const arcos = [[Re, aP, PI - aP, false], [Re, PI - aQ, 2 * PI + aQ, false], [Ri, -PI - aC, aC, true], [Ri, aB, aA, true], [Ri, PI - aA, PI - aB, true]];
  let per = 0; for (const [p, q] of rectas) per += Math.hypot(q[0] - p[0], q[1] - p[1]); for (const [R, a0, a1] of arcos) per += R * Math.abs(a1 - a0);
  return { ext, huecos: [central, gajoD, gajoI], piezas, rectas, arcos, perimetro: per, area: area(ext) - area(central) - 2 * area(gajoD) };
}
export function area(pts) { let s = 0; for (let i = 0; i < pts.length; i++) { const p = pts[i], q = pts[(i + 1) % pts.length]; s += p[0] * q[1] - q[0] * p[1]; } return Math.abs(s) / 2; }

// Dibuja la silueta en un canvas 2D dentro de la caja (x, y, alto): relleno «evenodd»
export function trazaSimbolo(g, x, y, alto) {
  const S = simbolo(), k = alto / SIM.H, cx = x + SIM.W / 2 * k;
  g.beginPath();
  for (const c of [S.ext, ...S.huecos]) { c.forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](cx + p[0] * k, y + alto - p[1] * k)); g.closePath(); }
  g.fill('evenodd');
}
