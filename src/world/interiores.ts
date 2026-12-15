// Interiores del 12, galería de la mina y centro de entrenamiento del Capitolio.
// Pared del fondo de 2 casillas (filas 0-1), suelo desde la fila 2, salida abajo.
import { Constructor, MapaDef } from './mapa';
import type { Pieza } from '../art/plaza';
import { tablon, cajas } from '../art/plaza';
import {
  cama, literas, estufa, mesa, silla, estanteria, mostrador, horno, alfombra, camilla, cortina, taquillas, estandarte,
  escritorio, planta, puntal, escombros, lamparaMina, sacos, diana, maniqui,
} from '../art/interiores';
import type { Estado } from '../game/estado';
import { punto12 } from './d12';
import { lienzoArte, metaArte } from '../engine/arte';

/** Arte de la lámina para un mueble (mismo tamaño y desplazamiento que su versión procedural). */
const A = (id: string, oy: number) => ({ lienzo: lienzoArte(`d12c/in_${id}`, oy), luces: metaArte(`d12c/in_${id}`)?.luces });
/** Faroles y cuadros colgados en la pared del fondo (columnas). */
function adornos(b: Constructor, lamparas: number[], cuadros: number[] = []) {
  for (const x of lamparas) b.obj(`lampara_${x}`, pz('lampara_pared', lamparaMina), x, 0, 1, 1, false, { base: 'suelo', dx: 8, ...A('lampara', 26) });
  for (const x of cuadros) b.obj(`cuadro_${x}`, pz('lampara_pared', lamparaMina), x, 0, 1, 1, false, { base: 'suelo', dx: 4, ...A('cuadro', 22) });
}

const cache = new Map<string, Pieza>();
const pz = (key: string, f: () => Pieza) => () => { let p = cache.get(key); if (!p) { p = f(); cache.set(key, p); } return p; };

function sala(id: string, nombre: string, w: number, h: number, pared: 'madera' | 'piedra' | 'mina' | 'revoque', suelo: 'madera' | 'losa' | 'roca', salida: { x: number; a: { mapa: string; x: number; y: number } }, ventanas: number[] = []) {
  const b = new Constructor(id, nombre, w, h, false, suelo);
  b.d.interior = { pared, ventanas };
  b.bloquear(0, 0, w, 2);                // pared del fondo
  b.bloquear(0, 0, 1, h); b.bloquear(w - 1, 0, 1, h);
  b.bloquear(0, h - 1, w, 1);
  b.puerta(salida.x, h - 1, { ...salida.a, dir: 'down' });
  return b;
}

export function construirInterior(id: string, e: Estado): MapaDef | null {
  switch (id) {
    case 'casa': {
      const [fx, fy] = punto12('casa_frente');
      const b = sala('casa', 'Tu casa', 10, 8, 'madera', 'madera', { x: 4, a: { mapa: 'd12', x: fx, y: fy } }, [6]);
      b.obj('cama', pz('cama', cama), 1, 2, 1, 2, true, A('cama', -12)); b.uso(1, 3, 'cama').uso(1, 2, 'cama');
      b.obj('literas', pz('literas', literas), 2, 2, 1, 2, true, { dx: 2, ...A('literas', -80) });
      b.obj('estufa', pz('estufa', () => estufa(true)), 8, 2, 1, 1, true, A('estufa', -56));
      b.obj('mesa', pz('mesa2', () => mesa(2)), 4, 3, 2, 1, true, { dx: 4, ...A('mesa2', -10) });
      b.obj('silla', pz('silla', silla), 6, 3, 1, 1, true, { dx: 8, ...A('silla', -4) });
      b.obj('estanteria', pz('est_libros', () => estanteria(1, 'libros')), 7, 1, 1, 1, false, { base: 1.9, dx: 2, ...A('estanteria_libros1', -56) });
      b.obj('alfombra', pz('alfombra', () => alfombra(3, 2)), 3, 4, 3, 2, false, { base: 'suelo', ...A('alfombra3x2', 5) });
      adornos(b, [3], [5]);
      b.punto('casa_madre', 7, 4, 'left').punto('casa_hermano', 2, 5, 'right');
      return b.d;
    }
    case 'panaderia_in': {
      const b = sala('panaderia_in', 'Panadería', 10, 8, 'piedra', 'madera', { x: 4, a: { mapa: 'd12', x: punto12('panaderia_frente')[0], y: punto12('panaderia_frente')[1] } }, [1]);
      b.obj('horno', pz('horno', horno), 7, 2, 2, 1, true, { dx: 0, ...A('horno', -60) });
      b.obj('estanteria_pan', pz('est_pan', () => estanteria(2, 'pan')), 3, 1, 2, 1, false, { base: 1.9, ...A('estanteria_pan2', -56) });
      b.obj('mostrador', pz('most_pan', () => mostrador(5, true)), 1, 3, 5, 1, true, A('mostrador5', -16));
      for (let x = 1; x < 6; x++) b.d.mostrador.add(b.i(x, 3));
      b.obj('sacos', pz('sacos', sacos), 7, 5, 1, 1, true, A('sacos', -2));
      adornos(b, [6, 2]);
      b.punto('panaderia_mostrador', 3, 2, 'down').punto('panaderia_cola', 6, 5, 'left');
      return b.d;
    }
    case 'clinica_in': {
      const b = sala('clinica_in', 'Clínica', 9, 8, 'revoque', 'losa', { x: 4, a: { mapa: 'd12', x: punto12('clinica_frente')[0], y: punto12('clinica_frente')[1] } }, [6]);
      b.obj('tarros', pz('est_tarros', () => estanteria(2, 'tarros')), 1, 1, 2, 1, false, { base: 1.9, ...A('estanteria_tarros2', -56) });
      b.obj('mostrador', pz('most_cli', () => mostrador(3)), 1, 3, 3, 1, true, A('mostrador3', -16));
      for (let x = 1; x < 4; x++) b.d.mostrador.add(b.i(x, 3));
      b.obj('camilla', pz('camilla', camilla), 5, 2, 2, 1, true, { dx: 0, ...A('camilla', -12) });
      b.obj('cortina', pz('cortina', () => cortina(2)), 5, 1, 2, 1, false, { base: 1.5, ...A('cortina2', -40) });
      b.obj('planta', pz('planta', planta), 7, 5, 1, 1, true, A('planta', -14));
      adornos(b, [4], [7]);
      b.punto('clinica_mostrador', 2, 2, 'down').punto('clinica_camilla', 7, 3, 'left').punto('clinica_visita', 5, 4, 'up');
      return b.d;
    }
    case 'hob_in': {
      const b = sala('hob_in', 'El Hob', 12, 9, 'madera', 'madera', { x: 6, a: { mapa: 'd12', x: punto12('hob_frente')[0], y: punto12('hob_frente')[1] } });
      b.obj('cortina', pz('cortina3', () => cortina(3)), 1, 1, 3, 1, false, { base: 1.5, ...A('cortina3', -40) });
      b.obj('mostrador', pz('most_hob', () => mostrador(4)), 2, 3, 4, 1, true, A('mostrador4', -16));
      for (let x = 2; x < 6; x++) b.d.mostrador.add(b.i(x, 3));
      b.obj('sacos', pz('sacos', sacos), 7, 2, 1, 1, true, A('sacos', -2));
      b.obj('cajas', pz('cajas', cajas), 1, 6, 1, 1, true, { dx: -10, lienzo: lienzoArte('d12c/cajas', -12) });
      b.obj('cajas2', pz('cajas', cajas), 10, 6, 1, 1, true, { dx: -10, lienzo: lienzoArte('d12c/cajas', -12) });
      b.obj('mesa', pz('mesa1', () => mesa(1)), 9, 3, 1, 1, true, { dx: 4, ...A('mesa1', -10) });
      b.obj('silla', pz('silla', silla), 10, 3, 1, 1, true, { dx: 8, ...A('silla', -4) });
      adornos(b, [5, 9], [7]);
      b.punto('hob_in_mostrador', 4, 2, 'down').punto('hob_in_rincon', 10, 4, 'left').punto('hob_in_1', 8, 6, 'left').punto('hob_in_2', 3, 6, 'up');
      if (e.flags.hob_precintado) b.obj('precinto', pz('tablon_hob', tablon), 8, 1, 2, 1, false, { base: 1.8 });
      b.d.oscuro = 0.25;
      return b.d;
    }
    case 'justicia_in': {
      const b = sala('justicia_in', 'Edificio de Justicia', 12, 9, 'piedra', 'losa', { x: 6, a: { mapa: 'd12', x: punto12('justicia_frente')[0], y: punto12('justicia_frente')[1] } }, [2, 9]);
      b.obj('estandarte', pz('estandarte', estandarte), 5, 1, 2, 1, false, { base: 1.6, dx: 8, ...A('estandarte', -56) });
      b.obj('escritorio', pz('escritorio', escritorio), 4, 3, 3, 1, true, { dx: 0, ...A('escritorio', -20) });
      for (let x = 4; x < 7; x++) b.d.mostrador.add(b.i(x, 3));
      b.obj('libros', pz('est_libros2', () => estanteria(2, 'libros')), 1, 1, 2, 1, false, { base: 1.9, ...A('estanteria_libros2', -56) });
      b.obj('libros2', pz('est_libros2', () => estanteria(2, 'libros')), 9, 1, 2, 1, false, { base: 1.9, ...A('estanteria_libros2', -56) });
      b.obj('planta', pz('planta', planta), 1, 6, 1, 1, true, A('planta', -14)).obj('planta2', pz('planta', planta), 10, 6, 1, 1, true, A('planta', -14));
      b.obj('alfombra', pz('alfombra2', () => alfombra(2, 4)), 5, 4, 2, 4, false, { base: 'suelo', ...A('alfombra2x4', 5) });
      adornos(b, [4, 7]);
      b.punto('justicia_mesa', 5, 2, 'down').punto('justicia_puerta_in', 8, 7, 'left');
      return b.d;
    }
    case 'galeria': {
      const b = sala('galeria', 'Galería tres', 16, 7, 'mina', 'roca', { x: 2, a: { mapa: 'd12', x: punto12('mina_frente')[0], y: punto12('mina_frente')[1] } });
      for (const x of [1, 5, 9, 13]) b.obj(`puntal_${x}`, pz('puntal', puntal), x, 1, 3, 1, false, { base: 1.5 });
      for (const x of [3, 11]) b.obj(`lampara_${x}`, pz('lampara', lamparaMina), x, 2, 1, 1, false, { base: 1.8, dx: 12 });
      const c = e.conflicto;
      [[5, 2], [8, 3], [11, 2]].forEach(([x, y], k) => {
        if (c.pasos[`escombro_${k}`]) return;
        b.obj(`escombro_${k}`, pz(`escombro_${k}`, () => escombros(k + 3)), x, y, 1, 3, true, { base: y + 2 });
        for (let j = y; j < y + 3; j++) b.uso(x, j, `escombro:${k}`);
      });
      b.bloquear(1, 5, 14, 1, 0);
      b.uso(14, 3, 'victima').bloquear(14, 3);
      b.punto('galeria_victima', 14, 3, 'left');
      b.d.oscuro = 0.82;
      return b.d;
    }
    case 'centro': {
      const b = sala('centro', 'Centro de Entrenamiento', 18, 11, 'piedra', 'losa', { x: 9, a: { mapa: 'centro', x: 9, y: 9 } }, [4, 13]);
      b.obj('dianas', pz('diana', diana), 2, 2, 1, 1, true); b.obj('dianas2', pz('diana', diana), 3, 2, 1, 1, true);
      b.uso(2, 2, 'prueba:punteria').uso(3, 2, 'prueba:punteria');
      for (const x of [7, 9]) b.obj(`poste_${x}`, pz('cajas', cajas), x, 2, 1, 1, true, { dx: -10, lienzo: lienzoArte('d12c/cajas', -12) });
      b.uso(7, 2, 'prueba:agilidad').uso(9, 2, 'prueba:agilidad').uso(8, 2, 'prueba:agilidad').bloquear(8, 2);
      b.obj('mesa_memoria', pz('mesa2', () => mesa(2)), 13, 2, 2, 1, true, { dx: 4 }); b.uso(13, 2, 'prueba:memoria').uso(14, 2, 'prueba:memoria');
      b.obj('maniqui', pz('maniqui', maniqui), 3, 7, 1, 1, true); b.uso(3, 7, 'prueba:combate');
      b.obj('taquillas', pz('taquillas', () => taquillas(4)), 13, 7, 2, 1, true, { dx: -4, ...A('taquillas4', -56) }); b.uso(13, 7, 'prueba:oratoria').uso(14, 7, 'prueba:oratoria');
      b.uso(9, 10, 'salir_centro');
      b.d.puertas.clear(); b.bloquear(9, 10);
      adornos(b, [2, 8, 15]);
      b.punto('centro_entrada', 9, 9, 'up');
      const sitios: [number, number][] = [[5, 5], [11, 5], [15, 4], [6, 8], [12, 8], [16, 8]];
      sitios.forEach(([x, y], i) => b.punto(`centro_rival_${i}`, x, y, 'down'));
      b.punto('centro_mentor', 1, 8, 'right');
      return b.d;
    }
  }
  return null;
}
