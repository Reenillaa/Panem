import { describe, it, expect } from 'vitest';
import { tipoNpc, TIPOS_NPC } from '../src/personajes';

describe('hojas de vecinos generadas', () => {
  it('cada papel con hoja propia la usa y el resto cae en una de vecino estable', () => {
    expect(tipoNpc({ id: 'x', rol: 'panadero', joven: false })).toBe('panadero');
    expect(tipoNpc({ id: 'x', rol: 'agente', joven: false })).toBe('agente');
    const a = tipoNpc({ id: 'vecino_7', rol: 'vecino', joven: true });
    expect(['joven_chico', 'joven_chica']).toContain(a);
    expect(tipoNpc({ id: 'vecino_7', rol: 'vecino', joven: true })).toBe(a);   // estable
    for (const r of ['tendero', 'maestro', 'ferroviario', 'vecino'] as const)
      expect(TIPOS_NPC).toContain(tipoNpc({ id: r, rol: r, joven: false }) as (typeof TIPOS_NPC)[number]);
  });
});
