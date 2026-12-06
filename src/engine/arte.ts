// Arte extraído de las láminas (public/arte/<grupo>/*.png + manifiesto.json), generado por scripts/py.
// Se precarga al arrancar; las piezas del mapa y las texturas de suelo lo consultan de forma síncrona.
export interface MetaArte { w: number; h: number; casillas?: number; puerta?: number; alturaFachada?: number; chimenea?: number | null; textura?: boolean; repetirX?: boolean; repetirY?: boolean; luces?: [number, number, number][]; }

const imgs = new Map<string, HTMLImageElement>();
const metas = new Map<string, MetaArte>();

export async function cargarArte(grupo: string) {
  const base = `${import.meta.env.BASE_URL}arte/${grupo}/`;
  let man: Record<string, MetaArte> = {};
  try { man = await (await fetch(`${base}manifiesto.json`)).json(); } catch { return; }
  await Promise.all(Object.entries(man).map(async ([k, m]) => {
    const img = new Image(); img.src = `${base}${k}.png`;
    try { await img.decode(); imgs.set(`${grupo}/${k}`, img); metas.set(`${grupo}/${k}`, m); } catch { /* falta: se usa el arte procedural */ }
  }));
}

export const arte = (id: string) => imgs.get(id) ?? null;
export const metaArte = (id: string) => metas.get(id) ?? null;
export const hayArte = (id: string) => imgs.has(id);

/** Lienzo con la imagen repetida para cubrir w x h (franjas de bosque, valla, raíles). */
export function repetida(id: string, w: number, h: number, ox = 0, oy = 0): HTMLCanvasElement | null {
  const img = arte(id); if (!img) return null;
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const ctx = c.getContext('2d')!; ctx.imageSmoothingEnabled = false;
  for (let y = -oy; y < h; y += img.height) for (let x = -ox; x < w; x += img.width) ctx.drawImage(img, x, y);
  return c;
}

/** Lienzo de una pieza de arte con su desplazamiento vertical (para `lienzo` de los objetos del mapa). */
export const lienzoArte = (id: string, oy: number) => () => {
  const i = arte(id); if (!i) return null;
  const c = document.createElement('canvas'); c.width = i.width; c.height = i.height;
  c.getContext('2d')!.drawImage(i, 0, 0);
  return { c, oy };
};
