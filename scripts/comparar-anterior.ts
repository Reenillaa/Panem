// Exporta el sprite anterior (16x24, código en src/art/character.ts) para compararlo con el A1 importado.
import { characterSheet, DEFAULT_LOOK } from '../src/art/character';
import { savePNG } from './png';
savePNG('assets/comparacion/a1_anterior_hoja_16x24.png', characterSheet(DEFAULT_LOOK));
savePNG('assets/comparacion/a1_anterior_x8.png', characterSheet(DEFAULT_LOOK), 8);
console.log('ok');
