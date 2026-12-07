// Mapa general (tecla M): posiciones de los distritos sobre la lámina ATLAS (public/arte/ui/atlas.png,
// 1536×1024) y el estado de cada uno según la partida. Solo lectura: se viaja en tren con la historia.
// Sin DOM: lo usan la pantalla del mapa y las pruebas.
import type { Estado } from './estado';
import { ORDEN, hayDistrito, nombreDistrito, siguienteDistrito } from './distritos';

export const ATLAS_W = 1536, ATLAS_H = 1024;

/** Centro del círculo numerado de cada distrito en la lámina (0 = Capitolio, sobre su cartel). Afinado con PIL. */
export const POS_ATLAS: Record<number, [number, number]> = {
  1: [482, 261], 2: [545, 465], 3: [943, 202], 4: [99, 368], 5: [329, 577], 6: [930, 398], 7: [209, 144],
  8: [1047, 325], 9: [664, 136], 10: [626, 629], 11: [918, 606], 12: [1238, 399], 13: [1318, 208], 0: [660, 420],
};

/** Oficio de cada distrito (lo que dibuja la lámina). */
export const SECTOR: Record<number, string> = {
  0: 'Sede del gobierno', 1: 'Lujo', 2: 'Cantería', 3: 'Tecnología', 4: 'Pesca', 5: 'Energía', 6: 'Transporte',
  7: 'Madera', 8: 'Textil', 9: 'Cereales', 10: 'Ganadería', 11: 'Agricultura', 12: 'Minería', 13: 'Cerrado',
};

export type EstadoAtlas = 'actual' | 'visitado' | 'accesible' | 'bloqueado';
export interface LugarAtlas { n: number; nombre: string; sector: string; x: number; y: number; estado: EstadoAtlas; }

/** En el Capitolio durante la preparación, la entrevista y la exhibición; en la arena, en ningún sitio del mapa. */
const EN_CAPITOLIO = new Set(['prep', 'entrevista', 'exhibicion']);

/** Dónde estás: número de distrito, 0 = Capitolio, null = en la arena (no sale en el mapa). */
export function lugarActual(e: Estado): number | null {
  if (e.capitulo === 'arena') return null;
  if (EN_CAPITOLIO.has(e.capitulo)) return 0;
  return e.distrito ?? 12;
}

/** Los 13 distritos y el Capitolio, en el orden de la campaña (12 → 1, Capitolio) y el 13 al final. */
export function lugaresAtlas(e: Estado): LugarAtlas[] {
  const actual = lugarActual(e), dist = e.distrito ?? 12;
  const vistos = new Set((e.pasado ?? []).map((p) => p.n));
  vistos.add(dist);
  // el Capitolio se conoce en cuanto se pasa por la preparación de una edición
  if (e.pasado?.length || ['prep', 'entrevista', 'exhibicion', 'arena', 'regreso', 'completo'].includes(e.capitulo)) vistos.add(0);
  const sig = siguienteDistrito(dist);
  return [...ORDEN, 13].map((n) => {
    const estado: EstadoAtlas = n === 13 ? 'bloqueado' : n === actual ? 'actual' : vistos.has(n) ? 'visitado'
      : n === sig && n !== 0 && hayDistrito(n) ? 'accesible' : 'bloqueado';
    const [x, y] = POS_ATLAS[n];
    return { n, nombre: n === 0 ? 'Capitolio' : `Distrito ${n}`, sector: SECTOR[n], x, y, estado };
  });
}

export const TEXTO_ESTADO: Record<EstadoAtlas, string> = { actual: 'Estás aquí', visitado: 'Visitado', accesible: 'Próximo destino (en tren)', bloqueado: 'Sin acceso' };

/** Frase del pie: hacia dónde lleva el tren. */
export function destinoAtlas(e: Estado) {
  const sig = siguienteDistrito(e.distrito ?? 12);
  return hayDistrito(sig) ? `El tren sigue hacia ${nombreDistrito(sig)}.` : 'La vía más allá está cortada por ahora.';
}
