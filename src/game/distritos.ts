// Datos de los distritos que siguen al 12 (orden fijo 11 → 10 → … → 1 → Capitolio).
// Cada distrito declara su gente (papeles y rutinas sobre los puntos de su mapa), sus trabajos
// (minijuegos de la fila 2 de su lámina), sus tiendas y las plantillas de conflicto que la semilla
// combina: dos partes enfrentadas, quien arbitra, pistas que se descubren hablando u observando,
// acciones sobre el mapa y dos salidas reales con efectos visibles. Sin DOM.
import type { ObjetoId, Stat } from './datos';
import type { Rol } from './estado';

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
  /** Lo que se puede coger a escondidas en el mapa (uso «uso:k»): de noche siempre, de día a veces. */
  hurto?: { uso: string; objeto: ObjetoId; texto: string; pillado: string; vacio: string };
  /** Textos al usar cosas del mapa sin más (uso → texto). */
  curiosidades?: Record<string, string>;
  /** Lo que se dice del andén mientras no hay tren. */
  anden: string;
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
  hurto: {
    uso: 'fruta', objeto: 'naranja', texto: 'Coges una naranja sin que te vean ({n}).',
    pillado: '«¡Eh! ¡Eso tiene dueño!» Un guarda apunta tu cara. Mejor de noche.', vacio: 'Aquí ya no queda fruta al alcance.',
  },
  curiosidades: { cesta: 'Cestas apiladas, cada una con su número de huerto.' },
  anden: 'El andén de la fruta. Sin edición ganada, ningún tren te saca de aquí.',
  lugares: { acogida11: 'Casa de acogida', ayto11: 'Ayuntamiento', escuela11: 'Escuela', clinica11: 'Enfermería', herr11: 'Herramientas y semillas', vivero11: 'Vivero', empaq11: 'Empaquetadora', casa11b: 'Casa de la hamaca' },
};

// =================================================================================================
// DISTRITO 10 · GANADERÍA (lámina D10-ganaderia.png)
// =================================================================================================
const D10: DefDistrito = {
  n: 10, nombre: 'Distrito 10', sector: 'Ganadería', mapa: 'd10',
  telas: ['oliva', 'marron', 'crema', 'mostaza', 'tierra', 'gris'],
  apellidos: ['Vaquero', 'Cencerro', 'Majada', 'Redil', 'Cordero', 'Pradera', 'Hierro', 'Becerro', 'Esquila', 'Tasajo', 'Cuajo', 'Morueco'],
  llegada: [
    'El tren frena junto a un pasto amarillo lleno de vacas. Huele a heno, a estiércol y a leche agria.',
    'Esto es el Distrito 10. Aquí cada res lleva un hierro, y cada pastor, una cuota.',
  ],
  entrada: [55, 4, 'down'],          // en el andén (punto «entrada» de src/game/d10.json)
  poblacion: [
    { rol: 'alcalde', rutina: ['ayto_mesa', 'ayto_mesa', 'ayto_mesa', 'ayto_mesa'], mayor: true, fijo: true },
    { rol: 'agente', rutina: ['puerta_guarda', 'plaza10_agente', 'puerta_guarda', 'ayto_puerta'] },
    { rol: 'capataz', rutina: ['establo_jefe', 'establo_jefe', 'corral_capataz', 'plaza10_2'] },
    { rol: 'veterinario', rutina: ['vet_mostrador', 'vet_mostrador', 'vet_mostrador', 'vet_mostrador'], fijo: true },
    { rol: 'tendero', rutina: ['piensos_mostrador', 'piensos_mostrador', 'piensos_mostrador', 'piensos_mostrador'], fijo: true },
    { rol: 'comerciante', rutina: ['mercado_puesto', 'mercado_puesto', 'mercado_puesto', 'casa10_6'], fijo: true },
    { rol: 'pastor', rutina: ['esquileo_jefe', 'esquileo_jefe', 'pasto_3', 'casa10_5'] },
    { rol: 'mentor', rutina: ['picadero_mentor', 'picadero_mentor', 'acogida_mesa', 'acogida_mesa'], mayor: true, fijo: true },
    { rol: 'ferroviario', rutina: ['estacion10', 'estacion10', 'estacion10', 'estacion10'], fijo: true },
    { rol: 'vecino', rutina: ['pasto_1', 'pasto_1', 'establo_1', 'casa10_0'] },
    { rol: 'vecino', rutina: ['corral_1', 'pasto_2', 'corral_1', 'casa10_1'] },
    { rol: 'vecino', rutina: ['establo_2', 'establo_2', 'mercado_2', 'casa10_2'], mayor: true },
    { rol: 'vecino', rutina: ['corral_2', 'corral_2', 'plaza10_3', 'casa10_3'] },
    { rol: 'vecino', rutina: ['esquileo_1', 'corral_3', 'plaza10_4', 'casa10_0'], joven: true },
    { rol: 'vecino', rutina: ['picadero_2', 'pasto_2', 'mercado_3', 'casa10_1'], joven: true },
    { rol: 'vecino', rutina: ['establo_3', 'esquileo_2', 'plaza10_5', 'casa10_2'], joven: true },
    { rol: 'vecino', rutina: ['picadero_1', 'corral_3', 'muro_1', 'casa10_3'], joven: true },
    { rol: 'vecino', rutina: ['pasto_3', 'mercado_4', 'plaza10_6', 'casa10_4'], joven: true },
  ],
  trabajos: {
    forraje: {
      nombre: 'Echar forraje', jefe: 'capataz', instr: 'Tres horcadas al pesebre: pulsa E cuando la horca esté en la zona verde.',
      golpes: 3, velocidad: 0.9, stat: 'fuerza', pago: 3,
      vineta: { fondo: 'd10/in_pesebre', suelo: 'd10/in_suelo_paja', pared: 'd10/in_pared_tablas', capa: 'horca' }, hecho: 'Pesebres llenos de heno',
    },
    esquileo: {
      nombre: 'Granero de lana', jefe: 'pastor', instr: 'Lleva los vellones a la mesa: E cuando estés delante del pastor.',
      golpes: 4, velocidad: 1.0, stat: 'agilidad', pago: 3,
      vineta: { fondo: 'd10/in_mesa_esquileo', suelo: 'd10/in_suelo_paja', pared: 'd10/in_pared_tablas', capa: 'lana' }, hecho: 'Sacos de lana prensada para el tren',
    },
  },
  tiendas: {
    queseria: { nombre: 'Quesería', rol: 'comerciante', stock: { queso: [4, 6], leche: [3, 5], pan: [2, 3], agua: [2, 4], galleta: [2, 4] }, compra: ['leche'] },
    piensos: { nombre: 'Almacén de piensos', rol: 'tendero', stock: { cuerda: [1, 2], cuchillo: [1, 1], cantimplora: [1, 2], trampa: [1, 2], pedernal: [0, 1], honda: [0, 1] }, compra: ['queso'] },
    veterinario: { nombre: 'Veterinario', rol: 'veterinario', stock: { medicina: [1, 2], venda: [2, 3], unguento: [1, 2], botiquin: [0, 1] }, compra: ['hierbas'] },
  },
  conflictos: [
    {
      id: 'fiebre', titulo: 'Fiebre en el rebaño', partes: { a: 'vecino', b: 'capataz', arbitro: 'alcalde' }, familiaJoven: true,
      intro: [
        'Una de las vacas de {a} tose en el corral. El capataz quiere sacrificar el rebaño entero antes de que llegue la inspección del Capitolio.',
        'Corre la voz de fiebre en el corral de {a}. Si la inspección la encuentra, sacrifican todas las reses del 10; el capataz prefiere perder un rebaño que todos.',
      ],
      pistas: [
        { de: 'a', texto: 'Solo tose una. El veterinario dice que con aislarla y medicina basta, pero la medicina cuesta lo que no tengo.' },
        { de: 'b', texto: 'Si la inspección encuentra fiebre, aquí no queda ni un ternero. Un rebaño menos es un mal menor.' },
        { de: 'arbitro', texto: 'Tráeme una vaca curada o una orden de sacrificio firmada. Lo que llegue antes.' },
      ],
      observar: [
        { uso: 'vaca_enferma', texto: 'La vaca tose, pero tiene los ojos limpios y las demás comen bien. No parece la fiebre del Capitolio: es un catarro de establo.' },
      ],
      acciones: [
        { uso: 'vaca_enferma', paso: 'vaca_tratada', texto: 'Aislarla y darle la medicina del veterinario', requiere: { objeto: 'medicina' }, bloqueo: 'Necesitas medicina del veterinario', hecho: 'Llevas la vaca a un rincón del corral y le das la medicina. Al rato bebe del abrevadero como las demás.' },
      ],
      espera: {
        a: 'Cada vez que pasa el capataz cuento mis vacas.',
        b: 'La inspección no espera. Yo tampoco.',
        arbitro: '¿Curada o firmada?',
      },
      opciones: {
        A: {
          boton: 'La vaca está curada', requisito: { pasos: ['vaca_tratada'] }, bloqueo: 'Antes hay que tratar a la vaca',
          texto: 'Llevas al alcalde al corral: la vaca ya no tose y come con las demás. No se sacrifica nada.',
          efectos: { vecinos: 2, a: 2, b: -1, flag: 'fiebre_curada', quitar: 'medicina' },
          juicio: 'Me ahorraste una matanza y una mala cifra para el Capitolio. Bien.',
        },
        B: {
          boton: 'Firmar la orden de sacrificio', requisito: { pistas: 2 }, bloqueo: 'Te falta entender las dos partes',
          texto: 'Firmas como testigo la orden del capataz: se sacrifica el rebaño de {a} y su familia recibe teselas de carne.',
          efectos: { autoridad: 2, vecinos: -1, a: -2, b: 2, papeletas: ['a', 3], flag: 'fiebre_sacrificio', monedas: 3 },
          juicio: 'Una decisión dura y a tiempo. Así se mantiene en pie un distrito.',
        },
      },
      plazo: 9,
      empeora: 'Otra vaca del corral de {a} empieza a toser. El capataz ya ha pedido los cuchillos.',
      fallo: { texto: 'El capataz no esperó: el corral de {a} está vacío y huele a cal. Su familia pide teselas.', efectos: { vecinos: -1, a: -1, papeletas: ['a', 4], flag: 'fiebre_sacrificio' } },
    },
    {
      id: 'pasto', titulo: 'El prado comunal', partes: { a: 'vecino', b: 'capataz', arbitro: 'alcalde' }, familiaJoven: true,
      intro: [
        'Han levantado una valla nueva en medio del pasto: «Propiedad del Capitolio». El rebaño de {a} se ha quedado sin el prado de arriba, el único con hierba.',
        'El capataz ha cercado el prado comunal para las reses de exportación. Las vacas de {a} se comen la paja del establo y la de su propio colchón.',
      ],
      pistas: [
        { de: 'a', texto: 'Ese prado fue de todos desde que mi abuelo era niño. Tiene que estar escrito en algún sitio.' },
        { de: 'b', texto: 'Órdenes: más reses de exportación, más pasto. Si no cumplimos la cuota, nos la cobran a todos.' },
        { de: 'arbitro', texto: 'Si el prado es comunal, la valla sobra; si no, se queda. Papeles, no lágrimas.' },
      ],
      observar: [
        { uso: 'cartel_pasto', texto: 'El cartel es nuevo y la malla, también. Pero los postes viejos del lindero siguen ahí, con la marca del concejo grabada a navaja.' },
      ],
      acciones: [
        { uso: 'archivo', paso: 'escritura', texto: 'Buscar en el archivo la escritura del prado', requiere: { pistas: 2 }, bloqueo: 'No sabes qué buscar', hecho: 'Entre legajos polvorientos aparece: «Prado de arriba, de uso comunal para siempre». Lleva el sello del concejo.' },
      ],
      espera: {
        a: 'Mis vacas miran la valla como si entendieran.',
        b: 'La valla se queda hasta que alguien me enseñe un papel.',
        arbitro: 'Papeles.',
      },
      opciones: {
        A: {
          boton: 'Presentar la escritura del prado', requisito: { pasos: ['escritura'] }, bloqueo: 'Hace falta un papel que lo pruebe',
          texto: 'El alcalde lee la escritura dos veces y suspira. La valla del Capitolio se quita esta misma tarde.',
          efectos: { vecinos: 2, autoridad: -1, a: 2, b: -1, flag: 'pasto_comun' },
          juicio: 'Me has hecho quitar una valla del Capitolio con un papel de mi propio archivo. Bien jugado.',
        },
        B: {
          boton: 'Aceptar la valla a cambio de forraje', requisito: { pistas: 2 }, bloqueo: 'Te falta entender las dos partes',
          texto: 'Pactas con el capataz: la valla se queda y la familia de {a} recibe forraje del almacén… y teselas para pagarlo.',
          efectos: { autoridad: 2, vecinos: -1, a: -2, b: 1, papeletas: ['a', 3], flag: 'pasto_cercado', monedas: 3 },
          juicio: 'Un acuerdo razonable. La cuota se cumple y nadie pasa hambre. Hoy.',
        },
      },
      plazo: 10,
      empeora: 'Una vaca de {a} se ha herido intentando saltar la valla. El capataz ha puesto alambre de espino.',
      fallo: { texto: 'La valla se quedó y el rebaño de {a} se vendió a precio de saldo. Su familia pide teselas.', efectos: { vecinos: -1, a: -1, papeletas: ['a', 4], flag: 'pasto_cercado' } },
    },
  ],
  charla: {
    vecino: ['Aquí se madruga más que las vacas.', 'La leche buena se va en el tren; nos quedamos el suero.', 'Cada res lleva un hierro con un número. Nosotros también, aunque no se vea.', '¿Del 12? Allí coméis carbón, ¿no?', 'Si te pillan ordeñando a escondidas, multa.'],
    agente: ['Circula. Los corrales no son para mirar.', 'Nadie sale por la cancela sin permiso.'],
    capataz: ['¿Sabes usar una horca? Se paga por pesebre lleno.', 'Las vacas comen a su hora. Tú también, si trabajas.'],
    veterinario: ['Curo vacas, ovejas y algún pastor despistado.', 'Si una res tose, avisa antes de que avise el capataz.'],
    pastor: ['Un vellón bien esquilado vale más que un mal día de trabajo.', 'La lana pesa más de lo que parece. Como todo aquí.'],
    ferroviario: ['El tren de la carne sale a su hora, con o sin pasajeros.', 'Horario: mañana, ganado; tarde, pasajeros con billete.'],
    mentor: ['En el picadero se aprende a caer. Eso salva más vidas que saber pelear.', 'Si te toca la urna, no corras hacia lo brillante.'],
  },
  tablon: [
    'AVISO: La Cosecha del Distrito 10 se celebrará ante el Ayuntamiento. Asistencia obligatoria de 12 a 18 años.',
    'Se paga por pesebre lleno en el establo. Pregunten al capataz.',
    'Inspección sanitaria del Capitolio esta semana. Toda res que tosa, al veterinario.',
    'Granero de lana: se buscan brazos para la esquila.',
  ],
  hurto: {
    uso: 'vaca', objeto: 'leche', texto: 'Ordeñas un poco en la cantimplora sin que nadie mire ({n}).',
    pillado: '«¡Esa vaca es de la cuota!» Un pastor te echa a gritos. Mejor de noche.', vacio: 'Esta vaca ya no da más por hoy.',
  },
  curiosidades: {
    heno: 'Pacas de heno con el sello del Capitolio. Cada una, contada.',
    diana: 'Dianas de paja con flechas clavadas. «Para espantar lobos», dicen. Nadie se lo cree.',
    saltos: 'Vallas de saltos para los potros… y para los chicos que se preparan «por si acaso».',
    comedero: 'Un comedero de heno. Las vacas te miran como si les debieras algo.',
    estandarte: 'Un estandarte azul con la cabeza del toro dorada: el emblema del 10.',
    mesa_vaca: 'Una vaca en la camilla, tan tranquila como si la consulta fuera suya.',
    cartel_cuarentena: 'CUARENTENA, por orden del Capitolio. El corral huele a cal viva.',
    cartel_pasto: 'PROPIEDAD DEL CAPITOLIO. Prohibido el paso de reses no autorizadas.',
    archivo: 'Legajos, actas y escrituras del concejo. Huele a polvo y a cera.',
  },
  anden: 'El andén del ganado. Sin edición ganada, ningún tren te saca de aquí.',
  lugares: { acogida10: 'Casa de acogida', ayto10: 'Ayuntamiento', vet10: 'Veterinario', piensos10: 'Almacén de piensos', establo10: 'Establo', esquileo10: 'Granero de lana', picadero10: 'Picadero', casa10b: 'Casa del quesero' },
};

// =================================================================================================
// DISTRITO 9 · CEREALES (lámina D09-cereales.png)
// =================================================================================================
const D9: DefDistrito = {
  n: 9, nombre: 'Distrito 9', sector: 'Cereales', mapa: 'd9',
  telas: ['mostaza', 'crema', 'marron', 'verde', 'tierra', 'oliva'],
  apellidos: ['Espiga', 'Trigal', 'Centeno', 'Gavilla', 'Era', 'Molinar', 'Cebada', 'Hornero', 'Granero', 'Surco', 'Avena', 'Tahona'],
  llegada: [
    'El tren frena entre trigales dorados que se mueven con el viento como un mar. Huele a paja y a pan recién hecho.',
    'Esto es el Distrito 9. Aquí se pesa cada saco, y cada familia, por lo que entrega.',
  ],
  entrada: [55, 4, 'down'],          // en el andén (punto «entrada» de src/game/d9.json)
  poblacion: [
    { rol: 'alcalde', rutina: ['ayto_mesa', 'ayto_mesa', 'ayto_mesa', 'ayto_mesa'], mayor: true, fijo: true },
    { rol: 'agente', rutina: ['ayto_puerta', 'plaza9_agente', 'silo_1', 'ayto_puerta'] },
    { rol: 'capataz', rutina: ['campo_capataz', 'campo_capataz', 'silo_2', 'plaza9_2'] },
    { rol: 'molinero', rutina: ['granero_jefe', 'granero_jefe', 'molino_jefe', 'casa9_5'] },
    { rol: 'contable', rutina: ['coop_mesa', 'coop_mesa', 'coop_mesa', 'coop_mesa'], fijo: true },
    { rol: 'tendero', rutina: ['semillas_mostrador', 'semillas_mostrador', 'semillas_mostrador', 'semillas_mostrador'], fijo: true },
    { rol: 'panadero', rutina: ['pan_mostrador', 'pan_mostrador', 'pan_mostrador', 'pan_mostrador'], fijo: true },
    { rol: 'comerciante', rutina: ['mercado_puesto', 'mercado_puesto', 'mercado_puesto', 'casa9_6'], fijo: true },
    { rol: 'mentor', rutina: ['acogida_mesa', 'plaza9_4', 'acogida_mesa', 'acogida_mesa'], mayor: true, fijo: true },
    { rol: 'ferroviario', rutina: ['estacion9', 'estacion9', 'estacion9', 'estacion9'], fijo: true },
    { rol: 'vecino', rutina: ['siega_1', 'siega_1', 'granero_1', 'casa9_0'] },
    { rol: 'vecino', rutina: ['campo_1', 'siega_2', 'pozo_1', 'casa9_1'] },
    { rol: 'vecino', rutina: ['molino_1', 'molino_1', 'mercado_2', 'casa9_2'], mayor: true },
    { rol: 'vecino', rutina: ['silo_1', 'campo_2', 'plaza9_3', 'casa9_3'] },
    { rol: 'vecino', rutina: ['siega_3', 'granero_2', 'plaza9_5', 'casa9_0'], joven: true },
    { rol: 'vecino', rutina: ['girasol_1', 'campo_3', 'mercado_3', 'casa9_1'], joven: true },
    { rol: 'vecino', rutina: ['granero_3', 'molino_2', 'plaza9_6', 'casa9_2'], joven: true },
    { rol: 'vecino', rutina: ['campo_4', 'siega_2', 'pan_fuera', 'casa9_3'], joven: true },
    { rol: 'vecino', rutina: ['campo_3', 'granero_1', 'plaza9_4', 'casa9_4'], joven: true },
  ],
  trabajos: {
    siega: {
      nombre: 'Siega', jefe: 'capataz', instr: 'Cuatro golpes de hoz: pulsa E cuando la hoja pase por la zona verde.',
      golpes: 4, velocidad: 1.0, stat: 'agilidad', pago: 3,
      vineta: { fondo: 'd9/in_trigo', suelo: 'd9/in_suelo_rastrojo', capa: 'hoz' }, hecho: 'Gavillas atadas en el rastrojo',
    },
    trilla: {
      nombre: 'Trilla', jefe: 'molinero', instr: 'Echa las gavillas a la trilladora: tres horcadas a tiempo.',
      golpes: 3, velocidad: 0.9, stat: 'fuerza', pago: 3,
      vineta: { fondo: 'd9/in_trilladora', suelo: 'd9/in_suelo_paja', pared: 'd9/in_pared_tablas', capa: 'horca' }, hecho: 'Grano limpio en los sacos de la cooperativa',
    },
  },
  tiendas: {
    pan: { nombre: 'Pan y Cereales', rol: 'panadero', stock: { pan: [4, 6], pan_nuez: [1, 2], galleta: [2, 4], agua: [2, 4] }, compra: ['grano'] },
    semillas: { nombre: 'Semillas', rol: 'tendero', stock: { cuerda: [1, 2], cuchillo: [1, 1], cantimplora: [1, 2], trampa: [1, 2], pedernal: [0, 1], hierbas: [1, 2] }, compra: ['grano', 'hierbas'] },
    mercado: { nombre: 'Mercado de Semillas', rol: 'comerciante', stock: { grano: [3, 5], galleta: [2, 3], bayas: [1, 3], agua: [2, 3] }, compra: ['queso', 'leche', 'naranja'] },
  },
  conflictos: [
    {
      id: 'silo', titulo: 'La báscula del silo', partes: { a: 'vecino', b: 'capataz', arbitro: 'alcalde' }, familiaJoven: true,
      intro: [
        '{a} entregó su cuota de trigo y la báscula de la cooperativa dice que faltan veinte kilos. El capataz le acusa de quedarse grano.',
        'La cooperativa ha anotado a {a} como deudor: su trigo «pesa menos» que lo que declaró. O paga la diferencia, o pierde la ración.',
      ],
      pistas: [
        { de: 'a', texto: 'Pesé mis sacos en casa con la romana de mi padre. Iban completos. Algo pasa con esa báscula.' },
        { de: 'b', texto: 'La báscula no miente. Si falta grano, alguien se lo ha comido. La cuota se paga entera o se paga en teselas.' },
        { de: 'arbitro', texto: 'Tráeme pruebas de que la báscula está mal, o que {a} pague lo que falta. No hay más.' },
      ],
      observar: [
        { uso: 'silos', texto: 'En las compuertas del silo hay sacos «de la cuota» con el mismo peso escrito… y al levantarlos todos pesan un poco menos de lo que dicen.' },
      ],
      acciones: [
        { uso: 'bascula', paso: 'bascula_trucada', texto: 'Comprobar la báscula con una pesa sellada', requiere: { pistas: 2 }, bloqueo: 'No sabes qué buscar', hecho: 'Pones encima una pesa sellada de cinco kilos: la aguja marca cuatro y medio. Debajo del platillo hay una cuña de plomo.' },
      ],
      espera: {
        a: 'Mi familia come de esa ración. Veinte kilos son un mes.',
        b: 'Las cuentas de la cooperativa cuadran. Las de {a}, no.',
        arbitro: '¿Pruebas o pago?',
      },
      opciones: {
        A: {
          boton: 'Enseñar la cuña de la báscula', requisito: { pasos: ['bascula_trucada'] }, bloqueo: 'Hace falta una prueba',
          texto: 'El alcalde mira la cuña de plomo y luego al capataz. Los sacos «perdidos» se reparten en la plaza y la báscula queda precintada.',
          efectos: { vecinos: 2, autoridad: -1, a: 2, b: -1, flag: 'silo_bascula' },
          juicio: 'Una cuña de plomo en mi propia cooperativa. No me gusta saberlo, pero mejor saberlo.',
        },
        B: {
          boton: 'Que {a} pague lo que falta', requisito: { pistas: 2 }, bloqueo: 'Te falta entender las dos partes',
          texto: 'La familia de {a} paga la diferencia en teselas: tres papeletas más con su nombre en la urna. En la puerta del silo cuelgan el aviso de deudor.',
          efectos: { autoridad: 2, vecinos: -1, a: -2, b: 2, papeletas: ['a', 3], flag: 'silo_multa', monedas: 3 },
          juicio: 'La cuota es la cuota. El distrito entero come gracias a que nadie se queda nada.',
        },
      },
      plazo: 9,
      empeora: 'El capataz ha clavado un aviso en la puerta del silo: «{a}, deudor de la cooperativa».',
      fallo: { texto: 'Nadie probó nada: {a} pagó en teselas y su nombre sigue en el aviso del silo.', efectos: { vecinos: -1, a: -1, papeletas: ['a', 4], flag: 'silo_multa' } },
    },
    {
      id: 'roya', titulo: 'Roya en el trigal', partes: { a: 'vecino', b: 'capataz', arbitro: 'alcalde' }, familiaJoven: true,
      intro: [
        'Han salido manchas naranjas en la parcela de {a}, junto al camino. El capataz quiere quemarla entera antes de que la roya salte al resto del trigal.',
        'Roya en los surcos de {a}. El capataz ya ha traído las antorchas: «o arde una parcela o arde la cosecha del distrito».',
      ],
      pistas: [
        { de: 'a', texto: 'Solo es la orilla, cinco surcos. Si se siega a tiempo y se aparta lo segado, el resto se salva. Es todo el pan de mi casa.' },
        { de: 'b', texto: 'La roya vuela con el viento. Si llega al trigal del Capitolio, nos quedamos todos sin cosecha. Fuego y en paz.' },
        { de: 'arbitro', texto: 'Si alguien siega lo enfermo hoy, no hace falta quemar. Si no, que arda.' },
      ],
      observar: [
        { uso: 'trigo_roya', texto: 'Las manchas naranjas solo están en los cinco surcos de la orilla. Más adentro, las espigas están sanas y doradas.' },
      ],
      acciones: [
        { uso: 'trigo_roya', paso: 'roya_segada', texto: 'Segar los surcos enfermos con la hoz', requiere: { pistas: 2 }, bloqueo: 'Antes habla con las dos partes', trabajo: 'siega', hecho: 'Siegas los surcos con manchas y los apartas lejos del resto. El trigal sano sigue en pie.' },
      ],
      espera: {
        a: 'Cada vez que sopla el viento miro la parcela.',
        b: 'Las antorchas están listas. Solo falta la orden.',
        arbitro: '¿Segado o quemado?',
      },
      opciones: {
        A: {
          boton: 'Lo enfermo ya está segado', requisito: { pasos: ['roya_segada'] }, bloqueo: 'Antes hay que segar los surcos enfermos',
          texto: 'El alcalde camina por la orilla segada y arranca una espiga sana. No se quema nada.',
          efectos: { vecinos: 2, a: 2, b: -1, flag: 'roya_segada' },
          juicio: 'Una hoz a tiempo me ahorra un incendio y una mala cosecha. Bien hecho.',
        },
        B: {
          boton: 'Quemar la parcela', requisito: { pistas: 2 }, bloqueo: 'Te falta entender las dos partes',
          texto: 'Das la orden: la parcela de {a} arde entera. Su familia recibe teselas de grano para pasar el invierno.',
          efectos: { autoridad: 2, vecinos: -1, a: -2, b: 2, papeletas: ['a', 3], flag: 'roya_quemada', monedas: 3 },
          juicio: 'Duro, pero seguro. El trigal del distrito está a salvo.',
        },
      },
      plazo: 10,
      empeora: 'El viento ha soplado toda la noche: hay manchas naranjas en un surco más de {a}.',
      fallo: { texto: 'El capataz no esperó: la parcela de {a} es un cuadrado negro que todavía humea.', efectos: { vecinos: -1, a: -1, papeletas: ['a', 4], flag: 'roya_quemada' } },
    },
  ],
  charla: {
    vecino: ['Aquí se siega de sol a sol, y el pan se come de domingo a domingo.', 'El trigo bueno se va en el tren; nos quedamos el salvado.', 'Cada saco lleva un número, igual que cada familia.', '¿Del 12? Allí el pan es negro de carbón, ¿no?', 'Si te pillan espigando, multa. Si no te pillan, cena.'],
    agente: ['Circula. Los trigales no son para pasear.', 'El grano de los silos es del Capitolio hasta el último grano.'],
    capataz: ['¿Sabes usar una hoz? Se paga por gavilla atada.', 'Una espiga en el suelo es una espiga que falta en la cuota.'],
    molinero: ['La trilladora no espera. Si sabes manejar la horca, hay trabajo.', 'La harina buena sale del molino de noche; la que queda, de día.'],
    contable: ['Cada saco se pesa dos veces: al entrar y al salir. Las cuentas no mienten… casi nunca.', 'Si vienes a quejarte de la báscula, ponte a la cola.'],
    panadero: ['Pan de trigo del 9. El del Capitolio es más blanco, pero este alimenta.', 'Si traes grano, te lo cambio por pan.'],
    tendero: ['Semillas certificadas: lo que se siembra aquí lo decide el Capitolio.', 'Cuerda, cuchillo y cantimplora. Lo que necesita cualquiera que sale al campo.'],
    ferroviario: ['El tren del grano sale lleno y vuelve vacío. Como siempre.', 'Horario: mañana, sacos; tarde, pasajeros con billete.'],
    mentor: ['En el trigal se aprende a esconderse: agáchate y eres una espiga más.', 'Si te toca la urna, no corras hacia lo brillante.'],
  },
  tablon: [
    'AVISO: La Cosecha del Distrito 9 se celebrará ante el Salón Cívico. Asistencia obligatoria de 12 a 18 años.',
    'Se paga por gavilla atada en el trigal central. Pregunten al capataz.',
    'Cooperativa de Granos: toda entrega se pesa en la báscula oficial. Las reclamaciones, por escrito.',
    'Trilla en el granero rojo: se buscan brazos. Pregunten al molinero.',
  ],
  hurto: {
    uso: 'gavilla', objeto: 'grano', texto: 'Desgranas unas espigas en el bolsillo sin que nadie mire ({n}).',
    pillado: '«¡Ese trigo es de la cuota!» El capataz te ve desde el camino. Mejor de noche.', vacio: 'De esta gavilla ya no sacas más hoy.',
  },
  curiosidades: {
    silos: 'Silos de chapa llenos hasta arriba. Una placa con la espiga y un candado en cada compuerta.',
    bascula: 'La báscula oficial de la cooperativa, con su sello del Capitolio.',
    espantapajaros: 'Un espantapájaros con sombrero de paja. Los cuervos del 9 ya no le tienen ningún respeto.',
    girasoles: 'Girasoles altos que miran al sol. Sus pipas no cuentan para la cuota.',
    monumento: 'Una espiga de bronce dorado: «Al Distrito 9, que da de comer a Panem».',
    trilladora: 'La trilladora, con el tambor lleno de paja. Huele a grano caliente.',
    muela: 'La muela de piedra del molino gira despacio. Todo queda blanco de harina.',
    sacos_reparto: 'Los sacos «perdidos» de la cooperativa, repartidos por familias.',
    cartel_deudor: 'AVISO: deudor de la cooperativa. El nombre está escrito en rojo.',
    trigo_quemado: 'Un cuadrado negro en el trigal. Todavía huele a humo.',
    trigo_segado: 'Los surcos enfermos, segados y apartados. El resto del trigal sigue dorado.',
    heno: 'Pacas de paja para el invierno, contadas y selladas.',
    carro: 'Un carro de mano cargado de grano. La rueda chirría.',
  },
  anden: 'El andén del grano. Sin edición ganada, ningún tren te saca de aquí.',
  lugares: { acogida9: 'Casa de acogida', ayto9: 'Salón Cívico', coop9: 'Cooperativa de Granos', pan9: 'Pan y Cereales', semillas9: 'Semillas', granero9: 'Granero', molino9: 'Molino', casa9b: 'Casa de la familia Espiga' },
};

export const DISTRITOS: Record<number, DefDistrito> = { 11: D11, 10: D10, 9: D9 };
/** Orden de la campaña después del 12. */
export const ORDEN = [12, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0];
export const siguienteDistrito = (n: number) => ORDEN[ORDEN.indexOf(n) + 1] ?? 0;
export const nombreDistrito = (n: number) => (n === 0 ? 'el Capitolio' : `el Distrito ${n}`);
export const hayDistrito = (n: number) => n in DISTRITOS;
