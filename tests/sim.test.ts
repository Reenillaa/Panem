// Pruebas de semillas: tres semillas con capítulo completo y una repetida con decisiones opuestas.
import { describe, it, expect } from 'vitest';
import { simular, simularDistrito } from '../src/game/simulacion';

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

describe('Distrito 11: el mismo motor tras subir al tren', () => {
  const casos = { 'GALERIA-202-PRADERA': 'plaga', 'TIZON-101-VETA': 'agua' } as const;
  const res = Object.fromEntries(Object.keys(casos).flatMap((s) => (['A', 'B'] as const).map((p) => {
    const { e } = simular(s, p);
    return [`${s}:${p}`, simularDistrito(e, p, 11)];
  })));
  for (const [s, pl] of Object.entries(casos)) {
    for (const p of ['A', 'B'] as const) {
      it(`${s} · política ${p}: ${pl}, Cosecha, arena, regreso y tren`, () => {
        const d = res[`${s}:${p}`];
        expect(d.plantilla).toBe(pl);
        expect(d.desenlace).toBe(p);
        expect(d.capitulo).toBe('completo');
        expect(d.obstaculo).toMatch(/resuelto$/);
        expect(d.flags).toContain('ayto_abierto');
      });
    }
  }
  it('las dos salidas dejan el distrito distinto', () => {
    const aA = res['TIZON-101-VETA:A'], aB = res['TIZON-101-VETA:B'];
    expect(aA.flags).toContain('agua_turnos'); expect(aB.flags).toContain('agua_cuota');
    expect(aA.visible.seco).toBe(false); expect(aB.visible.seco).toBe(true);
    expect(aA.reputacion.vecinos).toBeGreaterThan(aB.reputacion.vecinos);
    const pA = res['GALERIA-202-PRADERA:A'], pB = res['GALERIA-202-PRADERA:B'];
    expect(pA.flags).toContain('plaga_curada'); expect(pB.flags).toContain('plaga_quemada');
    expect(pB.visible.quemados).toBe(true); expect(pA.visible.quemados).toBe(false);
  });
  it('es determinista', () => {
    const una = () => { const { e } = simular('TIZON-101-VETA', 'A'); return simularDistrito(e, 'A', 11); };
    expect(una()).toEqual(una());
  });
});

describe('Distrito 10: tercer capítulo con el mismo motor', () => {
  const casos = { 'GALERIA-202-PRADERA': 'pasto', 'TIZON-101-VETA': 'fiebre' } as const;
  const res = Object.fromEntries(Object.keys(casos).flatMap((s) => (['A', 'B'] as const).map((p) => {
    const { e } = simular(s, p);
    simularDistrito(e, p, 11);
    return [`${s}:${p}`, simularDistrito(e, p, 10)];
  })));
  for (const [s, pl] of Object.entries(casos)) {
    for (const p of ['A', 'B'] as const) {
      it(`${s} · política ${p}: ${pl}, Cosecha, arena y regreso`, () => {
        const d = res[`${s}:${p}`];
        expect(d.plantilla).toBe(pl);
        expect(d.desenlace).toBe(p);
        expect(d.capitulo).toBe('completo');
        expect(d.obstaculo).toMatch(/resuelto$/);
      });
    }
  }
  it('las dos salidas dejan el distrito distinto', () => {
    const fA = res['TIZON-101-VETA:A'], fB = res['TIZON-101-VETA:B'];
    expect(fA.flags).toContain('fiebre_curada'); expect(fB.flags).toContain('fiebre_sacrificio');
    expect(fA.visible.sacrificio).toBe(false); expect(fB.visible.sacrificio).toBe(true);
    const pA = res['GALERIA-202-PRADERA:A'], pB = res['GALERIA-202-PRADERA:B'];
    expect(pA.flags).toContain('pasto_comun'); expect(pB.flags).toContain('pasto_cercado');
    expect(pA.visible.vallaPrado).toBe(false); expect(pB.visible.vallaPrado).toBe(true);
    expect(pA.reputacion.vecinos).toBeGreaterThan(pB.reputacion.vecinos);
  });
});

describe('Distrito 9: cuarto capítulo, encadenado 11 → 10 → 9', () => {
  const casos = { 'GALERIA-202-PRADERA': 'silo', 'TIZON-101-VETA': 'roya' } as const;
  const res = Object.fromEntries(Object.keys(casos).flatMap((s) => (['A', 'B'] as const).map((p) => {
    const { e } = simular(s, p);
    simularDistrito(e, p, 11);
    simularDistrito(e, p, 10);
    return [`${s}:${p}`, simularDistrito(e, p, 9)];
  })));
  for (const [s, pl] of Object.entries(casos)) {
    for (const p of ['A', 'B'] as const) {
      it(`${s} · política ${p}: ${pl}, Cosecha, arena y regreso`, () => {
        const d = res[`${s}:${p}`];
        expect(d.plantilla).toBe(pl);
        expect(d.desenlace).toBe(p);
        expect(d.capitulo).toBe('completo');
        expect(d.obstaculo).toMatch(/resuelto$/);
      });
    }
  }
  it('las dos salidas dejan el distrito distinto', () => {
    const sA = res['GALERIA-202-PRADERA:A'], sB = res['GALERIA-202-PRADERA:B'];
    expect(sA.flags).toContain('silo_bascula'); expect(sB.flags).toContain('silo_multa');
    expect(sA.visible.sacosReparto).toBe(true); expect(sB.visible.deudor).toBe(true);
    expect(sA.reputacion.vecinos).toBeGreaterThan(sB.reputacion.vecinos);
    const rA = res['TIZON-101-VETA:A'], rB = res['TIZON-101-VETA:B'];
    expect(rA.flags).toContain('roya_segada'); expect(rB.flags).toContain('roya_quemada');
    expect(rA.visible.royaSegada).toBe(true); expect(rB.visible.royaQuemada).toBe(true);
  });
}, 30000);
