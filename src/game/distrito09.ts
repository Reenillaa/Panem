import type { DefDistrito } from './distritos';

export const D09: DefDistrito = {
  n: 9, nombre: 'Distrito 9', sector: 'Cereales', mapa: 'd09',
  telas: ['crema', 'mostaza', 'marron', 'oliva', 'tierra'],
  apellidos: ['Espiga', 'Trigal', 'Era', 'Centeno', 'Paja', 'Molinero', 'Almiar'],
  llegada: [
    'El andén termina donde empieza el trigo. Un vagón cerrado espera junto a los silos.',
    'En el Distrito 9, hasta el grano que se queda en el suelo aparece en un registro.',
  ],
  entrada: [25, 4, 'down'],
  poblacion: [
    { rol: 'alcalde', rutina: ['ayto_mesa', 'ayto_mesa', 'ayto_mesa', 'ayto_mesa'], fijo: true, mayor: true },
    { rol: 'capataz', rutina: ['silos_encargado', 'era', 'silos_encargado', 'plaza9'] },
    { rol: 'tendero', rutina: ['mercado_mesa', 'mercado_mesa', 'mercado_mesa', 'mercado_mesa'], fijo: true },
    { rol: 'panadero', rutina: ['molino_mesa', 'molino_mesa', 'molino_mesa', 'molino_mesa'], fijo: true },
    { rol: 'mentor', rutina: ['plaza9_banco', 'plaza9_banco', 'casa9_mesa', 'casa9_mesa'], fijo: true, mayor: true },
    { rol: 'ferroviario', rutina: ['estacion9', 'estacion9', 'estacion9', 'estacion9'], fijo: true },
    { rol: 'agente', rutina: ['plaza9', 'torre9', 'estacion9', 'torre9'] },
    { rol: 'vecino', rutina: ['campo9_1', 'campo9_1', 'mercado9', 'casa9_0'] },
    { rol: 'vecino', rutina: ['era', 'campo9_2', 'era', 'casa9_1'] },
    { rol: 'vecino', rutina: ['campo9_2', 'mercado9', 'plaza9', 'casa9_2'], mayor: true },
    { rol: 'vecino', rutina: ['casa9_0', 'era', 'plaza9_banco', 'casa9_0'], joven: true },
    { rol: 'vecino', rutina: ['campo9_1', 'mercado9', 'campo9_1', 'casa9_1'], joven: true },
    { rol: 'vecino', rutina: ['plaza9', 'campo9_2', 'mercado9', 'casa9_2'], joven: true },
  ],
  trabajos: {
    pesar: {
      nombre: 'Turno de báscula', jefe: 'capataz',
      instr: 'Pulsa E al nivelar la báscula. Pesa los cuatro sacos.',
      golpes: 4, velocidad: 0.9, stat: 'ingenio', pago: 3,
      vineta: { fondo: 'd11/in_sacos', suelo: 'd11/in_suelo_tablas', pared: 'd11/in_pared_tablas', capa: 'cosechar', espalda: true },
      hecho: 'Etiquetas y pesa el grano antes del embarque.',
    },
    moler: {
      nombre: 'Turno en el molino', jefe: 'panadero',
      instr: 'Pulsa E en el tramo verde para mantener regular la molienda.',
      golpes: 3, velocidad: 1.05, stat: 'fuerza', pago: 3,
      vineta: { fondo: 'd09/molino', suelo: 'd11/in_suelo_piedra', capa: 'girar' },
      hecho: 'Preparas harina para la cooperativa.',
    },
  },
  tiendas: {
    semillero: { nombre: 'Mercado de semillas', rol: 'tendero', stock: { plantones: [2, 4], cuerda: [1, 3], agua: [3, 5], galleta: [2, 4] }, compra: ['hierbas'] },
    molino: { nombre: 'Mostrador del molino', rol: 'panadero', stock: { pan: [3, 6], galleta: [2, 4], agua: [1, 3] } },
  },
  conflictos: [
    {
      id: 'peso_grano', titulo: 'El peso que falta', partes: { a: 'vecino', b: 'capataz', arbitro: 'alcalde' }, familiaJoven: true,
      intro: ['El silo marca seis sacos menos que el registro. Quieren descontárselos a {a}.', 'El vagón salió con el sello intacto, pero el parte de carga acusa a {a} de haber escondido grano.'],
      pistas: [
        { de: 'a', texto: 'Apunté lo que marcaba la báscula. Pesa un saco con el patrón y lo verás.' },
        { de: 'b', texto: 'Puedo corregir los pesos si alguien me trae una lectura de control antes de que salga el tren.' },
        { de: 'arbitro', texto: 'Puedo cerrar el parte hoy o dejar que lo compruebes. Si se retrasa, tendremos que dar explicaciones.' },
      ],
      observar: [{ uso: 'bascula9', texto: 'La aguja está desplazada incluso con la plataforma vacía.' }],
      acciones: [{ uso: 'bascula9', paso: 'peso_comprobado', texto: 'Pesar el saco patrón', trabajo: 'pesar', requiere: { pistas: 1 }, bloqueo: 'Primero habla con un implicado o mira la báscula', hecho: 'El saco patrón pesa menos de lo debido. Apuntas la desviación.' }],
      espera: { a: 'Que comprueben el peso. Eso es todo lo que pido.', b: 'El manifiesto de carga vence pronto.', arbitro: 'Tráeme una lectura que pueda firmar.' },
      opciones: {
        A: { boton: 'Corregir el manifiesto con la lectura', requisito: { pasos: ['peso_comprobado'] }, bloqueo: 'Comprueba el saco patrón', texto: 'La cooperativa corrige el recuento y devuelve a {a} el grano descontado.', efectos: { vecinos: 2, a: 2, flag: 'd09_peso_corregido' }, juicio: 'Una lectura clara vale más que diez partes firmados.' },
        B: { boton: 'Firmar el parte original', requisito: { pistas: 2 }, bloqueo: 'Escucha al menos dos pistas', texto: 'El tren sale a tiempo. El descuento queda asentado a nombre de {a}.', efectos: { autoridad: 2, vecinos: -1, a: -2, flag: 'd09_peso_sellado', monedas: 3 }, juicio: 'El parte se ha cerrado y el tren no ha esperado.' },
      },
      plazo: 10, empeora: 'El ferroviario precinta el primer vagón.',
      fallo: { texto: 'El parte salió con el tren. El descuento sigue en la cartilla de {a}.', efectos: { vecinos: -1, a: -1, flag: 'd09_peso_sellado' } },
    },
    {
      id: 'semilla_grano', titulo: 'La reserva de invierno', partes: { a: 'vecino', b: 'capataz', arbitro: 'alcalde' }, familiaJoven: true,
      intro: ['Una gotera moja parte de la reserva. {a} quiere separar la semilla sana antes de que la carguen.', 'Una cuota extraordinaria deja al distrito con menos semilla de la necesaria. Queda una reserva en el granero.'],
      pistas: [
        { de: 'a', texto: 'Si lo enviamos todo ahora, en primavera no habrá qué sembrar.' },
        { de: 'b', texto: 'El Capitolio ha pedido el vagón completo. El grano de consumo puede contarse aparte, pero necesito una separación clara.' },
        { de: 'arbitro', texto: 'Si puedes separar y etiquetar los sacos, presentaré dos lotes distintos.' },
      ],
      observar: [{ uso: 'reserva9', texto: 'Los sacos secos y húmedos están mezclados. Algunos llevan el sello de semilla de siembra.' }],
      acciones: [{ uso: 'reserva9', paso: 'lotes_separados', texto: 'Separar las semillas y pesar el resto', trabajo: 'pesar', requiere: { pistas: 1 }, bloqueo: 'Pide información sobre la reserva', hecho: 'Apartas la semilla seca en un lote etiquetado.' }],
      espera: { a: 'Todavía podemos salvar los sacos secos.', b: 'Me piden el manifiesto hoy.', arbitro: 'Un lote por separado todavía puede justificarse.' },
      opciones: {
        A: { boton: 'Reservar semilla para la siguiente siembra', requisito: { pasos: ['lotes_separados'] }, bloqueo: 'Separa primero los lotes', texto: 'Los sacos de semilla vuelven al granero y el vagón sale con el resto.', efectos: { vecinos: 2, a: 2, autoridad: -1, flag: 'd09_semilla_guardada' }, juicio: 'Ahora hay un lote para la siembra y uno para el tren.' },
        B: { boton: 'Cumplir el envío con la reserva', requisito: { pistas: 2 }, bloqueo: 'Escucha al menos dos pistas', texto: 'El vagón sale lleno. La cooperativa tendrá que comprar semilla para el próximo turno.', efectos: { autoridad: 2, vecinos: -1, a: -1, flag: 'd09_semilla_vendida', monedas: 3 }, juicio: 'El Capitolio recibe lo que pidió.' },
      },
      plazo: 9, empeora: 'Sellan la mayor parte del depósito. La reserva sigue accesible por la entrada sur.',
      fallo: { texto: 'El capataz envió la reserva. La cooperativa empieza una nueva lista de pedidos de semilla.', efectos: { vecinos: -1, a: -1, flag: 'd09_semilla_vendida' } },
    },
  ],
  charla: {
    vecino: ['Cuando hay viento parece que los campos se mueven juntos.', 'Los sacos de semilla llevan un cordel distinto.'],
    tendero: ['Lo importante no es el saco lleno de hoy, sino el que podrás sembrar mañana.'],
    ferroviario: ['La harina viaja por separado. Si se humedece, el vagón entero da problemas.'],
    mentor: ['Un refugio al abrigo del viento vale más que correr media noche.'],
  },
  tablon: ['Cosecha ante el Ayuntamiento. Esperen la convocatoria.', 'Turnos pagados de báscula y molino.', 'Los lotes para siembra deben registrarse por separado.'],
  lugares: { ayto9: 'Ayuntamiento', cooperativa9: 'Granero de la cooperativa', molino9: 'Molino', semillero9: 'Mercado de semillas', casa9: 'Casa de acogida' },
};
