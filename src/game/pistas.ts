// Textos del aviso «E · acción»: qué hará la tecla de interacción con lo que hay delante.
// Puro y sin DOM para poder probarlo; main.ts decide qué hay delante y lo muestra en la UI.

const VERBOS: Record<string, string> = {
  cama: 'Dormir', hierbas: 'Recoger hierbas', trampa: 'Revisar la trampa', galeria: 'Entrar en la galería',
  escombro: 'Apartar escombros', victima: 'Ayudar', tablon: 'Leer el tablón', estacion: 'Trabajar',
  aguja: 'Mover la aguja', verja: 'Mirar la verja', puerta_justicia: 'Llamar', casa_cerrada: 'Llamar a la puerta',
  crespon: 'Mirar la puerta', sin_fiado: 'Leer el cartel', oveja: 'Acariciar', urna: 'Mirar las urnas',
  prueba: 'Entrenar', trabajo: 'Trabajar', salir_centro: 'Salir', agua: 'Beber', bayas: 'Coger bayas',
  cueva: 'Descansar', pozo: 'Sacar agua', abrevadero: 'Mirar el abrevadero', muela: 'Usar la muela',
  mesa_vaca: 'Examinar', archivo: 'Consultar el archivo', bascula: 'Pesar', carro: 'Mirar el carro',
  cartel_cuarentena: 'Leer el cartel', cartel_deudor: 'Leer el cartel', cartel_pasto: 'Leer el cartel',
  heno: 'Mirar el heno', cesta: 'Mirar la cesta', monumento: 'Leer la placa', estandarte: 'Mirar el estandarte',
  diana: 'Practicar', saltos: 'Practicar', compuerta: 'Abrir la compuerta', espantapajaros: 'Examinar',
  girasoles: 'Mirar los girasoles', sacos_reparto: 'Recoger el reparto', naranjo_enfermo: 'Examinar el árbol',
  vaca_enferma: 'Examinar la vaca', trigo_segado: 'Examinar el trigo', trigo_roya: 'Examinar el trigo',
  trigo_quemado: 'Examinar el trigo',
  cartel_ruta: 'Leer el cartel', puesto_control: 'Mirar la barrera', ruinas: 'Examinar las ruinas',
};

const PRUEBAS: Record<string, string> = {
  punteria: 'Entrenar puntería', agilidad: 'Entrenar agilidad', combate: 'Entrenar combate',
  memoria: 'Entrenar memoria', oratoria: 'Entrenar oratoria',
};

/** Verbo para un uso del mapa («cama», «hierbas:2», «trabajo:trilla», «prueba:memoria»…). */
export function textoUso(uso: string): string {
  const [u, arg] = uso.split(':');
  if (u === 'prueba' && arg && PRUEBAS[arg]) return PRUEBAS[arg];
  return VERBOS[u] ?? 'Examinar';
}

/** Usos que brillan cuando el jugador se acerca: cosas que se recogen o que la historia necesita. */
export const BRILLAN = new Set(['hierbas', 'bayas', 'escombro', 'victima', 'trampa', 'aguja', 'sacos_reparto']);
export const brillaUso = (uso: string) => BRILLAN.has(uso.split(':')[0]);

export type Pista =
  | { tipo: 'hablar'; nombre: string }
  | { tipo: 'uso'; uso: string }
  | { tipo: 'puerta'; interior: boolean };

/** Texto completo del aviso, con la tecla delante. */
export function textoPista(p: Pista): string {
  if (p.tipo === 'hablar') return `E · Hablar con ${p.nombre}`;
  if (p.tipo === 'uso') return `E · ${textoUso(p.uso)}`;
  return p.interior ? 'Salir' : 'Entrar';
}
