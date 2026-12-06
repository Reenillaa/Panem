// Uso: vite-node scripts/simular.ts SEMILLA [A|B]
import { simular } from '../src/game/simulacion';
const [semilla = 'CARBON-123-VETA', pol = 'A'] = process.argv.slice(2);
const { informe } = simular(semilla, pol as 'A' | 'B');
const { diario, ...resto } = informe;
console.log(JSON.stringify(resto, null, 1));
console.log(diario.join('\n'));
