// Lista qué conflicto sale con cada semilla (útil para elegir semillas de prueba).
// Uso: vite-node scripts/semillas.ts
import { nuevaPartida } from '../src/game/historia';
const W = ['CARBON', 'VETA', 'PRADERA', 'LINTERNA', 'HOLLIN', 'BRASA', 'GALERIA', 'CENIZA', 'NOGAL', 'TIZON'];
const out: Record<string, string[]> = { derrumbe: [], medicinas: [], pan: [] };
for (const a of W) for (const n of [101, 202, 303]) {
  const s = `${a}-${n}-${W[(n / 101) % W.length | 0]}`;
  const e = nuevaPartida(s, { nombre: 'X', origen: 'veta', look: { base: 'a1', aspecto: {} }, mapa: 'casa', x: 0, y: 0, dir: 'down' });
  out[e.conflicto.familia].push(s);
}
console.log(JSON.stringify(out, null, 1));
