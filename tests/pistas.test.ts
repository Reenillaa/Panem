import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { textoUso, textoPista, brillaUso } from '../src/game/pistas';

describe('avisos de interacción', () => {
  it('cada uso que aparece en los mapas tiene verbo propio', () => {
    const dir = join(__dirname, '../src/world');
    const usos = new Set<string>();
    for (const f of readdirSync(dir).filter((f) => f.endsWith('.ts'))) {
      for (const m of readFileSync(join(dir, f), 'utf8').matchAll(/\buso\([^)]*?'([a-z_]+)(?::[a-z0-9_]+)?'\)/g)) usos.add(m[1]);
    }
    expect(usos.size).toBeGreaterThan(20);
    const sinVerbo = [...usos].filter((u) => textoUso(u) === 'Examinar' && !['mesa_vaca', 'espantapajaros'].includes(u));
    expect(sinVerbo).toEqual([]);
  });

  it('entiende argumentos y formatea la pista', () => {
    expect(textoUso('prueba:memoria')).toBe('Entrenar memoria');
    expect(textoUso('trabajo:trilla')).toBe('Trabajar');
    expect(textoUso('hierbas:2')).toBe('Recoger hierbas');
    expect(textoPista({ tipo: 'hablar', nombre: 'Madge' })).toBe('E · Hablar con Madge');
    expect(textoPista({ tipo: 'puerta', interior: true })).toBe('Salir');
    expect(brillaUso('hierbas:1')).toBe(true);
    expect(brillaUso('tablon')).toBe(false);
  });
});
