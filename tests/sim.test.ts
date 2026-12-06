// Pruebas de semillas: tres semillas con capítulo completo y una repetida con decisiones opuestas.
import { describe, it, expect } from 'vitest';
import { simular } from '../src/game/simulacion';

const SEMILLAS = { 'GALERIA-202-PRADERA': 'derrumbe', 'TIZON-101-VETA': 'medicinas', 'BRASA-202-PRADERA': 'pan' } as const;

describe('capítulo completo por semilla', () => {
  for (const [s, fam] of Object.entries(SEMILLAS)) {
    for (const p of ['A', 'B'] as const) {
      it(`${s} · política ${p}`, () => {
        const { informe: i } = simular(s, p);
        expect(i.familia).toBe(fam);
        expect(i.desenlace).toBe(p);
        expect(i.capitulo).toBe('completo');
        expect(i.obstaculo).toMatch(/resuelto$/);
      });
    }
  }
  it('es determinista', () => {
    expect(simular('TIZON-101-VETA', 'A').informe).toEqual(simular('TIZON-101-VETA', 'A').informe);
  });
});

describe('decisiones opuestas en la misma semilla (GALERIA-202-PRADERA)', () => {
  const A = simular('GALERIA-202-PRADERA', 'A'), B = simular('GALERIA-202-PRADERA', 'B');
  it('cambia el estado visible del distrito', () => {
    expect(A.informe.visible.galeriaApuntalada).toBe(true);
    expect(A.informe.visible.victimaFuera).toBe(true);
    expect(B.informe.visible.galeriaSellada).toBe(true);
    expect(B.informe.visible.crespon).toBeGreaterThan(0);
    expect(A.informe.visible.crespon).toBe(-1);
  });
  it('cambia vínculos y reputación', () => {
    expect(A.informe.reputacion.vecinos).toBeGreaterThan(B.informe.reputacion.vecinos);
    expect(B.informe.reputacion.autoridad).toBeGreaterThan(A.informe.reputacion.autoridad);
    const pariente = A.e.conflicto.participantes.pariente;
    expect(A.e.vinculos[pariente]).toBeGreaterThan(0);
    expect(B.e.vinculos[pariente]).toBeLessThan(0);
  });
  it('cambia oportunidades: regalo de la familia y papeletas', () => {
    expect(A.e.flags.regalo_familia).toBe('cuerda');
    expect(B.e.flags.regalo_familia).toBeUndefined();
    const p = A.e.conflicto.participantes.pariente;
    expect(B.e.npcs.find((n) => n.id === p)!.papeletas).toBeGreaterThan(A.e.npcs.find((n) => n.id === p)!.papeletas);
  });
});

describe('las consecuencias pesan en la Cosecha (BRASA-202-PRADERA)', () => {
  it('cobrar la deuda añade papeletas al hijo del deudor', () => {
    const A = simular('BRASA-202-PRADERA', 'A'), B = simular('BRASA-202-PRADERA', 'B');
    const hijo = A.e.conflicto.participantes.hijo;
    const pa = A.e.npcs.find((n) => n.id === hijo)!.papeletas, pb = B.e.npcs.find((n) => n.id === hijo)!.papeletas;
    expect(pb - pa).toBeGreaterThanOrEqual(4);
    expect(B.e.flags.descuento_pan).toBe(true);
    expect(A.e.flags.descuento_pan).toBeUndefined();
  });
});
