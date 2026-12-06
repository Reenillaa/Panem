// Monta un .aseprite (fuente editable) a partir de una tira de 16 poses de 48x64
// (frente, izquierda, derecha, espalda x 4: reposo, paso A, reposo, paso B).
// Uso: vite-node scripts/importar-poses.ts <carpeta> <nombre>
//   lee assets/sprites/<carpeta>/<nombre>_poses.png y escribe assets/sprites/<carpeta>/<nombre>.aseprite
//   Si existe <nombre>_capas.png (mapa de piezas para recolorear) se copia a public/sprites/.
import { readFileSync, existsSync, copyFileSync, mkdirSync } from 'node:fs';
import { decodePNG } from './png';
import { writeAseprite, AseTag } from './aseprite';

const FW = 48, FH = 64;
const DIRS = ['frente', 'izquierda', 'derecha', 'espalda'];
export function importarPoses(dir: string, name: string) {
  const base = `assets/sprites/${dir}/${name}`;
  const src = decodePNG(readFileSync(`${base}_poses.png`));
  const n = src.w / FW;
  if (n !== 16 || src.h !== FH) throw new Error(`${name}_poses.png debe medir ${FW * 16}x${FH}`);
  const palette = new Map<string, [number, number, number, number]>();
  const frames = [];
  for (let f = 0; f < n; f++) {
    const cel = new Uint8Array(FW * FH * 4);
    for (let y = 0; y < FH; y++) for (let x = 0; x < FW; x++) {
      const si = (y * src.w + f * FW + x) * 4, di = (y * FW + x) * 4;
      if (src.rgba[si + 3] < 128) continue;
      cel.set([src.rgba[si], src.rgba[si + 1], src.rgba[si + 2], 255], di);
      palette.set(`${src.rgba[si]},${src.rgba[si + 1]},${src.rgba[si + 2]}`, [src.rgba[si], src.rgba[si + 1], src.rgba[si + 2], 255]);
    }
    frames.push({ duration: 100, cels: [cel] });
  }
  const tags: AseTag[] = [];
  DIRS.forEach((d, i) => {
    tags.push({ name: `${d}_reposo`, from: i * 4, to: i * 4 });
    tags.push({ name: `${d}_andar`, from: i * 4, to: i * 4 + 3 });
  });
  writeAseprite(`${base}.aseprite`, { w: FW, h: FH, layers: [name], frames, palette: [[0, 0, 0, 0], ...palette.values()], tags });
  if (existsSync(`${base}_capas.png`)) { mkdirSync('public/sprites', { recursive: true }); copyFileSync(`${base}_capas.png`, `public/sprites/${name}_capas.png`); }
  console.log(`${name}.aseprite: ${n} fotogramas, ${tags.length} etiquetas, ${palette.size} colores`);
}
const [dir, name] = process.argv.slice(2);
if (dir && name) importarPoses(dir, name);
