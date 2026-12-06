// Minijuegos cortos: devuelven una nota de 0 a 1.
// barra: pulsar en la zona buena (carbón, horno, escombros, maniquí, exhibición, golpe en combate).
// dianas: pulsar la flecha del carril donde aparece la diana. secuencia: repetir flechas.
// memoria: recordar emblemas en orden. oratoria: elegir la frase que funciona ante el público.
import { UI, h } from './ui';
import { sonido } from './sonido';
import { Rng } from '../core/rng';

const W = 480, H = 120;
/** QA: con window.__mjAuto = 0..1 los minijuegos devuelven esa nota al instante (pruebas en navegador). */
const auto = (): number | undefined => (globalThis as any).__mjAuto;
const CONF = new Set(['Space', 'KeyE', 'Enter', 'NumpadEnter']);

function marco(titulo: string, instr: string) {
  const c = h('canvas', { width: W, height: H }) as HTMLCanvasElement;
  const marcador = h('div', { class: 'marcador' });
  const el = h('div', { class: 'mj' }, h('h2', {}, titulo), h('div', { class: 'instr' }, instr), c, marcador);
  const x = c.getContext('2d')!; x.imageSmoothingEnabled = false;
  return { el, c, x, marcador };
}

function fondo(x: CanvasRenderingContext2D) {
  x.fillStyle = '#120d0b'; x.fillRect(0, 0, W, H);
  x.fillStyle = '#1e1612'; for (let i = 0; i < W; i += 8) x.fillRect(i, 0, 1, H);
}

export interface OpcBarra {
  titulo: string; instr: string; golpes: number; velocidad?: number; zona?: number; semilla?: string;
  /** Viñeta animada a la izquierda (fila 4 de la lámina: el A1 trabajando). t en segundos; golpe = último golpe. */
  vineta?: (x: CanvasRenderingContext2D, t: number, golpe: number) => void;
}

export function barra(ui: UI, o: OpcBarra): Promise<number> {
  if (auto() !== undefined) return Promise.resolve(auto()!);
  const r = new Rng(o.semilla ?? String(Math.random()));
  return ui.ventana<number>((cerrar) => {
    const m = marco(o.titulo, o.instr);
    let t = 0, pos = 0, dir = 1, golpe = 0, last = performance.now(), raf = 0, espera = 0;
    const notas: number[] = [];
    let zc = 0.3 + r.next() * 0.4, zw = o.zona ?? 0.16;
    const vel = o.velocidad ?? 0.9;
    let flash = 0, flashOk = false, ultimo = -9;
    const pintar = () => {
      const x = m.x; fondo(x);
      const bx = o.vineta ? 142 : 24, bw = W - bx - 24, by = 46, bh = 28;
      if (o.vineta) { x.save(); x.beginPath(); x.rect(6, 4, 124, H - 8); x.clip(); o.vineta(x, t, ultimo); x.restore(); x.strokeStyle = '#c99b45'; x.lineWidth = 2; x.strokeRect(6, 4, 124, H - 8); }
      x.fillStyle = '#2a1f1a'; x.fillRect(bx - 3, by - 3, bw + 6, bh + 6);
      x.fillStyle = '#3a2a20'; x.fillRect(bx, by, bw, bh);
      x.fillStyle = '#6a8a3a'; x.fillRect(bx + (zc - zw / 2) * bw, by, zw * bw, bh);
      x.fillStyle = '#a8c060'; x.fillRect(bx + (zc - zw / 6) * bw, by, (zw / 3) * bw, bh);
      x.fillStyle = '#f6b84a'; x.fillRect(bx + pos * bw - 2, by - 8, 5, bh + 16);
      x.fillStyle = '#1b1718'; x.fillRect(bx + pos * bw - 1, by - 6, 3, bh + 12);
      if (flash > 0) { x.fillStyle = flashOk ? 'rgba(168,192,96,.25)' : 'rgba(224,96,80,.25)'; x.fillRect(0, 0, W, H); }
      for (let k = 0; k < o.golpes; k++) { x.fillStyle = k < notas.length ? (notas[k] > 0.5 ? '#a8c060' : notas[k] > 0 ? '#f6b84a' : '#e06050') : '#4a3626'; x.fillRect(bx + bw / 2 - o.golpes * 9 + k * 18, 92, 12, 12); }
    };
    const bucle = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000); last = now; t += dt; flash -= dt;
      if (espera > 0) { espera -= dt; if (espera <= 0 && notas.length >= o.golpes) { acabar(); return; } }
      else { pos += dir * dt * vel * (1 + golpe * 0.12); if (pos > 1) { pos = 1; dir = -1; } if (pos < 0) { pos = 0; dir = 1; } }
      pintar(); raf = requestAnimationFrame(bucle);
    };
    const acabar = () => { cancelAnimationFrame(raf); const n = notas.reduce((a, b) => a + b, 0) / o.golpes; sonido(n >= 0.5 ? 'exito' : 'fallo'); setTimeout(() => cerrar(n), 250); };
    const pulsar = () => {
      if (espera > 0 || notas.length >= o.golpes) return;
      const d = Math.abs(pos - zc) / (zw / 2);
      const n = d <= 1 / 3 ? 1 : d <= 1 ? 0.6 : d <= 1.6 ? 0.2 : 0;
      notas.push(n); flash = 0.15; flashOk = n >= 0.6; ultimo = t; sonido(n >= 0.6 ? 'golpe' : 'no');
      golpe++; zc = 0.15 + r.next() * 0.7; zw = Math.max(0.08, zw * 0.92);
      m.marcador.textContent = n === 1 ? '¡Perfecto!' : n >= 0.6 ? 'Bien' : n > 0 ? 'Justo' : 'Fallo';
      espera = 0.35;
    };
    m.el.onclick = pulsar;
    raf = requestAnimationFrame(bucle);
    return { el: m.el, tecla: (e) => { if (CONF.has(e.code) && !e.repeat) { pulsar(); return true; } return false; } };
  });
}

const FLECHAS = ['ArrowLeft', 'ArrowUp', 'ArrowDown', 'ArrowRight'] as const;
const SIMB = ['◀', '▲', '▼', '▶'];
const WASD: Record<string, number> = { KeyA: 0, KeyW: 1, KeyS: 2, KeyD: 3 };
const carril = (e: KeyboardEvent) => { const i = FLECHAS.indexOf(e.code as any); return i >= 0 ? i : WASD[e.code] ?? -1; };

/** Puntería: dianas que aparecen en cuatro carriles; flecha del carril antes de que se vayan. */
export function dianas(ui: UI, semilla: string, total = 10): Promise<number> {
  if (auto() !== undefined) return Promise.resolve(auto()!);
  const r = new Rng(semilla);
  return ui.ventana<number>((cerrar) => {
    const m = marco('Puntería rápida', 'Pulsa la flecha del carril donde aparece la diana (← ↑ ↓ →).');
    let actual = -1, vida = 0, n = 0, aciertos = 0, pausa = 0.6, last = performance.now(), raf = 0, efecto = 0, efOk = false;
    const bucle = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000); last = now; efecto -= dt;
      if (actual < 0) { pausa -= dt; if (pausa <= 0) { if (n >= total) { cancelAnimationFrame(raf); const s = aciertos / total; sonido(s >= 0.5 ? 'exito' : 'fallo'); setTimeout(() => cerrar(s), 200); return; } actual = r.int(0, 3); vida = Math.max(0.55, 1.2 - n * 0.06); n++; } }
      else { vida -= dt; if (vida <= 0) { actual = -1; pausa = 0.3 + r.next() * 0.4; efecto = 0.2; efOk = false; sonido('no'); } }
      const x = m.x; fondo(x);
      for (let k = 0; k < 4; k++) {
        const cx = 60 + k * 120;
        x.fillStyle = '#2a1f1a'; x.fillRect(cx - 40, 10, 80, 80);
        x.fillStyle = '#c9a46a'; x.font = '16px "Pixelify Sans"'; x.textAlign = 'center'; x.fillText(SIMB[k], cx, 110);
        if (k === actual) {
          for (const [rad, col] of [[30, '#e8dcc0'], [22, '#a8453a'], [14, '#e8dcc0'], [6, '#a8453a']] as const) { x.fillStyle = col; x.beginPath(); x.arc(cx, 50, rad, 0, 7); x.fill(); }
        }
      }
      if (efecto > 0) { x.fillStyle = efOk ? 'rgba(168,192,96,.2)' : 'rgba(224,96,80,.2)'; x.fillRect(0, 0, W, H); }
      m.marcador.textContent = `${aciertos} / ${total}`;
      raf = requestAnimationFrame(bucle);
    };
    raf = requestAnimationFrame(bucle);
    return {
      el: m.el, tecla: (e) => {
        const c = carril(e); if (c < 0 || e.repeat) return false;
        if (actual >= 0 && c === actual) { aciertos++; sonido('golpe'); efOk = true; } else { sonido('no'); efOk = false; }
        efecto = 0.15; actual = -1; pausa = 0.25 + r.next() * 0.4;
        return true;
      },
    };
  });
}

/** Agilidad: repetir secuencias de flechas cada vez más largas, con tiempo. */
export function secuencia(ui: UI, semilla: string): Promise<number> {
  if (auto() !== undefined) return Promise.resolve(auto()!);
  const r = new Rng(semilla);
  const rondas = [4, 5, 6];
  return ui.ventana<number>((cerrar) => {
    const m = marco('Circuito de agilidad', 'Repite la secuencia de flechas antes de que se acabe el tiempo.');
    let ronda = 0, seq: number[] = [], i = 0, tiempo = 0, ok = 0, total = rondas.reduce((a, b) => a + b, 0), last = performance.now(), raf = 0, fallo = 0;
    const nueva = () => { seq = Array.from({ length: rondas[ronda] }, () => r.int(0, 3)); i = 0; tiempo = 1.2 + rondas[ronda] * 0.7; };
    nueva();
    const siguiente = () => { ronda++; if (ronda >= rondas.length) { cancelAnimationFrame(raf); const s = ok / total; sonido(s >= 0.5 ? 'exito' : 'fallo'); setTimeout(() => cerrar(s), 200); return; } nueva(); };
    const bucle = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000); last = now; tiempo -= dt; fallo -= dt;
      if (tiempo <= 0) { sonido('no'); siguiente(); if (ronda >= rondas.length) return; }
      const x = m.x; fondo(x);
      const w = 44, x0 = W / 2 - (seq.length * (w + 8)) / 2;
      seq.forEach((s, k) => {
        x.fillStyle = k < i ? '#6a8a3a' : k === i ? '#5a3e22' : '#2a1f1a'; x.fillRect(x0 + k * (w + 8), 24, w, w);
        x.fillStyle = k === i && fallo > 0 ? '#e06050' : '#f3ead6'; x.font = '24px "Pixelify Sans"'; x.textAlign = 'center'; x.fillText(SIMB[s], x0 + k * (w + 8) + w / 2, 56);
      });
      x.fillStyle = '#3a2a20'; x.fillRect(24, 90, W - 48, 8);
      x.fillStyle = '#f6b84a'; x.fillRect(24, 90, (W - 48) * Math.max(0, tiempo / (1.2 + seq.length * 0.7)), 8);
      m.marcador.textContent = `Ronda ${Math.min(ronda + 1, rondas.length)} / ${rondas.length}`;
      raf = requestAnimationFrame(bucle);
    };
    raf = requestAnimationFrame(bucle);
    return {
      el: m.el, tecla: (e) => {
        const c = carril(e); if (c < 0 || e.repeat) return false;
        if (c === seq[i]) { i++; ok++; sonido('mover'); if (i >= seq.length) { sonido('ok'); siguiente(); } }
        else { fallo = 0.25; sonido('no'); tiempo -= 0.6; }
        return true;
      },
    };
  });
}

const EMBLEMAS: ((x: CanvasRenderingContext2D, cx: number, cy: number) => void)[] = [
  (x, cx, cy) => { x.fillRect(cx - 12, cy - 12, 24, 24); },                                       // cuadrado
  (x, cx, cy) => { x.beginPath(); x.arc(cx, cy, 13, 0, 7); x.fill(); },                          // círculo
  (x, cx, cy) => { x.beginPath(); x.moveTo(cx, cy - 14); x.lineTo(cx + 14, cy + 12); x.lineTo(cx - 14, cy + 12); x.fill(); },
  (x, cx, cy) => { x.beginPath(); x.moveTo(cx, cy - 14); x.lineTo(cx + 13, cy); x.lineTo(cx, cy + 14); x.lineTo(cx - 13, cy); x.fill(); },
  (x, cx, cy) => { x.fillRect(cx - 4, cy - 14, 8, 28); x.fillRect(cx - 14, cy - 4, 28, 8); },     // cruz
  (x, cx, cy) => { x.fillRect(cx - 14, cy - 3, 28, 6); x.fillRect(cx - 14, cy - 12, 28, 4); x.fillRect(cx - 14, cy + 8, 28, 4); },
  (x, cx, cy) => { for (let k = 0; k < 5; k++) { const a = -Math.PI / 2 + k * 1.2566; x.fillRect(cx + Math.cos(a) * 10 - 3, cy + Math.sin(a) * 10 - 3, 6, 6); } x.fillRect(cx - 3, cy - 3, 6, 6); },
  (x, cx, cy) => { x.beginPath(); x.arc(cx, cy, 13, Math.PI, 0); x.fill(); x.fillRect(cx - 3, cy, 6, 13); },
];
const COL = ['#e0b45a', '#a8453a', '#6a8a3a', '#7ab0d0', '#e8dcc0', '#c97a1e', '#a8c060', '#b07aa0'];

/** Memoria cívica: cinco emblemas en orden y elegirlos en el mismo orden. */
export function memoria(ui: UI, semilla: string): Promise<number> {
  if (auto() !== undefined) return Promise.resolve(auto()!);
  const r = new Rng(semilla);
  const orden = r.sample([0, 1, 2, 3, 4, 5, 6, 7], 5);
  return ui.ventana<number>((cerrar) => {
    const m = marco('Memoria cívica', 'Memoriza los emblemas. Después, elígelos en el mismo orden (flechas y E, o clic).');
    let fase: 'ver' | 'elegir' = 'ver', t = 0, sel = 0, elegidos: number[] = [], last = performance.now(), raf = 0, malo = 0;
    const celda = (k: number) => ({ cx: 36 + k * 58, cy: 52 });
    const bucle = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000); last = now; t += dt; malo -= dt;
      const x = m.x; fondo(x);
      if (fase === 'ver') {
        const k = Math.floor(t / 0.9);
        if (k >= orden.length) { fase = 'elegir'; }
        else if (t % 0.9 < 0.7) { x.fillStyle = COL[orden[k]]; EMBLEMAS[orden[k]](x, W / 2, 52); x.fillStyle = '#c9a46a'; x.font = '14px "Pixelify Sans"'; x.textAlign = 'center'; x.fillText(`${k + 1} / 5`, W / 2, 104); }
      } else {
        for (let k = 0; k < 8; k++) {
          const { cx, cy } = celda(k);
          x.fillStyle = k === sel ? (malo > 0 ? '#6a2a22' : '#5a3e22') : '#2a1f1a'; x.fillRect(cx - 24, cy - 24, 48, 48);
          if (k === sel) { x.strokeStyle = '#e0b45a'; x.lineWidth = 2; x.strokeRect(cx - 24, cy - 24, 48, 48); }
          x.fillStyle = COL[k]; EMBLEMAS[k](x, cx, cy);
        }
        elegidos.forEach((k, i) => { x.fillStyle = COL[k]; x.save(); x.translate(W / 2 - 60 + i * 30, 100); x.scale(0.45, 0.45); EMBLEMAS[k](x, 0, 0); x.restore(); });
      }
      m.marcador.textContent = fase === 'ver' ? 'Observa…' : `${elegidos.length} / 5`;
      raf = requestAnimationFrame(bucle);
    };
    const elegir = (k: number) => {
      if (fase !== 'elegir') return;
      if (orden[elegidos.length] === k) { elegidos.push(k); sonido('ok'); }
      else { malo = 0.3; sonido('no'); return acabar(); }
      if (elegidos.length >= 5) acabar();
    };
    const acabar = () => { cancelAnimationFrame(raf); const s = elegidos.length / 5; sonido(s >= 0.6 ? 'exito' : 'fallo'); setTimeout(() => cerrar(s), 400); };
    m.c.onclick = (ev) => { const b = m.c.getBoundingClientRect(); const px = (ev.clientX - b.left) * (W / b.width); const k = Math.round((px - 36) / 58); if (k >= 0 && k < 8) { sel = k; elegir(k); } };
    raf = requestAnimationFrame(bucle);
    return {
      el: m.el, tecla: (e) => {
        if (fase !== 'elegir') return true;
        if (e.code === 'ArrowLeft' || e.code === 'KeyA') { sel = (sel + 7) % 8; sonido('mover'); return true; }
        if (e.code === 'ArrowRight' || e.code === 'KeyD') { sel = (sel + 1) % 8; sonido('mover'); return true; }
        if (CONF.has(e.code) && !e.repeat) { elegir(sel); return true; }
        return false;
      },
    };
  });
}

/** Oratoria: tres situaciones ante el público; una respuesta funciona mejor. */
export async function oratoria(ui: UI, semilla: string): Promise<number> {
  if (auto() !== undefined) return Promise.resolve(auto()!);
  const r = new Rng(semilla);
  const banco = [
    { q: 'El presentador se ríe de tu acento.', a: ['Me río con él y sigo.', 'Le corrijo delante de todos.', 'Me quedo en silencio.'], b: 0 },
    { q: 'Te preguntan si tienes miedo.', a: ['No tengo miedo de nada.', 'Sí. Y aun así estoy aquí.', 'Prefiero no contestar.'], b: 1 },
    { q: 'El público aplaude a otro tributo.', a: ['Aplaudo también, mirando a cámara.', 'Pongo los ojos en blanco.', 'Miro al suelo.'], b: 0 },
    { q: 'Te piden un recuerdo de casa.', a: ['El olor del pan por la mañana.', 'Nada que os importe.', 'El carbón, supongo.'], b: 0 },
    { q: 'Una pregunta trampa sobre tu distrito.', a: ['Respondo otra cosa con una sonrisa.', 'Digo lo que pienso del Capitolio.', 'Me trabo y pido repetirla.'], b: 0 },
  ];
  const tres = r.sample(banco, 3);
  let bien = 0;
  for (const p of tres) {
    const orden = r.shuffle([0, 1, 2]);
    const v = await ui.elegir(orden.map((i) => ({ texto: p.a[i], valor: i })), { titulo: `Ensayo ante el espejo · ${p.q}`, centro: true });
    if (v === p.b) { bien++; sonido('exito'); } else sonido('no');
  }
  return bien / 3;
}
