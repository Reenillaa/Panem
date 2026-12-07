// Capa de interfaz en DOM encima del lienzo. Mide en unidades internas (--u = píxeles CSS por unidad),
// así el texto se lee nítido a cualquier escala y la composición coincide con la del lienzo (960x540).
// Pila de ventanas modales con teclado (flechas, E/Espacio/Intro, Esc) y ratón.
import { View, VIEW_W, VIEW_H } from '../engine/view';
import type { Dialogo } from '../game/historia';
import { sonido } from './sonido';
import { arte } from '../engine/arte';

export interface Modal { el: HTMLElement; tecla?(e: KeyboardEvent): boolean; cerrar?(): void; }
export interface OpcionUI<T> { texto: string; valor: T; bloqueada?: string; sub?: string; }

export const h = <K extends keyof HTMLElementTagNameMap>(tag: K, attrs: Record<string, any> = {}, ...hijos: (Node | string | null | undefined | false)[]) => {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v == null || v === false) continue;
    if (k === 'class') el.className = v;
    else if (k.startsWith('on')) (el as any)[k] = v;
    else if (k === 'style') el.setAttribute('style', v);
    else el.setAttribute(k, String(v));
  }
  for (const c of hijos) if (c != null && c !== false) el.append(c as any);
  return el;
};

const CONFIRMAR = new Set(['Enter', 'Space', 'KeyE', 'NumpadEnter']);

export class UI {
  readonly capa: HTMLElement;
  private pila: Modal[] = [];
  readonly hud: HTMLElement;
  private avisos: HTMLElement;
  private zona: HTMLElement;
  private zonaT = 0;
  /** Aviso «E · acción» abajo en el centro (qué hará la tecla de interacción). */
  private pistaEl: HTMLElement;
  private pistaK = '';

  constructor(readonly view: View) {
    const raiz = document.getElementById('ui')!;
    this.capa = h('div', { id: 'capa' });
    raiz.append(this.capa);
    this.hud = h('div', { class: 'hud oculto' });
    this.avisos = h('div', { class: 'avisos' });
    this.zona = h('div', { class: 'zona', style: 'opacity:0' });
    this.pistaEl = h('div', { class: 'pista oculto' });
    this.capa.append(this.hud, this.zona, this.avisos, this.pistaEl);
    addEventListener('resize', () => this.ajustar());
    this.ajustar();
    addEventListener('keydown', (e) => {
      const m = this.pila[this.pila.length - 1];
      if (!m) return;
      if ((e.target as HTMLElement)?.tagName === 'INPUT' && e.code !== 'Escape' && e.code !== 'Enter') return;
      if (m.tecla?.(e)) { e.preventDefault(); e.stopImmediatePropagation(); }
      else if (e.code.startsWith('Arrow') || CONFIRMAR.has(e.code)) { e.preventDefault(); e.stopImmediatePropagation(); }
    }, true);
  }

  /** Muestra (o esconde con null) el aviso de interacción. Solo toca el DOM si cambia. */
  pista(texto: string | null) {
    const k = texto ?? '';
    if (k === this.pistaK) return;
    this.pistaK = k;
    this.pistaEl.classList.toggle('oculto', !texto);
    if (texto) {
      const [tecla, resto] = texto.startsWith('E · ') ? ['E', texto.slice(4)] : [null, texto];
      this.pistaEl.replaceChildren(...(tecla ? [h('span', { class: 'tecla' }, tecla)] : []), resto);
    }
  }

  ajustar() {
    const s = this.view.cssScale;
    this.capa.style.width = `${VIEW_W * s}px`;
    this.capa.style.height = `${VIEW_H * s}px`;
    this.capa.style.setProperty('--u', `${s}px`);
  }

  get ocupado() { return this.pila.length > 0; }

  abrir(m: Modal) {
    this.pila.push(m); this.capa.append(m.el);
    const band = arte('ui/banderin');
    if (band) for (const h1 of m.el.querySelectorAll<HTMLElement>('.panel > h1')) if (!h1.querySelector('.band')) { const b = band.cloneNode() as HTMLImageElement; b.className = 'band'; h1.append(b); }
    return m;
  }
  cerrar(m: Modal) { this.pila = this.pila.filter((x) => x !== m); m.el.remove(); m.cerrar?.(); }
  cerrarTodo() { [...this.pila].forEach((m) => this.cerrar(m)); }

  // ---------------------------------------------------------------- avisos
  aviso(texto: string, tipo: 'tiempo' | 'historia' | 'recado' | 'info' = 'info', ms = 3800) {
    const a = h('div', { class: `aviso ${tipo}` }, texto);
    this.avisos.append(a);
    while (this.avisos.children.length > 4) this.avisos.firstElementChild!.remove();
    setTimeout(() => a.remove(), tipo === 'historia' ? ms * 1.8 : ms);
  }
  nombreZona(t: string) {
    this.zona.textContent = t; this.zona.style.opacity = '1';
    clearTimeout(this.zonaT); this.zonaT = window.setTimeout(() => (this.zona.style.opacity = '0'), 2200);
  }

  // ---------------------------------------------------------------- listas de opciones
  /** Lista vertical navegable. Devuelve el elemento y su manejador de teclas. */
  lista<T>(ops: OpcionUI<T>[], alElegir: (v: T, i: number) => void, clase = 'opciones', alCancelar?: () => void) {
    let sel = Math.max(0, ops.findIndex((o) => !o.bloqueada));
    const el = h('div', { class: clase });
    const pintar = () => {
      el.replaceChildren(...ops.map((o, i) => h('button', {
        class: `op${i === sel ? ' sel' : ''}${o.bloqueada ? ' bloq' : ''}`,
        onmouseenter: () => { if (sel !== i) { sel = i; pintar(); } },
        onclick: () => elegir(i),
      }, o.texto, o.bloqueada ? h('small', {}, o.bloqueada) : o.sub ? h('small', {}, o.sub) : null)));
    };
    const elegir = (i: number) => {
      const o = ops[i];
      if (o.bloqueada) { sonido('no'); return; }
      sonido('ok'); alElegir(o.valor, i);
    };
    pintar();
    const tecla = (e: KeyboardEvent) => {
      if (e.code === 'ArrowDown' || e.code === 'KeyS') { sel = (sel + 1) % ops.length; sonido('mover'); pintar(); return true; }
      if (e.code === 'ArrowUp' || e.code === 'KeyW') { sel = (sel - 1 + ops.length) % ops.length; sonido('mover'); pintar(); return true; }
      if (CONFIRMAR.has(e.code) && !e.repeat) { elegir(sel); return true; }
      if (e.code === 'Escape' && alCancelar) { alCancelar(); return true; }
      const n = Number(e.key);
      if (n >= 1 && n <= ops.length) { sel = n - 1; pintar(); elegir(sel); return true; }
      return false;
    };
    return { el, tecla };
  }

  /** Menú de opciones suelto (centrado o a la derecha). */
  elegir<T>(ops: OpcionUI<T>[], opts: { titulo?: string; centro?: boolean; cancelable?: boolean } = {}): Promise<T | null> {
    return new Promise((res) => {
      let m: Modal;
      const fin = (v: T | null) => { this.cerrar(m); res(v); };
      const l = this.lista(ops, (v) => fin(v), `opciones${opts.centro ? ' centro' : ''}`, opts.cancelable ? () => fin(null) : undefined);
      if (opts.titulo) l.el.prepend(h('div', { class: 'tarjeta' }, h('div', { class: 't' }, opts.titulo)));
      m = this.abrir({ el: l.el, tecla: l.tecla });
    });
  }

  // ---------------------------------------------------------------- diálogos
  /**
   * Muestra un diálogo línea a línea. Estilo C: bocadillo junto a quien habla (posDe devuelve la
   * posición CSS de su cabeza). Estilo A: caja crema abajo con nombre y flecha. Devuelve la acción elegida.
   */
  dialogo(d: Dialogo, nombreDe: (id: string) => string, posDe: (id: string) => { x: number; y: number } | null, retrato?: (id: string) => HTMLCanvasElement | null): Promise<string | null> {
    return new Promise((res) => {
      let i = 0, mostrado = 0, timer = 0, listo = false;
      let lista: { el: HTMLElement; tecla: (e: KeyboardEvent) => boolean } | null = null;
      const cont = h('div', { style: 'position:absolute;inset:0;pointer-events:auto' });
      const m: Modal = { el: cont };
      const fin = (v: string | null) => { clearInterval(timer); this.cerrar(m); res(v); };
      const pintarLinea = () => {
        const l = d.lineas[i];
        const pos = d.estilo === 'C' ? posDe(l.quien) : null;
        const nombre = nombreDe(l.quien);
        const txt = h('span');
        let caja: HTMLElement;
        if (pos) {
          caja = h('div', { class: 'bocadillo' }, nombre ? h('div', { class: 'quien' }, nombre) : null, txt, h('span', { class: 'seguir' }, '▼'));
          caja.style.left = `${Math.max(4, pos.x - 22 * this.view.cssScale)}px`;
          caja.style.top = `${pos.y}px`;
          caja.style.transform = 'translateY(-100%)';
        } else {
          const r = retrato?.(l.quien);
          caja = h('div', { class: 'cajaA' }, nombre ? h('div', { class: 'nombre' }, nombre) : null, txt, h('div', { class: 'flecha' }));
          if (r) { r.className = 'retrato'; caja.append(r); caja.classList.add('conRetrato'); }
        }
        cont.replaceChildren(caja);
        mostrado = 0; listo = false;
        clearInterval(timer);
        timer = window.setInterval(() => {
          mostrado += 2;
          txt.textContent = l.texto.slice(0, mostrado);
          if (mostrado % 6 === 0) sonido('letra');
          if (mostrado >= l.texto.length) { clearInterval(timer); terminado(); }
        }, 22);
        const terminado = () => {
          txt.textContent = l.texto; listo = true;
          // mantener el bocadillo dentro de la pantalla
          requestAnimationFrame(() => {
            const r = caja.getBoundingClientRect(), c = this.capa.getBoundingClientRect();
            if (r.right > c.right - 4) caja.style.left = `${Math.max(4, parseFloat(caja.style.left) - (r.right - c.right + 8))}px`;
            if (r.top < c.top + 4 && pos) { caja.style.transform = 'none'; caja.style.top = `${pos.y + 90 * this.view.cssScale}px`; }
          });
          if (i === d.lineas.length - 1 && d.opciones?.length) {
            lista = this.lista(d.opciones.map((o) => ({ texto: o.texto, valor: o.accion, bloqueada: o.bloqueada })), (v) => fin(v));
            if (!pos) lista.el.style.bottom = `calc(2.5% + var(--u) * 140)`;
            cont.append(lista.el);
          }
        };
        (caja as any)._terminar = () => { clearInterval(timer); terminado(); };
      };
      const avanzar = () => {
        if (!listo) { (cont.firstElementChild as any)?._terminar?.(); return; }
        if (lista) return;
        sonido('ok');
        if (++i >= d.lineas.length) fin(null); else pintarLinea();
      };
      m.tecla = (e) => {
        if (lista && listo) return lista.tecla(e);
        if (CONFIRMAR.has(e.code) && !e.repeat) { avanzar(); return true; }
        if (e.code === 'Escape' && !d.opciones?.length) { fin(null); return true; }
        return false;
      };
      cont.onclick = (ev) => { if ((ev.target as HTMLElement).closest('.op')) return; avanzar(); };
      this.abrir(m);
      pintarLinea();
    });
  }

  /** Ventana con contenido libre. `construir` recibe cerrar(valor). */
  ventana<T>(construir: (cerrar: (v: T) => void) => { el: HTMLElement; tecla?: (e: KeyboardEvent) => boolean }): Promise<T> {
    return new Promise((res) => {
      let m: Modal;
      const c = construir((v) => { this.cerrar(m); res(v); });
      m = this.abrir({ el: c.el, tecla: c.tecla });
    });
  }

  /** Funde a negro (o desde negro). */
  fundido(ms = 350, hacia: 'negro' | 'claro' = 'negro') {
    let f = this.capa.querySelector<HTMLElement>('.fundido');
    if (!f) { f = h('div', { class: 'fundido', style: 'position:absolute;inset:0;background:#0d0b0c;opacity:0;pointer-events:none;transition:opacity .35s' }); this.capa.append(f); }
    f.style.transition = `opacity ${ms}ms`;
    requestAnimationFrame(() => (f!.style.opacity = hacia === 'negro' ? '1' : '0'));
    return new Promise<void>((r) => setTimeout(r, ms + 30));
  }
}

export function barra(v: number, clase = '') {
  return h('div', { class: `barra ${clase}` }, h('i', { style: `width:${Math.max(0, Math.min(100, v))}%` }));
}
