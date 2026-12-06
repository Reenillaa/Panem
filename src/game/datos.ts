// Datos fijos del capítulo 1: objetos, nombres, distritos y patrocinadores.
// Todo lo que varía entre partidas sale de la semilla (ver poblacion.ts y conflicto.ts).

export type ObjetoId =
  | 'pan' | 'pan_nuez' | 'galleta' | 'queso' | 'bayas' | 'agua' | 'conejo'
  | 'venda' | 'unguento' | 'medicina' | 'hierbas'
  | 'pico' | 'lampara' | 'cuerda' | 'cuchillo' | 'trampa' | 'pedernal' | 'cantimplora' | 'botiquin' | 'honda'
  | 'reloj' | 'salvoconducto' | 'llave_aguja' | 'ficha'
  | 'naranja' | 'plantones' | 'remedio' | 'billete' | 'leche' | 'grano';

export interface ObjetoDef {
  nombre: string;
  /** Para qué sirve: se muestra en la tienda y en el inventario. */
  uso: string;
  precio: number;
  comida?: number; bebida?: number; cura?: number; energia?: number;
  arma?: number;
}

export const OBJETOS: Record<ObjetoId, ObjetoDef> = {
  pan: { nombre: 'Pan de carbón', uso: 'Quita hambre (+30).', precio: 2, comida: 30 },
  pan_nuez: { nombre: 'Pan de nuez', uso: 'Quita mucha hambre (+50) y da algo de energía.', precio: 4, comida: 50, energia: 10 },
  galleta: { nombre: 'Galleta dura', uso: 'Aguanta semanas. Quita hambre (+15).', precio: 1, comida: 15 },
  queso: { nombre: 'Queso de cabra', uso: 'Quita hambre (+35). Se vende bien en el Hob.', precio: 3, comida: 35 },
  bayas: { nombre: 'Bayas', uso: 'Quitan algo de hambre (+10) y sed (+5).', precio: 1, comida: 10, bebida: 5 },
  agua: { nombre: 'Agua hervida', uso: 'Quita sed (+40).', precio: 1, bebida: 40 },
  conejo: { nombre: 'Conejo', uso: 'Pieza de caza. Se vende en el Hob o se come asada (+40).', precio: 4, comida: 40 },
  venda: { nombre: 'Venda', uso: 'Cura heridas leves (+20 salud).', precio: 2, cura: 20 },
  unguento: { nombre: 'Ungüento', uso: 'Cura heridas (+40 salud).', precio: 4, cura: 40 },
  medicina: { nombre: 'Medicina', uso: 'Frasco de la clínica. Hace falta para un enfermo.', precio: 8 },
  hierbas: { nombre: 'Hierbas de la Pradera', uso: 'La enfermera las usa para tisanas. Se venden.', precio: 1 },
  pico: { nombre: 'Pico', uso: 'Abre paso entre escombros.', precio: 6, arma: 3 },
  lampara: { nombre: 'Lámpara de minero', uso: 'Imprescindible en galerías sin luz.', precio: 4 },
  cuerda: { nombre: 'Cuerda', uso: 'Trepar, atar, trampas. Útil en la arena.', precio: 3 },
  cuchillo: { nombre: 'Cuchillo', uso: 'Arma ligera (+4 de daño).', precio: 5, arma: 4 },
  trampa: { nombre: 'Trampa de lazo', uso: 'Caza un conejo si se deja en la Pradera o el bosque.', precio: 2 },
  pedernal: { nombre: 'Pedernal', uso: 'Encender fuego: dormir al raso recupera más energía.', precio: 3 },
  cantimplora: { nombre: 'Cantimplora', uso: 'Guarda agua: bebe sin buscar río (+40 sed, 3 usos).', precio: 4, bebida: 40 },
  botiquin: { nombre: 'Botiquín', uso: 'Cura mucho (+60 salud).', precio: 7, cura: 60 },
  honda: { nombre: 'Honda', uso: 'Ataque a distancia (+3 de daño, primer golpe seguro).', precio: 3, arma: 3 },
  reloj: { nombre: 'Reloj de bolsillo', uso: 'Recuerdo de familia. Vale mucho en el Hob.', precio: 9 },
  salvoconducto: { nombre: 'Salvoconducto', uso: 'Papel sellado del Edificio de Justicia para viajar.', precio: 0 },
  llave_aguja: { nombre: 'Llave de la aguja', uso: 'Mueve la aguja de las vías de la estación.', precio: 0 },
  ficha: { nombre: 'Ficha de trabajo', uso: 'Un turno en la Estación de Carbón. Se cambia por monedas.', precio: 1 },
  leche: { nombre: 'Leche fresca', uso: 'Quita sed (+25) y algo de hambre (+10).', precio: 1, comida: 10, bebida: 25 },
  grano: { nombre: 'Puñado de grano', uso: 'Masticado, quita algo de hambre (+12).', precio: 1, comida: 12 },
  naranja: { nombre: 'Naranja', uso: 'Quita algo de hambre (+15) y de sed (+15).', precio: 1, comida: 15, bebida: 15 },
  plantones: { nombre: 'Plantones', uso: 'Árboles jóvenes del vivero, para replantar.', precio: 3 },
  remedio: { nombre: 'Remedio del vivero', uso: 'Caldo de cobre contra la mancha negra de los naranjos.', precio: 4 },
  billete: { nombre: 'Billete de tren', uso: 'Un viaje al siguiente distrito, cuando haya servicio.', precio: 5 },
};

export const OBJETOS_PERSONALES: ObjetoId[] = ['cuerda', 'cuchillo', 'cantimplora', 'botiquin', 'pedernal', 'honda'];

// Nombres originales para la población del 12 (y de otros distritos).
export const NOMBRES = [
  'Aurel', 'Bruna', 'Cardo', 'Dalia', 'Elio', 'Fresia', 'Gael', 'Hiedra', 'Ilan', 'Jara', 'Lino', 'Malva',
  'Nilo', 'Olmo', 'Petra', 'Quino', 'Retama', 'Sauce', 'Tomillo', 'Ulmo', 'Vera', 'Yago', 'Zarza', 'Abril',
  'Brezo', 'Ciro', 'Enea', 'Fausto', 'Greta', 'Hugo', 'Iris', 'Joel', 'Luz', 'Mirto', 'Nora', 'Oriol',
  'Pino', 'Rosa', 'Silvio', 'Tea', 'Ulises', 'Valia', 'Xenia', 'Yedra', 'Ada', 'Bastián', 'Coral', 'Damián',
];
export const APELLIDOS = ['Hollín', 'Veta', 'Escoria', 'Brasa', 'Tizne', 'Pizarra', 'Grisú', 'Antracita', 'Ceniza', 'Turba', 'Lignito', 'Hulla'];

export interface DistritoDef { n: number; nombre: string; oficio: string; colores: { chaqueta: string; bufanda: string }; }
export const DISTRITOS_RIVALES: DistritoDef[] = [
  { n: 1, nombre: 'Distrito 1', oficio: 'lujo', colores: { chaqueta: 'crema', bufanda: 'mostaza' } },
  { n: 2, nombre: 'Distrito 2', oficio: 'cantería', colores: { chaqueta: 'gris', bufanda: 'granate' } },
  { n: 4, nombre: 'Distrito 4', oficio: 'pesca', colores: { chaqueta: 'azul', bufanda: 'crema' } },
  { n: 7, nombre: 'Distrito 7', oficio: 'madera', colores: { chaqueta: 'oliva', bufanda: 'marron' } },
  { n: 9, nombre: 'Distrito 9', oficio: 'cereales', colores: { chaqueta: 'mostaza', bufanda: 'crema' } },
  { n: 11, nombre: 'Distrito 11', oficio: 'agricultura', colores: { chaqueta: 'marron', bufanda: 'oliva' } },
  { n: 13, nombre: 'Distrito 13', oficio: 'grafito', colores: { chaqueta: 'carbon', bufanda: 'gris' } },
];
/** Distritos que solo aparecen en las ediciones de fuera del 12 (el 12 sortea entre los de arriba). */
export const DISTRITOS_EXTRA: DistritoDef[] = [
  { n: 12, nombre: 'Distrito 12', oficio: 'carbón', colores: { chaqueta: 'carbon', bufanda: 'petroleo' } },
  { n: 3, nombre: 'Distrito 3', oficio: 'tecnología', colores: { chaqueta: 'azul', bufanda: 'gris' } },
  { n: 5, nombre: 'Distrito 5', oficio: 'energía', colores: { chaqueta: 'mostaza', bufanda: 'azul' } },
  { n: 6, nombre: 'Distrito 6', oficio: 'transporte', colores: { chaqueta: 'gris', bufanda: 'mostaza' } },
  { n: 8, nombre: 'Distrito 8', oficio: 'textiles', colores: { chaqueta: 'granate', bufanda: 'crema' } },
  { n: 10, nombre: 'Distrito 10', oficio: 'ganadería', colores: { chaqueta: 'marron', bufanda: 'crema' } },
];

export interface Patrocinador { id: string; nombre: string; umbral: number; regalo: ObjetoId[]; gusta: 'humilde' | 'desafiante' | 'encantador' | 'astuto'; }
export const PATROCINADORES: Patrocinador[] = [
  { id: 'alba', nombre: 'Ferrerías Alba', umbral: 7, regalo: ['cuchillo', 'venda'], gusta: 'desafiante' },
  { id: 'agrosol', nombre: 'AgroSol', umbral: 5, regalo: ['pan_nuez', 'agua'], gusta: 'humilde' },
  { id: 'nexotec', nombre: 'NexoTec', umbral: 8, regalo: ['botiquin'], gusta: 'astuto' },
  { id: 'luz', nombre: 'Luz Cívica', umbral: 6, regalo: ['unguento', 'cantimplora'], gusta: 'encantador' },
];

export const FASES = ['mañana', 'mediodía', 'tarde', 'noche'] as const;
export type Fase = 0 | 1 | 2 | 3;

export type Stat = 'fuerza' | 'agilidad' | 'ingenio' | 'carisma';
