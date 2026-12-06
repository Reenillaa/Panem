// Exporta cada .aseprite de assets/sprites a una hoja PNG + JSON que carga el motor.
// Uso: npm run sprites
import { readdirSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { join, basename } from 'node:path';
import { readAseprite } from './aseprite';
import { Raster } from '../src/art/raster';
import { savePNG } from './png';

const ROOT = 'assets/sprites', OUT = 'public/sprites';
mkdirSync(OUT, { recursive: true });
for (const dir of readdirSync(ROOT)) {
  const d = join(ROOT, dir);
  if (!existsSync(d)) continue;
  for (const f of readdirSync(d).filter((x) => x.endsWith('.aseprite'))) {
    const doc = readAseprite(join(d, f));
    const sheet = new Raster(doc.w * doc.frames.length, doc.h);
    doc.frames.forEach((fr, i) => {
      for (let y = 0; y < doc.h; y++) for (let x = 0; x < doc.w; x++) {
        const k = (y * doc.w + x) * 4;
        if (fr.rgba[k + 3]) sheet.set(i * doc.w + x, y, [fr.rgba[k], fr.rgba[k + 1], fr.rgba[k + 2], fr.rgba[k + 3]]);
      }
    });
    const name = basename(f, '.aseprite');
    savePNG(join(OUT, `${name}.png`), sheet);
    const meta = {
      image: `${name}.png`, frameW: doc.w, frameH: doc.h,
      // ancla: centro de los pies (fila inferior). El motor coloca este punto en el centro-bajo de la casilla.
      anchorX: Math.floor(doc.w / 2), anchorY: doc.h - 1,
      frames: doc.frames.map((fr) => fr.duration),
      tags: Object.fromEntries(doc.tags.map((t) => [t.name, [t.from, t.to]])),
    };
    writeFileSync(join(OUT, `${name}.json`), JSON.stringify(meta, null, 2));
    console.log(`${f} -> ${OUT}/${name}.png (${doc.frames.length} fotogramas, tags: ${doc.tags.map((t) => t.name).join(', ')})`);
  }
}
