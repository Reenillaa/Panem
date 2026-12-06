// Lectura y escritura de archivos .aseprite (formato oficial:
// https://github.com/aseprite/aseprite/blob/main/docs/ase-file-specs.md).
// Permite que el .aseprite sea la fuente editable y que el motor use el PNG exportado.
import { deflateSync, inflateSync } from 'node:zlib';
import { readFileSync, writeFileSync } from 'node:fs';

export interface AseLayer { name: string; rgba: Uint8Array | null; } // null = celda vacía
export interface AseFrame { duration: number; cels: (Uint8Array | null)[]; }
export interface AseTag { name: string; from: number; to: number; }
export interface AseDoc { w: number; h: number; layers: string[]; frames: AseFrame[]; palette: [number, number, number, number][]; tags: AseTag[]; }

class W {
  b: number[] = [];
  u8(v: number) { this.b.push(v & 255); }
  u16(v: number) { this.u8(v); this.u8(v >> 8); }
  i16(v: number) { this.u16(v & 0xffff); }
  u32(v: number) { this.u16(v & 0xffff); this.u16((v >>> 16) & 0xffff); }
  bytes(a: ArrayLike<number>) { for (let i = 0; i < a.length; i++) this.b.push(a[i]); }
  zero(n: number) { for (let i = 0; i < n; i++) this.b.push(0); }
  str(s: string) { const e = Buffer.from(s, 'utf8'); this.u16(e.length); this.bytes(e); }
}

function chunk(type: number, body: W): number[] {
  const w = new W();
  w.u32(body.b.length + 6); w.u16(type); w.bytes(body.b);
  return w.b;
}

export function writeAseprite(path: string, doc: AseDoc) {
  const frames: number[][] = [];
  doc.frames.forEach((fr, fi) => {
    const chunks: number[][] = [];
    if (fi === 0) {
      // perfil de color sRGB
      const cp = new W(); cp.u16(1); cp.u16(0); cp.u32(0); cp.zero(8); chunks.push(chunk(0x2007, cp));
      // paleta (ayuda a editar a mano)
      const pal = new W();
      pal.u32(doc.palette.length); pal.u32(0); pal.u32(Math.max(0, doc.palette.length - 1)); pal.zero(8);
      for (const [r, g, b, a] of doc.palette) { pal.u16(0); pal.u8(r); pal.u8(g); pal.u8(b); pal.u8(a); }
      if (doc.palette.length) chunks.push(chunk(0x2019, pal));
      for (const name of doc.layers) {
        const l = new W();
        l.u16(3); l.u16(0); l.u16(0); l.u16(0); l.u16(0); l.u16(0); l.u8(255); l.zero(3); l.str(name);
        chunks.push(chunk(0x2004, l));
      }
      if (doc.tags.length) {
        const t = new W();
        t.u16(doc.tags.length); t.zero(8);
        for (const tg of doc.tags) { t.u16(tg.from); t.u16(tg.to); t.u8(0); t.u16(0); t.zero(6); t.u8(0); t.u8(0); t.u8(0); t.u8(0); t.str(tg.name); }
        chunks.push(chunk(0x2018, t));
      }
    }
    fr.cels.forEach((rgba, li) => {
      if (!rgba) return;
      const c = new W();
      c.u16(li); c.i16(0); c.i16(0); c.u8(255); c.u16(2); c.i16(0); c.zero(5);
      c.u16(doc.w); c.u16(doc.h); c.bytes(deflateSync(Buffer.from(rgba)));
      chunks.push(chunk(0x2005, c));
    });
    const body = chunks.flat();
    const h = new W();
    h.u32(16 + body.length); h.u16(0xf1fa); h.u16(Math.min(chunks.length, 0xffff)); h.u16(fr.duration); h.zero(2); h.u32(chunks.length);
    frames.push([...h.b, ...body]);
  });
  const all = frames.flat();
  const hd = new W();
  hd.u32(128 + all.length); hd.u16(0xa5e0); hd.u16(doc.frames.length); hd.u16(doc.w); hd.u16(doc.h);
  hd.u16(32); hd.u32(1); hd.u16(100); hd.u32(0); hd.u32(0); hd.u8(0); hd.zero(3); hd.u16(doc.palette.length || 0);
  hd.u8(1); hd.u8(1); hd.i16(0); hd.i16(0); hd.u16(16); hd.u16(16); hd.zero(84);
  if (hd.b.length !== 128) throw new Error('cabecera .aseprite incorrecta: ' + hd.b.length);
  writeFileSync(path, Buffer.from([...hd.b, ...all]));
}

/** Lee un .aseprite RGBA (capas normales, celdas comprimidas o en bruto) y lo aplana por fotograma. */
export function readAseprite(path: string): { w: number; h: number; frames: { duration: number; rgba: Uint8Array }[]; tags: AseTag[]; layers: string[] } {
  const buf = readFileSync(path);
  const dv = new DataView(buf.buffer, buf.byteOffset, buf.byteLength);
  if (dv.getUint16(4, true) !== 0xa5e0) throw new Error('no es un archivo .aseprite');
  const nFrames = dv.getUint16(6, true), w = dv.getUint16(8, true), h = dv.getUint16(10, true);
  if (dv.getUint16(12, true) !== 32) throw new Error('solo se admite modo RGBA');
  let off = 128;
  const frames: { duration: number; rgba: Uint8Array }[] = [];
  const tags: AseTag[] = [];
  const layers: { name: string; visible: boolean; opacity: number }[] = [];
  for (let f = 0; f < nFrames; f++) {
    const size = dv.getUint32(off, true);
    const oldN = dv.getUint16(off + 6, true), dur = dv.getUint16(off + 8, true), newN = dv.getUint32(off + 12, true);
    const n = newN || oldN;
    const out = new Uint8Array(w * h * 4);
    const cels: { li: number; x: number; y: number; op: number; cw: number; ch: number; px: Uint8Array }[] = [];
    let p = off + 16;
    for (let c = 0; c < n; c++) {
      const cs = dv.getUint32(p, true), type = dv.getUint16(p + 4, true);
      const d = p + 6;
      if (type === 0x2004) {
        const flags = dv.getUint16(d, true), op = buf[d + 12];
        const nl = dv.getUint16(d + 16, true);
        layers.push({ name: buf.toString('utf8', d + 18, d + 18 + nl), visible: !!(flags & 1), opacity: op });
      } else if (type === 0x2005) {
        const li = dv.getUint16(d, true), x = dv.getInt16(d + 2, true), y = dv.getInt16(d + 4, true), op = buf[d + 6], ct = dv.getUint16(d + 7, true);
        if (ct === 0 || ct === 2) {
          const cw = dv.getUint16(d + 16, true), ch = dv.getUint16(d + 18, true);
          const raw = buf.subarray(d + 20, p + cs);
          const px = ct === 2 ? new Uint8Array(inflateSync(raw)) : new Uint8Array(raw);
          cels.push({ li, x, y, op, cw, ch, px });
        }
      } else if (type === 0x2018) {
        const nt = dv.getUint16(d, true);
        let q = d + 10;
        for (let t = 0; t < nt; t++) {
          const from = dv.getUint16(q, true), to = dv.getUint16(q + 2, true);
          const nl = dv.getUint16(q + 17, true);
          tags.push({ name: buf.toString('utf8', q + 19, q + 19 + nl), from, to });
          q += 19 + nl;
        }
      }
      p += cs;
    }
    cels.sort((a, b) => a.li - b.li);
    for (const cel of cels) {
      const L = layers[cel.li];
      if (L && !L.visible) continue;
      const lop = (L?.opacity ?? 255) / 255 * cel.op / 255;
      for (let yy = 0; yy < cel.ch; yy++) for (let xx = 0; xx < cel.cw; xx++) {
        const X = cel.x + xx, Y = cel.y + yy;
        if (X < 0 || Y < 0 || X >= w || Y >= h) continue;
        const si = (yy * cel.cw + xx) * 4, di = (Y * w + X) * 4;
        const a = cel.px[si + 3] / 255 * lop;
        if (a <= 0) continue;
        const da = out[di + 3] / 255, oa = a + da * (1 - a);
        for (let k = 0; k < 3; k++) out[di + k] = Math.round((cel.px[si + k] * a + out[di + k] * da * (1 - a)) / oa);
        out[di + 3] = Math.round(oa * 255);
      }
    }
    frames.push({ duration: dur, rgba: out });
    off += size;
  }
  return { w, h, frames, tags, layers: layers.map((l) => l.name) };
}
