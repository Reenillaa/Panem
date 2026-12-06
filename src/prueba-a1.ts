// Escena de validación del A1: calle de la Veta con casas a la resolución aprobada.
// A1 con cuatro direcciones y marcha (hoja exportada del .aseprite).
import { View, VIEW_W, VIEW_H, rasterToCanvas } from './engine/view';
import { loadSheet } from './engine/sprites';
import { Walker } from './engine/walker';
import { Input, DirKey } from './engine/input';
import { TILE, paintGround, buildVetaHouse, barrel, tuft } from './art/d12';
import { Raster } from './art/raster';
import { Rng } from './core/rng';
import { cargarCapas, recolorear } from './engine/recolor';
import { vecinoAleatorio } from './game/aspecto';

const MAP_W = 26, MAP_H = 15;

interface Drawable { baseY: number; draw(ctx: CanvasRenderingContext2D): void; }

async function main() {
  const view = new View(document.getElementById('juego')!);
  const input = new Input();
  const solid = new Uint8Array(MAP_W * MAP_H);
  const block = (x: number, y: number, w: number, h: number) => { for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) solid[j * MAP_W + i] = 1; };
  const doors = new Map<number, string>();

  // Suelo con matas secas
  const ground = paintGround(MAP_W, MAP_H, () => 'grava');
  const rng = new Rng(12);
  for (let k = 0; k < 40; k++) tuft(ground, rng.int(0, ground.w), rng.int(0, ground.h), rng);
  const groundC = rasterToCanvas(ground);

  // Casas (huella de 4 casillas de alto)
  const houses = [
    { x: 2, y: 2, spec: { w: 5, doorCol: 3, windows: [1], seed: 101, rust: [{ col: 1, w: 1 }] } },
    { x: 8, y: 2, spec: { w: 6, doorCol: 4, windows: [1], seed: 202, chimney: 1 } },
    { x: 15, y: 2, spec: { w: 4, doorCol: 1, windows: [2], seed: 303 } },
    { x: 20, y: 2, spec: { w: 5, doorCol: 1, windows: [3], seed: 404, chimney: 3, rust: [{ col: 2, w: 2 }] } },
    { x: 4, y: 9, spec: { w: 5, doorCol: 2, windows: [0, 4], seed: 505, chimney: 1 } },
    { x: 12, y: 9, spec: { w: 6, doorCol: 1, windows: [3, 4], seed: 606, rust: [{ col: 4, w: 1 }] } },
  ];
  const drawables: Drawable[] = [];
  for (const h of houses) {
    const b = buildVetaHouse(h.spec);
    const c = rasterToCanvas(b.r);
    block(h.x, h.y, h.spec.w, 4);
    const dx = h.x + h.spec.doorCol, dy = h.y + 3;
    solid[dy * MAP_W + dx] = 0;
    doors.set(dy * MAP_W + dx, 'Casa de la Veta');
    // profundidad: la última fila de la huella, para que el A1 se vea dentro del umbral
    const px = h.x * TILE, py = h.y * TILE + b.dy, base = (h.y + 3) * TILE;
    drawables.push({ baseY: base, draw: (ctx) => ctx.drawImage(c, px, py) });
  }
  const bar = rasterToCanvas(barrel());
  for (const [bx, by] of [[7, 5], [14, 12]]) { block(bx, by, 1, 1); drawables.push({ baseY: (by + 1) * TILE, draw: (ctx) => ctx.drawImage(bar, bx * TILE + 7, (by + 1) * TILE - 34) }); }

  // Protagonista: hoja exportada desde assets/sprites/a1/a1.aseprite
  const sheet = await loadSheet('a1');
  const params = new URLSearchParams(location.search);
  const npcs: Walker[] = [];
  const ocupada = (x: number, y: number, yo?: Walker) => npcs.some((n) => n !== yo && ((n.tx === x && n.ty === y) || (n.moving && n.to.x === x && n.to.y === y)));
  const blocked = (x: number, y: number) => x < 0 || y < 0 || x >= MAP_W || y >= MAP_H || !!solid[y * MAP_W + x] || ocupada(x, y);
  const p = new Walker(sheet, Number(params.get('x') ?? 12), Number(params.get('y') ?? 6), TILE, blocked);
  const dirParam = params.get('dir') as DirKey | null;
  if (dirParam) p.dir = dirParam;
  const shadow = new Raster(30, 8);
  for (let y = 0; y < 8; y++) for (let x = 0; x < 30; x++) { const d = ((x - 14.5) / 15) ** 2 + ((y - 3.5) / 4) ** 2; if (d < 1) shadow.set(x, y, '#00000059'); }
  const shadowC = rasterToCanvas(shadow);
  drawables.push({
    get baseY() { return p.feet().y; },
    draw: (ctx) => { const f = p.feet(); ctx.drawImage(shadowC, Math.round(f.x - 15), Math.round(f.y - 5)); p.draw(ctx); },
  });

  // Vecinos: bases dibujadas (A1, rubio, melena) recoloreadas con semilla
  const bases = { a1: sheet, rubio: await loadSheet('rubio'), melena: await loadSheet('melena') };
  const capas = { a1: await cargarCapas('a1', 768, 64), rubio: await cargarCapas('rubio', 768, 64), melena: await cargarCapas('melena', 768, 64) };
  const semilla = params.get('vecinos') ?? 'VETA-7';
  const vr = new Rng(semilla);
  const puestos: [number, number, string][] = [[10, 7, 'down'], [13, 7, 'down'], [16, 7, 'left'], [3, 7, 'right'], [19, 7, 'down'], [22, 7, 'down'], [9, 13, 'up'], [18, 13, 'down']];
  const quietos = params.has('quietos');
  puestos.forEach(([x, y, d], i) => {
    const v = i === 0 ? { base: 'rubio' as const, aspecto: {} } : i === 1 ? { base: 'melena' as const, aspecto: {} } : vecinoAleatorio(vr, { mayor: i === 6, minero: i === 3 || i === 4 });
    const sh = Object.keys(v.aspecto).length ? recolorear(bases[v.base], capas[v.base], v.aspecto) : bases[v.base];
    const n: Walker = new Walker(sh, x, y, TILE, (a, b) => a < 0 || b < 0 || a >= MAP_W || b >= MAP_H || !!solid[b * MAP_W + a] || ocupada(a, b, n) || (p.tx === a && p.ty === b) || (p.moving && p.to.x === a && p.to.y === b));
    n.dir = d as DirKey; n.stepTime = 0.32;
    npcs.push(n);
    drawables.push({ get baseY() { return n.feet().y; }, draw: (ctx) => { const f = n.feet(); ctx.drawImage(shadowC, Math.round(f.x - 15), Math.round(f.y - 5)); n.draw(ctx); } });
  });
  const pasear = new Rng(semilla + ':paseo');
  const espera = npcs.map(() => 1 + pasear.next() * 3);
  const rumbo: (DirKey | null)[] = npcs.map(() => null);

  const hud = document.getElementById('hud')!;
  if (params.has('limpio')) hud.style.display = 'none';
  p.onArrive = (x, y) => { const door = doors.get(y * MAP_W + x); hud.textContent = door ? `${door} · (las puertas abren interiores en el capítulo)` : hud.dataset.base!; };

  let last = performance.now();
  function frame(now: number) {
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    p.update(dt, input.dir());
    npcs.forEach((n, i) => {
      if (!quietos && i > 1) {
        espera[i] -= dt;
        if (espera[i] <= 0) { rumbo[i] = pasear.next() < 0.45 ? null : pasear.pick<DirKey>(['up', 'down', 'left', 'right']); espera[i] = rumbo[i] ? 0.3 + pasear.next() * 0.7 : 1.5 + pasear.next() * 3; if (!rumbo[i] && !n.moving) n.dir = pasear.pick<DirKey>(['down', 'left', 'right']); }
      }
      n.update(dt, rumbo[i]);
    });
    input.endFrame();

    const ctx = view.ctx;
    const f = p.feet();
    const camX = Math.round(Math.max(0, Math.min(MAP_W * TILE - VIEW_W, f.x - VIEW_W / 2)));
    const camY = Math.round(Math.max(0, Math.min(MAP_H * TILE - VIEW_H, f.y - 32 - VIEW_H / 2)));
    (window as any).__panemJugador = { x: f.x - camX, y: f.y - camY };
    view.begin(camX, camY);
    ctx.drawImage(groundC, 0, 0);
    drawables.sort((a, b) => a.baseY - b.baseY).forEach((d) => d.draw(ctx));
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    if (!(window as any).__sinBucle) requestAnimationFrame(frame);
  }
  // QA: dibuja un fotograma de forma síncrona (también con la pestaña en segundo plano)
  (window as any).__panemFrame = (dt = 0) => { (window as any).__sinBucle = true; last = performance.now() - dt * 1000; frame(performance.now()); (window as any).__sinBucle = false; return view.canvas; };
  hud.dataset.base = hud.textContent ?? '';
  requestAnimationFrame(frame);
}
main();
