import { describe, it, expect } from 'vitest';
import { salidaPorBorde } from '../src/world/mapa';

describe('salir andando por el borde del mapa', () => {
  const m = { w: 60, h: 46, bordes: { up: { mapa: 'ruta12', desde: 43, hasta: 45, desp: -24, entrada: 49 } } };
  it('lleva al mapa vecino solo desde el tramo con salida', () => {
    expect(salidaPorBorde(m, 44, 0, 'up')).toEqual({ mapa: 'ruta12', x: 20, y: 49, dir: 'up' });
    expect(salidaPorBorde(m, 40, 0, 'up')).toBeNull();     // fuera del tramo
    expect(salidaPorBorde(m, 44, 1, 'up')).toBeNull();     // aún no está en el borde
    expect(salidaPorBorde(m, 44, 45, 'down')).toBeNull();  // ese borde no tiene salida
  });
});
