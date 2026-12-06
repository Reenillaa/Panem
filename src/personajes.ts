// Hojas de personaje: las tres bases dibujadas (A1, rubio, melena) recoloreadas por aspecto,
// con caché, más retratos (cabeza) y figuras para la interfaz.
import { loadSheet, Sheet } from './engine/sprites';
import { cargarCapas, recolorear, Aspecto } from './engine/recolor';
import type { Base } from './game/aspecto';

export interface Look { base: Base; aspecto: Aspecto; }

export class Personajes {
  private cache = new Map<string, Sheet>();
  private constructor(private bases: Record<Base, Sheet>, private capas: Record<Base, ImageData>) {}

  static async cargar() {
    const nombres: Base[] = ['a1', 'rubio', 'melena'];
    const bases = Object.fromEntries(await Promise.all(nombres.map(async (n) => [n, await loadSheet(n)]))) as Record<Base, Sheet>;
    const capas = Object.fromEntries(await Promise.all(nombres.map(async (n) => {
      const b = bases[n];
      return [n, await cargarCapas(n, b.img.width, b.img.height)];
    }))) as Record<Base, ImageData>;
    return new Personajes(bases, capas);
  }

  hoja(look: Look): Sheet {
    const k = `${look.base}|${JSON.stringify(look.aspecto)}`;
    let s = this.cache.get(k);
    if (!s) {
      s = Object.keys(look.aspecto).length ? recolorear(this.bases[look.base], this.capas[look.base], look.aspecto) : this.bases[look.base];
      this.cache.set(k, s);
      if (this.cache.size > 80) this.cache.delete(this.cache.keys().next().value!);
    }
    return s;
  }

  /** Fotograma completo escalado (para el editor y paneles). */
  figura(look: Look, tag = 'frente_reposo', escala = 3, frame = 0): HTMLCanvasElement {
    const s = this.hoja(look), m = s.meta;
    const f = (m.tags[tag] ?? m.tags.frente_reposo)[0] + frame;
    const c = document.createElement('canvas');
    c.width = m.frameW * escala; c.height = m.frameH * escala;
    const x = c.getContext('2d')!; x.imageSmoothingEnabled = false;
    x.drawImage(s.img, f * m.frameW, 0, m.frameW, m.frameH, 0, 0, c.width, c.height);
    return c;
  }

  /** Cabeza y hombros (36x36 escalados) para retratos de diálogo y paneles. */
  retrato(look: Look, escala = 3): HTMLCanvasElement {
    const s = this.hoja(look), m = s.meta;
    const f = m.tags.frente_reposo[0];
    const c = document.createElement('canvas');
    c.width = 36 * escala; c.height = 36 * escala;
    const x = c.getContext('2d')!; x.imageSmoothingEnabled = false;
    x.drawImage(s.img, f * m.frameW + 6, 0, 36, 36, 0, 0, c.width, c.height);
    return c;
  }
}
