// Datos de los distritos que siguen al 12 (orden fijo 11 → 10 → … → 1 → Capitolio).
// Cada distrito declara su gente (papeles y rutinas sobre los puntos de su mapa), sus trabajos
// (minijuegos de la fila 2 de su lámina), sus tiendas y las plantillas de conflicto que la semilla
// combina: dos partes enfrentadas, quien arbitra, pistas que se descubren hablando u observando,
// acciones sobre el mapa y dos salidas reales con efectos visibles. Sin DOM.
import type { ObjetoId, Stat } from './datos';
import type { Rol } from './estado';
import { D09 } from './distrito09';

export interface Trabajo {
  nombre: string; jefe: Rol; instr: string;
  golpes: number; velocidad: number; stat: Stat; pago: number;
  /** Viñeta (arte del distrito) y capa de herramienta del A1. */
  vineta: { fondo: string; suelo: string; pared?: string; capa: string; espalda?: boolean };
  hecho: string;
}

export interface Requisito { pasos?: string[]; pistas?: number; objeto?: ObjetoId; monedas?: number; stat?: [Stat, number]; vecinos?: number; }
export interface Efectos {
  vecinos?: number; autoridad?: number; a?: number; b?: number; arbitro?: number;
  monedas?: number; papeletas?: ['a' | 'b', number]; flag?: string; quitar?: ObjetoId; dar?: ObjetoId;
}
export interface Salida { boton: string; requisito?: Requisito; bloqueo?: string; texto: string; efectos: Efectos; juicio: string; }

export interface Plantilla {
  id: string; titulo: string;
  /** Papeles: rol de cada parte. 'vecino' se elige entre los adultos del distrito. */
  partes: { a: Rol; b: Rol; arbitro: Rol };
  /** Joven de la familia de «a» (sus papeletas cambian con el desenlace). */
  familiaJoven?: boolean;
  intro: string[];
  pistas: { de: 'a' | 'b' | 'arbitro'; texto: string }[];
  /** Pistas que se descubren usando algo del mapa. */
  observar: { uso: string; texto: string; antes?: string }[];
  /** Acciones sobre el mapa que abren una salida (con minijuego opcional). */
  acciones: { uso: string; paso: string; texto: string; requiere?: Requisito; bloqueo?: string; trabajo?: string; noche?: boolean; hecho?: string }[];
  /** Lo que dicen las partes mientras no se resuelve (tras dar su pista). */
  espera: { a: string; b: string; arbitro: string };
  opciones: { A: Salida; B: Salida };
  plazo: number;
  empeora: string;
  fallo: { texto: string; efectos: Efectos };
}

export interface Poblador { rol: Rol; rutina: [string, string, string, string]; joven?: boolean; mayor?: boolean; fijo?: boolean; }

export interface DefDistrito {
  n: number; nombre: string; sector: string; mapa: string;
  /** Telas de la ropa de su gente (claves de TELA). */
  telas: string[];
  apellidos: string[];
  llegada: string[];
  entrada: [number, number, 'up' | 'down' | 'left' | 'right'];
  poblacion: Poblador[];
  trabajos: Record<string, Trabajo>;
  tiendas: Record<string, { nombre: string; rol: Rol; stock: Partial<Record<ObjetoId, [number, number]>>; compra?: ObjetoId[] }>;
  conflictos: Plantilla[];
  charla: Partial<Record<Rol, string[]>>;
  tablon: string[];
  /** Mapas interiores con nombre propio (id → nombre) para la ayuda y el diario. */
  lugares: Record<string, string>;
}

// =================================================================================================
// DISTRITO 11 · AGRICULTURA (lámina D11-agricultura.png)
// =================================================================================================
const D11: DefDistrito = {
  n: 11, nombre: 'Distrito 11', sector: 'Agricultura', mapa: 'd11',
  telas: ['verde', 'oliva', 'marron', 'crema', 'mostaza', 'tierra'],
  apellidos: ['Naranjo', 'Acequia', 'Vergel', 'Azahar', 'Surco', 'Esqueje', 'Poda', 'Limonero', 'Cepa', 'Huerta', 'Riego', 'Almendro'],
  llegada: [
    'El tren frena entre filas de naranjos que no se acaban. El aire huele a azahar y a tierra mojada.',
    'Esto es el Distrito 11. Aquí cada árbol tiene número y cada cesta, dueño.',
  ],
  entrada: [55, 4, 'down'],          // en el andén (punto «entrada» de src/game/d11.json)
  poblacion: [
    { rol: 'alcalde', rutina: ['ayto_mesa', 'ayto_mesa', 'ayto_mesa', 'ayto_mesa'], mayor: true, fijo: true },
    { rol: 'agente', rutina: ['canal_guarda', 'plaza11_agente', 'canal_guarda', 'ayto_puerta'] },
    { rol: 'capataz', rutina: ['empaq_jefe', 'empaq_jefe', 'huerto_capataz', 'plaza11_2'] },
    { rol: 'enfermera', rutina: ['clinica11_mostrador', 'clinica11_mostrador', 'clinica11_mostrador', 'clinica11_mostrador'], fijo: true },
    { rol: 'tendero', rutina: ['herr_mostrador', 'herr_mostrador', 'herr_mostrador', 'herr_mostrador'], fijo: true },
    { rol: 'viverista', rutina: ['vivero_mostrador', 'vivero_mostrador', 'vivero_mostrador', 'vivero_mostrador'], fijo: true },
    { rol: 'comerciante', rutina: ['mercado_puesto', 'mercado_puesto', 'mercado_puesto', 'casa11_6'], fijo: true },
    { rol: 'maestro', rutina: ['escuela_pizarra', 'escuela_pizarra', 'plaza11_3', 'casa11_3'], fijo: true },
    { rol: 'mentor', rutina: ['plaza11_banco', 'plaza11_banco', 'acogida_mesa', 'acogida_mesa'], mayor: true, fijo: true },
    { rol: 'ferroviario', rutina: ['estacion11', 'estacion11', 'estacion11', 'estacion11'], fijo: true },
    { rol: 'vecino', rutina: ['huerto_1', 'huerto_1', 'empaq_1', 'casa11_0'] },
    { rol: 'vecino', rutina: ['huerto_2', 'canal_1', 'huerto_2', 'casa11_1'] },
    { rol: 'vecino', rutina: ['empaq_2', 'empaq_2', 'mercado_2', 'casa11_2'], mayor: true },
    { rol: 'vecino', rutina: ['huerto_3', 'huerto_3', 'canal_2', 'casa11_4'] },
    { rol: 'vecino', rutina: ['escuela_1', 'huerto_4', 'plaza11_4', 'casa11_0'], joven: true },
    { rol: 'vecino', rutina: ['escuela_2', 'huerto_5', 'mercado_3', 'casa11_1'], joven: true },
    { rol: 'vecino', rutina: ['huerto_6', 'empaq_3', 'plaza11_5', 'casa11_2'], joven: true },
    { rol: 'vecino', rutina: ['escuela_3', 'huerto_7', 'canal_3', 'casa11_4'], joven: true },
    { rol: 'vecino', rutina: ['huerto_8', 'mercado_4', 'plaza11_6', 'casa11_5'], joven: true },
  ],
  trabajos: {
    cosechar: {
      nombre: 'Cosecha de naranjas', jefe: 'capataz', instr: 'Tres árboles. Pulsa E cuando la mano llegue a la fruta madura (zona verde).',
      golpes: 3, velocidad: 0.9, stat: 'agilidad', pago: 3,
      vineta: { fondo: 'd11/naranjo0', suelo: 'd11/suelo_huerto', capa: 'cosechar' }, hecho: 'Cajas de naranjas para la empaquetadora',
    },
    empaquetar: {
      nombre: 'Línea de empaquetado', jefe: 'capataz', instr: 'Las cajas pasan por la cinta: E cuando la caja esté delante.',
      golpes: 4, velocidad: 1.1, stat: 'ingenio', pago: 3,
      vineta: { fondo: 'd11/in_cinta', suelo: 'd11/in_suelo_barro', pared: 'd11/in_pared_adobe', capa: 'cosechar', espalda: true }, hecho: 'Cajas cerradas para el tren',
    },
    riego: {
      nombre: 'Turno de riego', jefe: 'agente', instr: 'Gira la rueda de la compuerta: E en la zona verde para no atascarla.',
      golpes: 3, velocidad: 0.8, stat: 'fuerza', pago: 2,
      vineta: { fondo: 'd11/compuerta', suelo: 'd11/suelo_huerto', capa: 'girar' }, hecho: 'Acequias llenas',
    },
  },
  tiendas: {
    herramientas: { nombre: 'Herramientas y semillas', rol: 'tendero', stock: { cuerda: [1, 2], cuchillo: [1, 1], cantimplora: [1, 2], trampa: [1, 2], pedernal: [0, 1], honda: [0, 1] }, compra: ['naranja'] },
    mercado: { nombre: 'Puesto de fruta', rol: 'comerciante', stock: { naranja: [6, 10], pan: [2, 4], agua: [3, 5], queso: [1, 2], galleta: [3, 5] }, compra: ['naranja'] },
    clinica11: { nombre: 'Enfermería del 11', rol: 'enfermera', stock: { venda: [3, 4], unguento: [1, 2], botiquin: [0, 1] }, compra: ['hierbas'] },
    vivero: { nombre: 'Vivero', rol: 'viverista', stock: { plantones: [2, 4], remedio: [1, 2], hierbas: [2, 3] } },
  },
  conflictos: [
    {
      id: 'agua', titulo: 'El reparto del agua', partes: { a: 'vecino', b: 'capataz', arbitro: 'alcalde' }, familiaJoven: true,
      intro: [
        'El guarda del agua ha cerrado con candado la compuerta de los huertos de abajo. Los naranjos de {a} llevan tres días sin riego y el agua sobra en los del capataz.',
        'Una cuota nueva del Capitolio: «primero los huertos de exportación». La acequia de {a} se ha quedado seca de un día para otro.',
      ],
      pistas: [
        { de: 'a', texto: 'Si no riego esta semana pierdo la cosecha y las cuotas me las cobran igual. Mira la compuerta: el candado es nuevo.' },
        { de: 'b', texto: 'Hay inspección de cuotas. Si los huertos de arriba no llegan, castigan a todo el distrito, no solo a mí.' },
        { de: 'arbitro', texto: 'Yo no cierro compuertas. Si alguien me trae una forma de cumplir sin dejar secarse medio distrito, la firmo.' },
      ],
      observar: [
        { uso: 'compuerta', texto: 'El candado es nuevo, con el sello del Capitolio. La acequia de arriba rebosa; la de abajo está agrietada. Hay agua para las dos si se turna.' },
      ],
      acciones: [
        { uso: 'compuerta', paso: 'compuerta_abierta', texto: 'Abrir la compuerta de abajo esta noche', noche: true, trabajo: 'riego', requiere: { pistas: 1 }, bloqueo: 'Primero entérate de qué pasa', hecho: 'Haces girar la rueda en la oscuridad. El agua baja con un rumor hacia los huertos de abajo.' },
      ],
      espera: {
        a: 'Cada día que pasa se caen más naranjas verdes.',
        b: 'Cuando pase la inspección, hablamos de turnos. Antes, no.',
        arbitro: 'Tráeme algo que pueda firmar.',
      },
      opciones: {
        A: {
          boton: 'Proponer turnos de riego', requisito: { pasos: ['compuerta_abierta'] }, bloqueo: 'Hay que demostrar que el agua llega a los dos lados',
          texto: 'Le cuentas al alcalde que esta noche el agua llegó abajo sin vaciar la acequia de arriba. Firma un reparto por turnos.',
          efectos: { vecinos: 2, autoridad: -1, a: 2, b: -1, flag: 'agua_turnos' },
          juicio: 'Abriste una compuerta sellada. No lo pondré por escrito, pero los turnos funcionan.',
        },
        B: {
          boton: 'Firmar el informe de cuotas', requisito: { pistas: 2 }, bloqueo: 'Te falta entender las dos partes',
          texto: 'Firmas como testigo el informe de cuotas: primero los huertos de exportación. A cambio, la familia de {a} recibe teselas de grano.',
          efectos: { autoridad: 2, vecinos: -1, a: -2, b: 1, papeletas: ['a', 3], flag: 'agua_cuota', monedas: 3 },
          juicio: 'Un informe en regla. Así se mantiene un distrito en pie.',
        },
      },
      plazo: 10,
      empeora: 'Los naranjos de {a} empiezan a dejar caer las hojas. El guarda pone un segundo candado.',
      fallo: { texto: 'Pasó la inspección. La compuerta sigue cerrada y el huerto de {a} se ha secado. Su familia pide teselas.', efectos: { vecinos: -1, a: -1, papeletas: ['a', 4], flag: 'agua_cuota' } },
    },
    {
      id: 'plaga', titulo: 'Plaga en los naranjos', partes: { a: 'vecino', b: 'capataz', arbitro: 'alcalde' }, familiaJoven: true,
      intro: [
        'Una mancha negra se extiende por las hojas del huerto de {a}. El capataz quiere quemarlo todo antes de que llegue la inspección.',
        'Han aparecido árboles enfermos en la fila de {a}. Si la plaga salta a los huertos de exportación, cierran el 11 entero.',
      ],
      pistas: [
        { de: 'a', texto: 'Mis abuelos plantaron esos árboles. En el vivero dicen que hay remedio, pero cuesta y no me lo fían.' },
        { de: 'b', texto: 'O se queman hoy o mañana arden los de todos. No tengo tiempo para ungüentos.' },
        { de: 'arbitro', texto: 'Necesito que la plaga esté controlada antes de la inspección. Cómo, me da igual.' },
      ],
      observar: [
        { uso: 'naranjo_enfermo', texto: 'Las manchas solo están en las hojas de abajo. El tronco está sano: con remedio a tiempo, el árbol aguanta.' },
      ],
      acciones: [
        { uso: 'naranjo_enfermo', paso: 'arboles_tratados', texto: 'Tratar los árboles con el remedio del vivero', requiere: { objeto: 'remedio' }, bloqueo: 'Necesitas remedio del vivero', hecho: 'Pintas troncos y hojas con el remedio del vivero. Huele a cobre y a vinagre.' },
      ],
      espera: {
        a: 'Si queman mis árboles, no me queda nada.',
        b: 'Fuego. Es lo único que funciona.',
        arbitro: '¿Controlada o no?',
      },
      opciones: {
        A: {
          boton: 'Los árboles están tratados', requisito: { pasos: ['arboles_tratados'] }, bloqueo: 'Antes hay que tratar los árboles',
          texto: 'Llevas al alcalde a ver las hojas nuevas: la mancha se ha parado. No se quema nada.',
          efectos: { vecinos: 2, a: 2, b: -1, flag: 'plaga_curada' },
          juicio: 'Me ahorraste una hoguera y una mala foto para el Capitolio. Bien.',
        },
        B: {
          boton: 'Apoyar la quema y replantar', requisito: { pistas: 2 }, bloqueo: 'Te falta entender las dos partes',
          texto: 'Apoyas al capataz: se queman los árboles enfermos y el vivero da plantones nuevos a {a}, que tardarán años en dar fruto.',
          efectos: { autoridad: 2, vecinos: -1, a: -2, b: 2, papeletas: ['a', 3], flag: 'plaga_quemada' },
          juicio: 'Una decisión dura y a tiempo. Así se protege un distrito.',
        },
      },
      plazo: 9,
      empeora: 'La mancha llega a la fila siguiente. El capataz ya ha traído las antorchas.',
      fallo: { texto: 'El capataz quemó el huerto de {a} sin esperar a nadie. Huele a humo dulce en todo el 11.', efectos: { vecinos: -1, a: -1, papeletas: ['a', 4], flag: 'plaga_quemada' } },
    },
  ],
  charla: {
    vecino: ['Aquí se canta para no pensar en las cuotas.', 'Una naranja que te comes es una naranja que no cuentan.', 'El tren de la fruta sale lleno y vuelve vacío.', '¿Vienes del 12? Allí no veis el sol, ¿no?', 'Si te pillan comiendo de los árboles, multa.'],
    agente: ['Circula. Las acequias no son para mirar.', 'La compuerta se abre cuando lo diga el reparto.'],
    capataz: ['Si quieres trabajar, coge una caja. Se paga por caja llena.', 'La empaquetadora no para hasta que sale el tren.'],
    maestro: ['Aprenden a injertar antes que a leer. Así nos lo piden.', 'Si quieres saber cómo funcionan las cosas aquí, pregunta a los árboles.'],
    ferroviario: ['El tren de la fruta sale a su hora, con o sin pasajeros.', 'Horario: mañana, mercancías; tarde, pasajeros con billete.'],
    mentor: ['Yo también salí de una urna como esa. Lo que te mantiene vivo ahí dentro es el agua, no la espada.', 'No te fíes del que comparte demasiado pronto.'],
    viverista: ['Cada plantón de esta mesa será un árbol dentro de cinco años, si nadie lo quema.'],
  },
  tablon: [
    'AVISO: La Cosecha del Distrito 11 se celebrará ante el Ayuntamiento. Asistencia obligatoria de 12 a 18 años.',
    'Se paga por caja llena en la empaquetadora. Pregunten al capataz.',
    'Turnos de riego: según el reparto del guarda. Prohibido manipular compuertas.',
    'Vivero: plantones y remedios para la mancha negra.',
  ],
  lugares: { acogida11: 'Casa de acogida', ayto11: 'Ayuntamiento', escuela11: 'Escuela', clinica11: 'Enfermería', herr11: 'Herramientas y semillas', vivero11: 'Vivero', empaq11: 'Empaquetadora', casa11b: 'Casa de la hamaca' },
};

export const DISTRITOS: Record<number, DefDistrito> = { 11: D11, 9: D09 };
/** Orden de la campaña después del 12. */
export const ORDEN = [12, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0];
export const siguienteDistrito = (n: number) => ORDEN[ORDEN.indexOf(n) + 1] ?? 0;
export const nombreDistrito = (n: number) => (n === 0 ? 'el Capitolio' : `el Distrito ${n}`);
export const hayDistrito = (n: number) => n in DISTRITOS;
