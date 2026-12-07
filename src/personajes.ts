// Hojas de personaje: las tres bases dibujadas (A1, rubio, melena) recoloreadas por aspecto,
// con caché, más retratos (cabeza) y figuras para la interfaz.
import { loadSheet, Sheet } from './engine/sprites';
import { cargarCapas, recolorear, Aspecto } from './engine/recolor';
import type { Base } from './game/aspecto';
import type { Npc } from './game/estado';

export interface Look { base: Base; aspecto: Aspecto; }

export class Personajes {
  private cache = new Map<string, Sheet>();
  /** Hoja del protagonista generada con IA (public/sprites/prota_ia): si existe, la usa el jugador. */
  private constructor(private bases: Record<Base, Sheet>, private capas: Record<Base, ImageData>, readonly protaIA: Sheet | null,
    private npcIA: Map<string, Sheet>) {}

  static async cargar() {
    const nombres: Base[] = ['a1', 'rubio', 'melena'];
    const bases = Object.fromEntries(await Promise.all(nombres.map(async (n) => [n, await loadSheet(n)]))) as Record<Base, Sheet>;
    const capas = Object.fromEntries(await Promise.all(nombres.map(async (n) => {
      const b = bases[n];
      return [n, await cargarCapas(n, b.img.width, b.img.height)];
    }))) as Record<Base, ImageData>;
    const protaIA = await loadSheet('prota_ia').catch(() => null);
    const npcIA = new Map<string, Sheet>();
    await Promise.all(TIPOS_NPC.map(async (t) => { const s = await loadSheet(`npc_${t}`).catch(() => null); if (s) npcIA.set(t, s); }));
    return new Personajes(bases, capas, protaIA, npcIA);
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

  /** Hoja del jugador: la generada con IA si está, si no la base recoloreada de su aspecto. */
  hojaJugador(look: Look): Sheet { return this.protaIA ?? this.hoja(look); }

  /** Hoja de un vecino: la generada con IA para su papel (o una de vecino según su id); si falta, la recoloreada. */
  hojaNpc(n: Npc): Sheet {
    const t = tipoNpc(n);
    return this.npcIA.get(t) ?? this.hoja(n.look);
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

/** Hojas de marcha de vecinos generadas con IA (public/sprites/npc_<tipo>.png). */
export const TIPOS_NPC = ['madre', 'hermano', 'panadero', 'enfermera', 'alcalde', 'agente', 'capataz', 'comerciante', 'mentor',
  'minero', 'vecina', 'anciano', 'joven_chico', 'joven_chica', 'escolta'] as const;

const PROPIOS = new Set<string>(['madre', 'hermano', 'panadero', 'enfermera', 'alcalde', 'agente', 'capataz', 'comerciante', 'mentor', 'minero', 'escolta']);
const hash = (s: string) => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };

/** Qué hoja generada corresponde a un vecino: la de su papel o, si no tiene, una de vecino estable por su id. */
export function tipoNpc(n: Pick<Npc, 'id' | 'rol' | 'joven'>): string {
  if (PROPIOS.has(n.rol)) return n.rol;
  const pool = n.joven ? ['joven_chico', 'joven_chica'] : ['minero', 'vecina', 'anciano', 'vecina'];
  return pool[hash(n.id) % pool.length];
}
