// Carga de hojas exportadas desde .aseprite (public/sprites/*.png + *.json)
// y animador por etiquetas. Las etiquetas siguen el patrón <accion>_<direccion>,
// p. ej. "frente_reposo"; si falta una animación se usa la de reposo frontal.

export interface SheetMeta {
  image: string; frameW: number; frameH: number; anchorX: number; anchorY: number;
  frames: number[]; tags: Record<string, [number, number]>;
}
export interface Sheet { img: HTMLImageElement | HTMLCanvasElement; meta: SheetMeta; }

export async function loadSheet(name: string): Promise<Sheet> {
  const base = `${import.meta.env.BASE_URL}sprites/`;
  const meta: SheetMeta = await (await fetch(`${base}${name}.json`)).json();
  const img = new Image();
  img.src = `${base}${meta.image}`;
  await img.decode();
  return { img, meta };
}

export class Animator {
  tag = '';
  private t = 0;
  private i = 0;
  constructor(readonly sheet: Sheet, tag: string) { this.play(tag); }
  play(tag: string) {
    const tags = this.sheet.meta.tags;
    const use = tags[tag] ? tag : tags['frente_reposo'] ? 'frente_reposo' : Object.keys(tags)[0];
    if (use === this.tag) return;
    this.tag = use; this.t = 0; this.i = 0;
  }
  update(dt: number) {
    const [a, b] = this.sheet.meta.tags[this.tag];
    this.t += dt * 1000;
    while (this.t >= this.sheet.meta.frames[a + this.i]) {
      this.t -= this.sheet.meta.frames[a + this.i];
      this.i = (this.i + 1) % (b - a + 1);
    }
  }
  /** Dibuja con el ancla (pies) en (x, y) del mundo. */
  draw(ctx: CanvasRenderingContext2D, x: number, y: number) {
    const m = this.sheet.meta;
    const f = this.sheet.meta.tags[this.tag][0] + this.i;
    ctx.drawImage(this.sheet.img, f * m.frameW, 0, m.frameW, m.frameH, Math.round(x - m.anchorX), Math.round(y - m.anchorY), m.frameW, m.frameH);
  }
}
