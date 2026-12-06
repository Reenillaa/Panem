import { TILE } from '../art/d12';
import { cama, escritorio, estanteria, mostrador, horno, sacos } from '../art/interiores';
import { cajas, farola, tablon, tarima, verja, via, valla } from '../art/plaza';
import { Raster } from '../art/raster';
import { arte } from '../engine/arte';
import type { Estado } from '../game/estado';
import { visibleDistrito } from '../game/capitulos';
import { Constructor, type MapaDef } from './mapa';

const edificios = [
  { id: 'ayto9', nombre: 'Ayuntamiento', sprite: 'ayuntamiento', x: 20, y: 8, w: 9, h: 4, puerta: 4 },
  { id: 'cooperativa9', nombre: 'Granero de la cooperativa', sprite: 'casa', x: 34, y: 9, w: 5, h: 3, puerta: 2 },
  { id: 'molino9', nombre: 'Molino', sprite: 'molino', x: 6, y: 16, w: 8, h: 4, puerta: 4 },
  { id: 'semillero9', nombre: 'Mercado de semillas', sprite: 'mercado', x: 31, y: 20, w: 7, h: 3, puerta: 3 },
  { id: 'casa9', nombre: 'Casa de acogida', sprite: 'casa', x: 9, y: 26, w: 5, h: 3, puerta: 2 },
] as const;
const ancho = 48;
const alto = 38;
const salidaInterior = { x: 6, y: 7 };
const vacia = () => ({ r: new Raster(1, 1), oy: 0 });

function colocarArte(b: Constructor, id: string, x: number, y: number, w: number, h: number, solido: boolean) {
  b.obj(`d09/${id}/${w}`, vacia, x, y, w, h, solido, {
    lienzo: () => {
      const img = arte(`d09/${id}`);
      if (!img) return null;
      const c = document.createElement('canvas');
      c.width = w * TILE;
      c.height = Math.round(img.height * c.width / img.width);
      const ctx = c.getContext('2d')!;
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(img, 0, 0, c.width, c.height);
      return { c, oy: h * TILE - c.height };
    },
  });
}

function exterior(e: Estado): MapaDef {
  const b = new Constructor('d09', 'Distrito 9', ancho, alto, true, 'pradera');
  b.suelo(1, 3, 46, 3, 'losa').suelo(23, 3, 4, 33, 'tierra');
  b.suelo(3, 12, 43, 4, 'tierra').suelo(17, 12, 14, 8, 'losa');
  b.suelo(6, 20, 20, 3, 'tierra').suelo(23, 23, 20, 3, 'tierra');
  b.suelo(8, 29, 18, 3, 'tierra').suelo(30, 7, 3, 9, 'tierra');
  b.suelo(32, 12, 12, 4, 'adoquin').suelo(20, 34, 9, 3, 'losa');
  b.bloquear(0, 0, ancho, 3).bloquear(0, alto - 1, ancho);
  b.bloquear(0, 0, 1, alto).bloquear(ancho - 1, 0, 1, alto);
  for (let x = 1; x < ancho - 1; x++) b.obj('d09/via', () => via(false), x, 2, 1, 1, true, { base: 'suelo' });
  for (const ed of edificios) {
    colocarArte(b, ed.sprite, ed.x, ed.y, ed.w, ed.h, true);
    const x = ed.x + ed.puerta, y = ed.y + ed.h - 1;
    if (ed.id === 'ayto9') b.uso(x, y, 'puerta_ayto');
    else b.puerta(x, y, { mapa: ed.id, ...salidaInterior, dir: 'up' });
  }
  colocarArte(b, 'silos', 40, 8, 6, 4, true);
  colocarArte(b, 'casa', 16, 25, 4, 3, true);
  colocarArte(b, 'casa', 34, 28, 5, 3, true);
  for (const [left, top, cols, rows] of [[2, 7, 5, 2], [40, 18, 3, 4], [3, 32, 7, 2], [28, 32, 8, 2]]) {
    for (let row = 0; row < rows; row++) {
      for (let col = 0; col < cols; col++) colocarArte(b, 'trigo', left + col * 2, top + row * 2, 2, 2, true);
    }
  }
  for (const [x, y] of [[19, 13], [29, 13], [19, 18], [29, 18], [21, 33], [27, 33]]) b.obj('d09/farola', farola, x, y, 1, 1);
  b.obj('d09/tablon', tablon, 16, 14, 1, 1).uso(16, 14, 'tablon');
  b.obj('d09/cajas', cajas, 33, 12, 1, 1).uso(33, 12, 'bascula9');
  b.obj('d09/reserva', sacos, 39, 12, 1, 1).uso(39, 12, 'reserva9');
  b.obj('d09/estacion', tablon, 27, 5, 1, 1).uso(27, 5, 'estacion');
  for (const x of [19, 20, 21, 27, 28, 29]) b.obj('d09/valla', valla, x, 35, 1, 1);
  const v = visibleDistrito(e);
  for (let x = 22; x <= 26; x++) {
    b.bloquear(x, 35, 1, 1, v.verjaAbierta ? 0 : 1).uso(x, 35, 'verja');
  }
  b.obj(`d09/verja-${v.verjaAbierta}`, () => verja(v.verjaAbierta), 24, 35, 1, 1, false);
  b.uso(42, 12, 'aguja').obj('d09/aguja', cajas, 42, 12, 1, 1);
  if (v.tarima) b.obj('d09/tarima', tarima, 21, 13, 6, 2);
  if (e.flags.d09_semilla_guardada || e.flags.d09_peso_corregido) b.obj('d09/sacos-devueltos', sacos, 30, 23, 1, 1);
  if (e.flags.d09_semilla_vendida || e.flags.d09_peso_sellado) b.obj('d09/sacos-embarque', sacos, 28, 5, 1, 1);
  b.punto('cosecha_jugador', 24, 19, 'up').punto('cosecha_fila', 24, 16, 'up').punto('cosecha_alcalde', 24, 12, 'down');
  b.punto('estacion9', 26, 5).punto('plaza9', 28, 16).punto('plaza9_banco', 18, 16).punto('torre9', 21, 34);
  b.punto('silos_encargado', 36, 12).punto('era', 32, 15).punto('mercado9', 39, 23);
  b.punto('campo9_1', 12, 13).punto('campo9_2', 17, 32);
  b.punto('casa9_0', 11, 29).punto('casa9_1', 18, 28).punto('casa9_2', 36, 31);
  b.d.zonasZoom.push({ x: 17, y: 12, w: 14, h: 8, z: 0.85 });
  return b.d;
}

export function construirDistrito09(id: string, e: Estado): MapaDef | null {
  if (id === 'd09') return exterior(e);
  const ed = edificios.find(entrada => entrada.id === id);
  if (!ed) return null;
  const b = new Constructor(id, ed.nombre, 12, 9, false, 'madera');
  b.d.interior = { pared: id === 'ayto9' ? 'd11/adobe' : 'madera', ventanas: id === 'cooperativa9' ? [] : [2, 9] };
  b.bloquear(0, 0, 12, 2).bloquear(0, 0, 1, 9).bloquear(11, 0, 1, 9).bloquear(0, 8, 12, 1);
  b.puerta(6, 8, { mapa: 'd09', x: ed.x + ed.puerta, y: ed.y + ed.h, dir: 'down' });
  switch (id) {
    case 'ayto9':
      b.obj('d09/escritorio', escritorio, 5, 3, 2, 1).punto('ayto_mesa', 6, 2, 'down');
      b.obj('d09/estante', estanteria, 2, 2, 2, 1);
      b.d.mostrador.add(b.i(6, 3));
      break;
    case 'cooperativa9':
      b.obj('d09/reserva', sacos, 3, 3, 1, 1).uso(3, 3, 'reserva9');
      b.obj('d09/bascula', cajas, 8, 3, 1, 1).uso(8, 3, 'bascula9');
      b.obj('d09/estante', estanteria, 2, 2, 2, 1);
      break;
    case 'molino9':
      b.obj('d09/horno', horno, 8, 2, 2, 2).uso(8, 3, 'trabajo:moler');
      b.obj('d09/mostrador', () => mostrador(4, true), 1, 4, 4, 1).punto('molino_mesa', 3, 3, 'down');
      b.d.mostrador.add(b.i(3, 4));
      break;
    case 'semillero9':
      b.obj('d09/mostrador-semillas', () => mostrador(4), 4, 4, 4, 1).punto('mercado_mesa', 6, 3, 'down');
      b.obj('d09/semillas', sacos, 8, 2, 1, 1);
      b.d.mostrador.add(b.i(6, 4));
      break;
    case 'casa9':
      b.obj('d09/cama', cama, 3, 3, 1, 2).uso(3, 4, 'cama');
      b.obj('d09/escritorio', escritorio, 7, 4, 2, 1).punto('casa9_mesa', 8, 5, 'up');
      break;
  }
  return b.d;
}
