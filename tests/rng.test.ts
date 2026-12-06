import { describe, it, expect } from 'vitest';
import { derive, Rng } from '../src/core/rng';
import { nuevaPartida } from '../src/game/historia';

const j = { nombre: 'Ceniza', origen: 'veta', look: { base: 'a1' as const, aspecto: {} }, mapa: 'casa', x: 4, y: 4, dir: 'down' as const };

describe('semillas', () => {
  it('el mismo flujo da la misma secuencia', () => {
    const a = derive('BRASA-202-PRADERA', 'poblacion'), b = derive('BRASA-202-PRADERA', 'poblacion');
    expect(Array.from({ length: 20 }, () => a.next())).toEqual(Array.from({ length: 20 }, () => b.next()));
  });
  it('flujos distintos son independientes', () => {
    expect(derive('X', 'poblacion').next()).not.toBe(derive('X', 'conflicto').next());
  });
  it('misma semilla, mismo distrito', () => {
    const e1 = nuevaPartida('TIZON-101-VETA', j), e2 = nuevaPartida('TIZON-101-VETA', j);
    expect(e1.npcs.map((n) => [n.nombre, n.look])).toEqual(e2.npcs.map((n) => [n.nombre, n.look]));
    expect(e1.conflicto).toEqual(e2.conflicto);
  });
  it('semillas distintas, conflictos distintos', () => {
    const fam = ['GALERIA-202-PRADERA', 'TIZON-101-VETA', 'BRASA-202-PRADERA'].map((s) => nuevaPartida(s, j).conflicto.familia);
    expect(new Set(fam).size).toBe(3);
  });
  it('Rng.weighted respeta pesos nulos', () => {
    const r = new Rng(5);
    for (let i = 0; i < 50; i++) expect(r.weighted([{ w: 0, v: 'a' }, { w: 3, v: 'b' }])).toBe('b');
  });
});
