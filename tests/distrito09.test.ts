import { describe, expect, it } from 'vitest';
import { viajar } from '../src/game/capitulos';
import { D09 } from '../src/game/distrito09';
import { nuevaPartida } from '../src/game/historia';
import { simularDistrito } from '../src/game/simulacion';
import { construirDistrito09 } from '../src/world/distrito09';
import { esSolido } from '../src/world/mapa';

const partida = (semilla: string) => nuevaPartida(semilla, {
  nombre: 'Ceniza', origen: 'veta', look: { base: 'a1', aspecto: {} },
  mapa: 'd12', x: 50, y: 42, dir: 'up',
});

describe('Distrito 9', () => {
  it('conecta la estación, los interiores y los puntos del capítulo', () => {
    const e = partida('TRIGO');
    viajar(e, 9);
    const m = construirDistrito09('d09', e)!;
    const cola = [[e.jugador.x, e.jugador.y]];
    const alcanzable = new Set<number>();
    for (let i = 0; i < cola.length; i++) {
      const [x, y] = cola[i];
      const k = y * m.w + x;
      if (esSolido(m, x, y) || alcanzable.has(k)) continue;
      alcanzable.add(k);
      cola.push([x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]);
    }
    const cerca = (k: number) => [k, k - 1, k + 1, k - m.w, k + m.w].some(pos => alcanzable.has(pos));
    for (const [k] of m.puertas) expect(alcanzable.has(k)).toBe(true);
    for (const [k, uso] of m.usos) expect(cerca(k), uso).toBe(true);
    for (const [id, [x, y]] of Object.entries(m.puntos)) expect(alcanzable.has(y * m.w + x), id).toBe(true);
    const interiores = Object.keys(D09.lugares).map(id => construirDistrito09(id, e)!);
    for (const n of D09.poblacion) {
      for (const punto of n.rutina) expect([m, ...interiores].some(mapa => punto in mapa.puntos), punto).toBe(true);
    }
    for (const [id, destino] of m.puertas) {
      const interior = construirDistrito09(destino.mapa, e)!;
      expect(esSolido(interior, destino.x, destino.y)).toBe(false);
      expect([...interior.puertas.values()].some(p => p.mapa === 'd09' && p.x === id % m.w)).toBe(true);
    }
  });

  it('resuelve ambos conflictos por sus dos ramas y llega al tren', () => {
    const semillas = new Map<string, string>();
    for (let i = 0; i < 30 && semillas.size < 2; i++) {
      const semilla = `TRIGO-${i}`;
      const e = partida(semilla);
      viajar(e, 9);
      semillas.set(e.conflicto.plantilla!, semilla);
    }
    expect(semillas.size).toBe(2);
    for (const [conflicto, semilla] of semillas) {
      for (const politica of ['A', 'B'] as const) {
        const r = simularDistrito(partida(semilla), politica, 9);
        expect(r.plantilla).toBe(conflicto);
        expect(r.desenlace).toBe(politica);
        expect(r.flags).toContain('ayto_abierto');
        expect(r.capitulo).toBe('completo');
        expect(r.obstaculo).toMatch(/resuelto$/);
      }
    }
  });
});
