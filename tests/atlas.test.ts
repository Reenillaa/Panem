// Mapa general: posiciones sobre la lámina ATLAS y estado de cada distrito según la partida.
import { describe, it, expect } from 'vitest';
import { nuevaPartida } from '../src/game/historia';
import { viajar } from '../src/game/capitulos';
import { POS_ATLAS, ATLAS_W, ATLAS_H, lugaresAtlas, lugarActual } from '../src/game/atlas';

const j = { nombre: 'Ceniza', origen: 'veta', look: { base: 'a1' as const, aspecto: {} }, mapa: 'casa', x: 4, y: 4, dir: 'down' as const };
const estadoDe = (ls: ReturnType<typeof lugaresAtlas>, n: number) => ls.find((l) => l.n === n)!.estado;

describe('mapa general (ATLAS)', () => {
  it('los distritos 1–13 y el Capitolio tienen posición dentro de la lámina', () => {
    for (const n of [0, ...Array.from({ length: 13 }, (_, i) => i + 1)]) {
      const [x, y] = POS_ATLAS[n];
      expect(x).toBeGreaterThan(0); expect(x).toBeLessThan(ATLAS_W);
      expect(y).toBeGreaterThan(0); expect(y).toBeLessThan(ATLAS_H);
    }
  });
  it('partida nueva: estás en el 12, el 11 es el próximo destino, el resto y el 13 sin acceso', () => {
    const e = nuevaPartida('TIZON-101-VETA', j);
    const ls = lugaresAtlas(e);
    expect(ls).toHaveLength(14);
    expect(lugarActual(e)).toBe(12);
    expect(ls.filter((l) => l.estado === 'actual').map((l) => l.n)).toEqual([12]);
    expect(estadoDe(ls, 11)).toBe('accesible');
    expect(estadoDe(ls, 13)).toBe('bloqueado');
    expect(estadoDe(ls, 0)).toBe('bloqueado');
    expect(ls.filter((l) => l.estado === 'visitado')).toHaveLength(0);
  });
  it('tras viajar al 11: el 12 y el Capitolio quedan visitados y el 10 es el siguiente', () => {
    const e = nuevaPartida('TIZON-101-VETA', j);
    viajar(e, 11);
    const ls = lugaresAtlas(e);
    expect(estadoDe(ls, 11)).toBe('actual');
    expect(estadoDe(ls, 12)).toBe('visitado');
    expect(estadoDe(ls, 0)).toBe('visitado');
    expect(estadoDe(ls, 10)).toBe('accesible');
  });
  it('en la preparación estás en el Capitolio; en la arena, fuera del mapa', () => {
    const e = nuevaPartida('TIZON-101-VETA', j);
    e.capitulo = 'prep';
    expect(lugarActual(e)).toBe(0);
    expect(estadoDe(lugaresAtlas(e), 0)).toBe('actual');
    e.capitulo = 'arena';
    expect(lugarActual(e)).toBeNull();
    expect(lugaresAtlas(e).some((l) => l.estado === 'actual')).toBe(false);
  });
});
