// Texturas procedurales (canvas, se generan una vez) y materiales compartidos.
import * as THREE from 'three';
import { trazaSimbolo } from './simbolo.js';

export const TABLA = 0.145;        // ancho de tabla vista (m)
export const MOD = TABLA * 8;      // la textura de madera cubre 8 tablas = 1,16 m

export function rnd(seed) {        // mulberry32
  let a = seed >>> 0;
  return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}
function lienzo(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; }
function tex(c, { rep = true, srgb = true } = {}) {
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8; if (rep) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}
function motas(g, N, n, R, fn) { for (let i = 0; i < n; i++) fn(R() * N, R() * N, R); }

// ---------- Madera de tabla vertical: color + relieve + rugosidad ----------
function madera(N, pal, seed) {
  const R = rnd(seed), [c, g] = lienzo(N, N), [cb, b] = lienzo(N, N), pw = N / 8, jw = Math.max(2, N / 300);
  b.fillStyle = '#868686'; b.fillRect(0, 0, N, N);
  for (let i = 0; i < 8; i++) {
    const x0 = i * pw, L = pal.l + (R() - .5) * pal.dl, H = pal.h + (R() - .5) * 6, S = pal.s + (R() - .5) * 8;
    g.fillStyle = `hsl(${H} ${S}% ${L}%)`; g.fillRect(x0, 0, pw, N);
    g.save(); g.beginPath(); g.rect(x0, 0, pw, N); g.clip(); b.save(); b.beginPath(); b.rect(x0, 0, pw, N); b.clip();
    for (let k = 0; k < 3; k++) {                               // bandas anchas de tono
      const gx = x0 + R() * pw, gw = pw * (.2 + R() * .4), gr = g.createLinearGradient(gx - gw, 0, gx + gw, 0);
      gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(.5, R() > .5 ? `rgba(${pal.luz},${.14 * pal.k})` : `rgba(${pal.g},${.12 * pal.k})`); gr.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = gr; g.fillRect(gx - gw, 0, gw * 2, N);
    }
    for (let k = 0; k < 30; k++) {                              // veta
      const bx = x0 + R() * pw, amp = 1 + R() * (N / 200), f = 1 + Math.floor(R() * 3), ph = R() * 6.283, a = .06 + R() * .2, osc = R() > .28;
      const lw = .6 + R() * (N / 600);
      g.strokeStyle = osc ? `rgba(${pal.g},${a})` : `rgba(${pal.luz},${a * .7})`; g.lineWidth = lw;
      b.strokeStyle = osc ? `rgba(50,50,50,${a * 1.4})` : `rgba(215,215,215,${a})`; b.lineWidth = lw;
      g.beginPath(); b.beginPath();
      for (let s = 0; s <= 32; s++) { const y = s * N / 32, x = bx + Math.sin(s / 32 * 6.283 * f + ph) * amp; if (!s) { g.moveTo(x, y); b.moveTo(x, y); } else { g.lineTo(x, y); b.lineTo(x, y); } }
      g.stroke(); b.stroke();
    }
    if (R() < pal.nudos) {                                      // nudo ocasional
      const kx = x0 + pw * (.25 + R() * .5), ky = N * (.1 + R() * .8), rx = pw * (.05 + R() * .06), ry = rx * (1.4 + R());
      for (let q = 5; q > 0; q--) { g.strokeStyle = `rgba(${pal.g},${.10 + .06 * (5 - q)})`; g.lineWidth = 1.5; g.beginPath(); g.ellipse(kx, ky, rx * q * .55, ry * q * .6, 0, 0, 7); g.stroke(); }
      g.fillStyle = `rgba(${pal.g},.8)`; g.beginPath(); g.ellipse(kx, ky, rx * .5, ry * .5, 0, 0, 7); g.fill();
      b.fillStyle = 'rgba(30,30,30,.7)'; b.beginPath(); b.ellipse(kx, ky, rx * .5, ry * .5, 0, 0, 7); b.fill();
    }
    g.restore(); b.restore();
    g.fillStyle = pal.junta; g.fillRect(x0, 0, jw, N);         // junta entre tablas
    g.fillStyle = `rgba(${pal.luz},.20)`; g.fillRect(x0 + jw, 0, jw * .6, N);
    b.fillStyle = '#0c0c0c'; b.fillRect(x0, 0, jw * 1.2, N); b.fillStyle = 'rgba(255,255,255,.35)'; b.fillRect(x0 + jw * 1.2, 0, jw * .7, N);
  }
  motas(g, N, N * 1.5, R, (x, y) => { g.fillStyle = `rgba(${R() > .5 ? pal.g : pal.luz},${R() * .06})`; const s = 1 + R() * 3; g.fillRect(x, y, s, s * (2 + R() * 9)); });
  const [cr, r] = lienzo(N / 2, N / 2); r.drawImage(cb, 0, 0, N / 2, N / 2); r.fillStyle = `rgba(255,255,255,${pal.rug})`; r.fillRect(0, 0, N, N);
  return { map: tex(c), bumpMap: tex(cb, { srgb: false }), roughnessMap: tex(cr, { srgb: false }) };
}

function perforado(seed) {          // agujeros Ø10 cada 50: la tesela cubre 0,40 m (8 x 8 agujeros)
  const R = rnd(seed), N = 512, [c, g] = lienzo(N, N), [ce, e] = lienzo(N, N), p = N / 8;
  g.fillStyle = '#c4a374'; g.fillRect(0, 0, N, N);
  motas(g, N, 2500, R, (x, y) => { g.fillStyle = `rgba(${R() > .5 ? '90,60,30' : '255,235,200'},${R() * .07})`; g.fillRect(x, y, 2, 6 + R() * 20); });
  e.fillStyle = '#000'; e.fillRect(0, 0, N, N);
  for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) {
    g.fillStyle = '#3a2410'; g.beginPath(); g.arc(x * p + p / 2, y * p + p / 2, p * .12, 0, 7); g.fill();
    g.fillStyle = '#ffb648'; g.beginPath(); g.arc(x * p + p / 2, y * p + p / 2, p * .09, 0, 7); g.fill();
    e.fillStyle = '#ffa436'; e.beginPath(); e.arc(x * p + p / 2, y * p + p / 2, p * .12, 0, 7); e.fill();
  }
  return { map: tex(c), emissiveMap: tex(ce) };
}

function oxido(seed) {              // chapa perforada hexagonal fina con manchas de óxido: tesela 0,50 m
  const R = rnd(seed), N = 512, [c, g] = lienzo(N, N), [ce, e] = lienzo(N, N), px = N / 20, py = N / 24;
  g.fillStyle = '#8b4524'; g.fillRect(0, 0, N, N);
  motas(g, N, 260, R, (x, y) => { const q = 10 + R() * 60, rg = g.createRadialGradient(x, y, 0, x, y, q), t = R();
    rg.addColorStop(0, t > .6 ? 'rgba(190,105,45,.5)' : t > .3 ? 'rgba(70,32,16,.5)' : 'rgba(140,60,30,.5)'); rg.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = rg; for (const ox of [-N, 0, N]) for (const oy of [-N, 0, N]) { g.setTransform(1, 0, 0, 1, ox, oy); g.fillRect(x - q, y - q, q * 2, q * 2); } g.setTransform(1, 0, 0, 1, 0, 0); });
  motas(g, N, 5000, R, (x, y) => { g.fillStyle = `rgba(${R() > .5 ? '40,18,8' : '215,130,70'},${R() * .25})`; g.fillRect(x, y, 1 + R() * 2, 1 + R() * 2); });
  e.fillStyle = '#120600'; e.fillRect(0, 0, N, N);
  for (let y = 0; y < 24; y++) for (let x = 0; x <= 20; x++) {
    const cx = x * px + (y % 2 ? px / 2 : 0), cy = y * py + py / 2;
    g.fillStyle = '#2a1006'; g.beginPath(); g.arc(cx, cy, px * .30, 0, 7); g.fill();
    g.fillStyle = '#ffab3d'; g.beginPath(); g.arc(cx, cy, px * .22, 0, 7); g.fill();
    e.fillStyle = '#ff9a2a'; e.beginPath(); e.arc(cx, cy, px * .30, 0, 7); e.fill();
  }
  return { map: tex(c), emissiveMap: tex(ce) };
}

function tejido(base, hilo, alfa, seed, N = 256) {
  const R = rnd(seed), [c, g] = lienzo(N, N);
  g.fillStyle = base; g.fillRect(0, 0, N, N);
  for (let i = 0; i < N; i += 2) { g.fillStyle = `rgba(${hilo},${alfa * (.4 + R() * .6)})`; g.fillRect(i, 0, 1, N); g.fillStyle = `rgba(${hilo},${alfa * (.4 + R() * .6)})`; g.fillRect(0, i, N, 1); }
  motas(g, N, 1800, R, (x, y) => { g.fillStyle = `rgba(${R() > .5 ? hilo : '0,0,0'},${R() * alfa})`; g.fillRect(x, y, 1 + R() * 2, 1 + R() * 2); });
  return c;
}

function funda(seed) {              // funda de barandilla: un módulo por tesela, con costura y ollaos
  const N = 256, c = tejido('#0d0d0e', '70,70,76', .22, seed, N), g = c.getContext('2d');
  g.strokeStyle = 'rgba(120,120,128,.55)'; g.setLineDash([5, 4]); g.lineWidth = 1.5; g.strokeRect(7, 7, N - 14, N - 14);
  g.setLineDash([]); g.strokeStyle = 'rgba(0,0,0,.9)'; g.lineWidth = 3; g.strokeRect(1, 1, N - 2, N - 2);
  for (let i = 0; i < 5; i++) { g.fillStyle = '#8a8d92'; g.beginPath(); g.arc(26 + i * 51, 16, 4, 0, 7); g.fill(); g.fillStyle = '#000'; g.beginPath(); g.arc(26 + i * 51, 16, 1.8, 0, 7); g.fill(); }
  return tex(c, { rep: false });
}

function fenolica(seed) {           // plataforma de tarima: una por tesela, con marco de aluminio
  const R = rnd(seed), N = 256, [c, g] = lienzo(N, N);
  g.fillStyle = '#2b2622'; g.fillRect(0, 0, N, N);
  for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) { g.fillStyle = `rgba(255,235,210,${.03 + R() * .04})`; g.beginPath(); g.arc(x * 8 + (y % 2 ? 4 : 0), y * 8 + 4, 1.6, 0, 7); g.fill(); }
  motas(g, N, 500, R, (x, y) => { g.fillStyle = `rgba(${R() > .6 ? '150,130,110' : '0,0,0'},${R() * .16})`; g.fillRect(x, y, 2 + R() * 14, 1 + R() * 2); });
  g.strokeStyle = '#7d8187'; g.lineWidth = 5; g.strokeRect(2.5, 2.5, N - 5, N - 5); g.strokeStyle = '#111'; g.lineWidth = 1.5; g.strokeRect(.75, .75, N - 1.5, N - 1.5);
  return tex(c, { rep: false });
}

function camuflaje(seed, tela = false) {
  const R = rnd(seed), N = 512, [c, g] = lienzo(N, N), tonos = ['#8a7350', '#c2ab84', '#6f5c3e', '#b59b72', '#93805c', '#a58a5e'];
  g.fillStyle = '#a8906a'; g.fillRect(0, 0, N, N);
  motas(g, N, 260, R, (x, y) => { g.fillStyle = tonos[Math.floor(R() * 6)]; g.beginPath(); g.ellipse(x, y, 10 + R() * 40, 6 + R() * 20, R() * 3, 0, 7); g.fill(); });
  g.strokeStyle = 'rgba(60,48,30,.45)'; g.lineWidth = 1; for (let i = 0; i < N; i += 12) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, N); g.moveTo(0, i); g.lineTo(N, i); g.stroke(); }
  if (tela) return tex(c);                                       // tela impresa: opaca y en tesela
  g.globalCompositeOperation = 'destination-out';
  motas(g, N, 300, R, (x, y) => { g.beginPath(); g.ellipse(x, y, 3 + R() * 12, 2 + R() * 7, R() * 3, 0, 7); g.fill(); });
  g.globalCompositeOperation = 'source-over'; g.strokeStyle = '#6b5a3c'; g.lineWidth = 8; g.strokeRect(4, 4, N - 8, N - 8);
  return tex(c, { rep: false });
}

function suelo(seed) {              // tierra / albero: tesela de 12 m
  const R = rnd(seed), N = 1024, [c, g] = lienzo(N, N);
  g.fillStyle = '#a8956f'; g.fillRect(0, 0, N, N);
  motas(g, N, 220, R, (x, y) => { const q = 40 + R() * 160, rg = g.createRadialGradient(x, y, 0, x, y, q), t = R();
    rg.addColorStop(0, t > .5 ? 'rgba(196,176,134,.13)' : 'rgba(120,100,68,.12)'); rg.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = rg;
    for (const ox of [-N, 0, N]) for (const oy of [-N, 0, N]) { g.setTransform(1, 0, 0, 1, ox, oy); g.fillRect(x - q, y - q, q * 2, q * 2); } g.setTransform(1, 0, 0, 1, 0, 0); });
  motas(g, N, 26000, R, (x, y) => { g.fillStyle = `rgba(${R() > .5 ? '70,56,34' : '230,214,176'},${R() * .17})`; const s = 1 + R() * 2.2; g.fillRect(x, y, s, s); });
  motas(g, N, 500, R, (x, y) => { g.fillStyle = `rgba(95,80,60,${.3 + R() * .4})`; g.beginPath(); g.ellipse(x, y, 1.5 + R() * 3, 1 + R() * 2, R() * 3, 0, 7); g.fill(); });
  return tex(c);
}

function cielo(paradas, estrellas) {
  const [c, g] = lienzo(estrellas ? 1024 : 8, 512), gr = g.createLinearGradient(0, 0, 0, 512);
  paradas.forEach(p => gr.addColorStop(p[0], p[1])); g.fillStyle = gr; g.fillRect(0, 0, c.width, 512);
  if (estrellas) { const R = rnd(5); for (let i = 0; i < 500; i++) { g.fillStyle = `rgba(255,255,255,${.2 + R() * .7})`; const s = .5 + R() * 1.3; g.fillRect(R() * 1024, R() * 250, s, s); } }
  const t = tex(c, { rep: false }); return t;
}

// Rótulo «LOGO» de las patas del pórtico (EV lo deja como placa por definir)
function rotulo() {
  const [c, g] = lienzo(1024, 384);
  g.fillStyle = '#c9ccd0'; g.fillRect(0, 0, 1024, 384); g.strokeStyle = '#eef0f2'; g.lineWidth = 10; g.strokeRect(5, 5, 1014, 374);
  g.fillStyle = '#ffffff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '700 210px Bahnschrift, "DIN Alternate", "Segoe UI", Arial, sans-serif'; g.fillText('LOGO', 512, 204);
  return tex(c, { rep: false });
}
// Tabla de suelo impresa (TAB-01, dibujo provisional de EV): fondo crema, doble filete naranja, ALMA · símbolo · MARBELLA
function tablaImpresa() {
  const [c, g] = lienzo(2048, 496), w = 2048, h = 496, N = '#e0a02c';
  g.fillStyle = '#efe9dc'; g.fillRect(0, 0, w, h);
  g.strokeStyle = N; g.lineWidth = 14; g.strokeRect(22, 22, w - 44, h - 44);
  g.lineWidth = 12; g.beginPath(); g.roundRect(100, 110, w - 200, h - 220, 138); g.stroke();
  g.fillStyle = '#efe9dc'; g.beginPath(); g.arc(w / 2, h / 2, 168, 0, 7); g.fill(); g.beginPath(); g.arc(w / 2, h / 2, 168, 0, 7); g.stroke();
  g.fillStyle = '#1d1b19'; g.textBaseline = 'middle'; g.font = '500 112px Georgia, "Times New Roman", serif';
  try { g.letterSpacing = '14px'; } catch (e) { /* sin interletrado */ }
  g.textAlign = 'center'; g.fillText('ALMA', w * 0.27, h / 2 + 8); g.fillText('MARBELLA', w * 0.745, h / 2 + 8);
  trazaSimbolo(g, w / 2 - 86, h / 2 - 108, 216);
  return tex(c, { rep: false });
}

const LED_V = `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
const LED_F = `
uniform float t; uniform float brillo; varying vec2 vUv;
void main(){
  vec2 m = vUv / 0.5, f = fract(m), w = fwidth(m);
  vec2 p = vUv * 0.16;
  float a = sin(p.x * 1.7 + t * .33) + sin(p.y * 2.3 - t * .26) + sin((p.x + p.y) * 1.3 + t * .18) + sin(length(p - vec2(2.2, 1.1)) * 2.1 - t * .4);
  a = a * .125 + .5;
  vec3 c = mix(vec3(.015, .07, .36), vec3(.07, .42, 1.), smoothstep(.2, .78, a));
  c = mix(c, vec3(.30, .92, .95), smoothstep(.72, .98, a));
  vec2 e = smoothstep(vec2(.012) - w, vec2(.03) + w, f) * smoothstep(vec2(.012) - w, vec2(.03) + w, 1. - f);   // junta entre módulos de 0,50
  float j = mix(e.x * e.y, 1., clamp(max(w.x, w.y) * 2.5, 0., 1.));
  vec2 px = abs(fract(m * 16.) - .5), pw = fwidth(m * 16.);                                                        // píxel (solo de cerca)
  float d = mix(smoothstep(.5, .32, max(px.x, px.y)), 1., clamp(max(pw.x, pw.y) * 3., 0., 1.));
  gl_FragColor = vec4(c * brillo * (.35 + .65 * j) * (.6 + .4 * d), 1.);
  #include <colorspace_fragment>
}`;

export function crearMateriales() {
  const std = o => new THREE.MeshStandardMaterial(o);
  const tm = madera(1024, { h: 27, s: 36, l: 62, dl: 7, g: '104,62,36', luz: '250,224,194', junta: 'rgba(78,40,24,.85)', nudos: 0, k: 1.25, rug: .62 }, 7)   /* okume: rosado, veta marcada, sin nudos */;
  const tq = madera(512, { h: 22, s: 16, l: 11, dl: 5, g: '0,0,0', luz: '120,105,95', junta: 'rgba(0,0,0,.95)', nudos: .3, k: .8, rug: .45 }, 19);
  const tp = perforado(3), to = oxido(4);
  const tMolleton = tex(tejido('#0c0c0d', '64,64,70', .20, 21)), tBeige = tex(tejido('#d6c3a0', '120,98,66', .16, 22));

  const maderaM = std({ ...tm, bumpScale: 1.4, roughness: 1, metalness: 0, vertexColors: true, side: THREE.DoubleSide });
  const quemada = std({ ...tq, bumpScale: 1.6, roughness: 1, vertexColors: true, side: THREE.DoubleSide });
  const perf = std({ ...tp, emissive: 0xffffff, emissiveIntensity: .85, roughness: .9, vertexColors: true, side: THREE.DoubleSide }); perf.userData.mod = 0.4;
  const oxidoM = std({ ...to, emissive: 0xffffff, emissiveIntensity: .7, roughness: .75, metalness: .25, side: THREE.DoubleSide }); oxidoM.userData.mod = 0.5;
  const tabla = std({ map: tablaImpresa(), roughness: .85, vertexColors: true, side: THREE.DoubleSide });
  const textil = std({ map: tMolleton, color: 0xffffff, roughness: 1, side: THREE.DoubleSide }); textil.userData.mod = 0.5;
  const beige = std({ map: tBeige, roughness: 1, side: THREE.DoubleSide }); beige.userData.mod = 0.5;
  const led = new THREE.ShaderMaterial({ uniforms: { t: { value: 0 }, brillo: { value: .9 } }, vertexShader: LED_V, fragmentShader: LED_F, side: THREE.DoubleSide });

  return {
    madera: maderaM, quemada, perf, oxido: oxidoM, tabla, textil, beige, led,
    liston: std({ color: 0xc4976f, roughness: .9 }),
    funda: std({ map: funda(23), roughness: 1 }),
    fenolica: std({ map: fenolica(24), roughness: .8 }),
    toldo: std({ map: camuflaje(25), transparent: true, alphaTest: .35, roughness: 1, side: THREE.DoubleSide }),
    camo: (() => { const m = std({ map: camuflaje(27, true), roughness: 1, side: THREE.DoubleSide }); m.userData.mod = 3; return m; })(),
    galva: std({ color: 0xb4b9bf, roughness: .5, metalness: .35 }),
    rotulo: new THREE.MeshBasicMaterial({ map: rotulo(), side: THREE.DoubleSide }),
    gancho: std({ color: 0xb0b5ba, roughness: .45, metalness: .5, side: THREE.DoubleSide }),
    montante: std({ color: 0xd9bd8c, roughness: .9 }),
    pedestal: std({ color: 0xc9c7c2, roughness: .95 }),
    ambar: new THREE.MeshBasicMaterial({ color: 0xffb040, toneMapped: false }),
    barra: new THREE.MeshBasicMaterial({ color: 0xcfe6ff, toneMapped: false }),
    foco: new THREE.MeshBasicMaterial({ color: 0xfff0d0, toneMapped: false }),
    ranura: std({ color: 0x7a5236, roughness: 1 }),
    negro: std({ color: 0x141416, roughness: .7, metalness: .2 }),
    gris: std({ color: 0x5d636b, roughness: .8 }),
    sofa: std({ color: 0xcdbb9a, roughness: 1 }),
    mesa: std({ color: 0x6b4f33, roughness: .7 }),
    jardinera: std({ color: 0x2b2018, roughness: 1 }),
    hoja: std({ color: 0xffffff, roughness: .95, side: THREE.DoubleSide }),
    junta: new THREE.LineBasicMaterial({ color: 0x241405 }),
    cota: new THREE.LineBasicMaterial({ color: 0x06f4d9, depthTest: false, transparent: true }),
    suelo: std({ map: suelo(26), roughness: 1 }),
    cieloDia: cielo([[0, '#232a4d'], [.30, '#58507a'], [.43, '#b98a78'], [.50, '#ecc59a'], [.52, '#c9b08c'], [1, '#8f7c5c']]),
    cieloNoche: cielo([[0, '#04050b'], [.38, '#0a0e1e'], [.50, '#1a1d33'], [.52, '#14141a'], [1, '#0c0c10']]),
  };
}
