// Pantallas y paneles: menú, editor, tienda, diario, mapa general, Cosecha, entrevista, exhibición, objeto,
// combate, resultado de la arena y resumen del capítulo. Estilo de las láminas MENU, EDITOR,
// UI-fases-y-cosecha y UI-tienda-diario-reputacion: paneles marrón oscuro con borde dorado.
import { UI, h, barra } from './ui';
import { sonido, alternarSonido, sonidoActivo } from './sonido';
import { DISTRITOS, nombreDistrito, siguienteDistrito, hayDistrito } from '../game/distritos';
import { lugaresAtlas, destinoAtlas, TEXTO_ESTADO, ATLAS_W, ATLAS_H, LugarAtlas } from '../game/atlas';
import { Personajes, Look } from '../personajes';
import type { Estado, Tributo } from '../game/estado';
import { OBJETOS, ObjetoId, PATROCINADORES, FASES, Stat } from '../game/datos';
import { PELO, PIEL, TELA, Base } from '../game/aspecto';
import { ORIGENES, articulos, comprar, vender, precioVenta, consumir, tituloRecado, plazoTexto, npc } from '../game/historia';
import type { Sorteo } from '../game/edicion';
import { preguntas, responder, exhibir, objetosElegibles, elegirObjeto } from '../game/edicion';
import type { Combate } from '../game/combate';
import { barra as mjBarra } from './minijuegos';
import { randomSeed, normalizeSeed } from '../core/rng';
import type { Usuario } from '../guardado';
import { arte } from '../engine/arte';

const CONF = new Set(['Enter', 'Space', 'KeyE', 'NumpadEnter']);

// ---------------------------------------------------------------- emblema
/** Emblema de laurel con cúpula, dibujado en píxeles (cabecera de paneles y menú). */
export function emblema(escala = 2): HTMLElement {
  const img = arte('ui/emblema');
  if (img) { const e = img.cloneNode() as HTMLImageElement; e.className = 'emb'; e.style.width = `calc(var(--u) * ${escala * 40})`; return e; }
  const c = document.createElement('canvas'); c.width = 42 * escala; c.height = 22 * escala;
  const x = c.getContext('2d')!; x.scale(escala, escala);
  const p = (px: number, py: number, w: number, hh: number, col: string) => { x.fillStyle = col; x.fillRect(px, py, w, hh); };
  for (let k = 0; k < 6; k++) { p(3 + k, 16 - k * 2, 3, 2, '#c99b45'); p(36 - k, 16 - k * 2, 3, 2, '#c99b45'); p(1 + k, 15 - k * 2, 2, 1, '#e0b45a'); p(39 - k, 15 - k * 2, 2, 1, '#e0b45a'); }
  p(15, 9, 12, 8, '#e0b45a'); p(17, 5, 8, 4, '#e0b45a'); p(20, 2, 2, 3, '#e0b45a');
  for (let k = 0; k < 4; k++) p(16 + k * 3, 11, 1, 6, '#5a3a18');
  p(13, 17, 16, 2, '#c99b45');
  return c;
}

// ---------------------------------------------------------------- menú principal
export type OpcionMenu = 'continuar' | 'nueva' | 'cargar' | 'cuenta' | 'ajustes';

export function menuPrincipal(ui: UI, o: { hayPartida: boolean; usuario: Usuario | null; servidor: boolean }): Promise<OpcionMenu> {
  return ui.ventana<OpcionMenu>((cerrar) => {
    const ops: { t: string; v: OpcionMenu; off?: boolean }[] = [
      { t: 'Continuar', v: 'continuar', off: !o.hayPartida },
      { t: 'Nueva partida', v: 'nueva' },
      { t: o.servidor ? (o.usuario ? `Cuenta: ${o.usuario.usuario}` : 'Cargar partida') : 'Cargar partida', v: o.servidor ? 'cuenta' : 'continuar', off: !o.servidor && !o.hayPartida },
      { t: 'Ajustes', v: 'ajustes' },
    ];
    let sel = ops.findIndex((x) => !x.off);
    const lista = h('div', { class: 'menuBotones' });
    const pintar = () => lista.replaceChildren(...ops.map((op, i) => h('button', {
      class: `mbtn${i === sel ? ' sel' : ''}`, disabled: op.off,
      onmouseenter: () => { if (!op.off) { sel = i; pintar(); } }, onclick: () => { if (!op.off) { sonido('ok'); cerrar(op.v); } },
    }, op.t)));
    pintar();
    const logo = h('div', { class: 'logoMenu' }, emblema(3), h('div', { class: 'palabra' }, 'PANEM'), h('div', { class: 'lema' }, 'Capítulo 1 · Distrito 12'));
    const pie = h('div', { class: 'pieMenu' }, o.servidor ? (o.usuario ? 'Guardado en tu cuenta' : 'Guardado en este navegador') : 'Guardado en este navegador (sin servidor)');
    const fondo = arte('ui/titulo_fondo');
    const el = h('div', { class: `menuIzq${fondo ? ' conFondo' : ''}` }, logo, lista, pie);
    if (fondo) el.style.backgroundImage = `url(${fondo.src})`;
    return {
      el, tecla: (e) => {
        const mov = (d: number) => { let i = sel; do i = (i + d + ops.length) % ops.length; while (ops[i].off); sel = i; sonido('mover'); pintar(); };
        if (e.code === 'ArrowDown' || e.code === 'KeyS') { mov(1); return true; }
        if (e.code === 'ArrowUp' || e.code === 'KeyW') { mov(-1); return true; }
        if (CONF.has(e.code) && !e.repeat) { sonido('ok'); cerrar(ops[sel].v); return true; }
        return false;
      },
    };
  });
}

export function ajustes(ui: UI): Promise<void> {
  return (async () => {
    for (;;) {
      const v = await ui.elegir([
        { texto: `Sonido: ${sonidoActivo() ? 'sí' : 'no'}`, valor: 'sonido' },
        { texto: 'Pantalla completa', valor: 'completa' },
        { texto: 'Volver', valor: 'volver' },
      ], { titulo: 'Ajustes', centro: true, cancelable: true });
      if (v === 'sonido') alternarSonido();
      else if (v === 'completa') { if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen?.(); }
      else return;
    }
  })();
}

// ---------------------------------------------------------------- cuenta
export function formCuenta(ui: UI, usuario: Usuario | null, acciones: {
  entrar(u: string, c: string): Promise<string | null>; registro(u: string, c: string): Promise<string | null>; salir(): Promise<void>;
}): Promise<void> {
  return ui.ventana<void>((cerrar) => {
    if (usuario) {
      const el = h('div', { class: 'panel estrecho' }, h('h1', {}, 'Tu cuenta'), h('div', { class: 'sub' }, `Sesión iniciada como ${usuario.usuario}. La partida se guarda en el servidor.`),
        h('div', { class: 'botones' }, h('button', { class: 'btn sec', onclick: async () => { await acciones.salir(); cerrar(); } }, 'Cerrar sesión'), h('button', { class: 'btn', onclick: () => cerrar() }, 'Volver')));
      return { el, tecla: (e) => { if (e.code === 'Escape') { cerrar(); return true; } return false; } };
    }
    const u = h('input', { class: 'campo', placeholder: 'usuario (3-24 letras o números)', autocomplete: 'username', maxlength: 24 }) as HTMLInputElement;
    const c = h('input', { class: 'campo', type: 'password', placeholder: 'contraseña (mínimo 8)', autocomplete: 'current-password' }) as HTMLInputElement;
    const msg = h('div', { class: 'nota' }, 'Con cuenta, tu partida se guarda en el servidor y puedes seguir en otro dispositivo.');
    const run = async (f: (a: string, b: string) => Promise<string | null>) => { msg.textContent = '…'; const err = await f(u.value.trim(), c.value); if (err) { msg.textContent = err; sonido('no'); } else { sonido('exito'); cerrar(); } };
    const el = h('div', { class: 'panel estrecho' }, h('h1', {}, 'Cuenta'), h('div', { class: 'sub' }, 'Entra o crea una cuenta'),
      h('div', { style: 'display:grid;gap:calc(var(--u)*8)' }, u, c, msg),
      h('div', { class: 'botones' },
        h('button', { class: 'btn sec', onclick: () => cerrar() }, 'Volver'),
        h('button', { class: 'btn sec', onclick: () => run(acciones.registro) }, 'Crear cuenta'),
        h('button', { class: 'btn', onclick: () => run(acciones.entrar) }, 'Entrar')));
    setTimeout(() => u.focus(), 30);
    return { el, tecla: (e) => { if (e.code === 'Escape') { cerrar(); return true; } if (e.code === 'Enter') { run(acciones.entrar); return true; } return false; } };
  });
}

export function conflictoGuardado(ui: UI, mia: Estado, otra: { estado: Estado; actualizado: number }): Promise<'mia' | 'otra'> {
  const desc = (e: Estado) => `Día ${e.dia}, ${FASES[e.fase]} · ${e.capitulo} · ${e.monedas} monedas · ${e.diario.length} notas`;
  return ui.ventana((cerrar) => {
    const el = h('div', { class: 'panel estrecho' }, h('h1', {}, 'Conflicto de guardado'),
      h('div', { class: 'sub' }, 'Otra sesión guardó esta partida mientras jugabas. Elige qué copia conservar.'),
      h('div', { class: 'tarjeta' }, h('div', { class: 't' }, 'Esta sesión'), h('div', { class: 'd' }, desc(mia))),
      h('div', { class: 'tarjeta' }, h('div', { class: 't' }, `La otra copia (${new Date(otra.actualizado).toLocaleString('es-ES')})`), h('div', { class: 'd' }, desc(otra.estado))),
      h('div', { class: 'botones' }, h('button', { class: 'btn sec', onclick: () => cerrar('otra') }, 'Cargar la otra'), h('button', { class: 'btn', onclick: () => cerrar('mia') }, 'Conservar esta')));
    return { el };
  });
}

// ---------------------------------------------------------------- editor
export interface Creacion { nombre: string; origen: string; look: Look; semilla: string; }

export function editor(ui: UI, pj: Personajes, semilla0?: string): Promise<Creacion> {
  return ui.ventana<Creacion>((cerrar) => {
    const st: Creacion = { nombre: 'Ceniza', origen: 'veta', semilla: semilla0 ?? randomSeed(), look: { base: 'a1', aspecto: {} } };
    const elec: Record<string, string> = { pelo: '', piel: '', chaqueta: '', bufanda: '', pantalon: '' };
    let pestana: 'cuerpo' | 'pelo' | 'piel' | 'ropa' | 'origen' = 'cuerpo';
    const vista = h('div', { class: 'edVista' });
    const contenido = h('div', { class: 'edContenido' });
    const tabs = h('div', { class: 'pestanas' });
    const aplicar = () => {
      const a: Look['aspecto'] = {};
      if (elec.pelo) a.pelo = PELO[elec.pelo];
      if (elec.piel) a.piel = PIEL[elec.piel];
      if (elec.chaqueta) a.chaqueta = TELA[elec.chaqueta];
      if (elec.bufanda) a.bufanda = TELA[elec.bufanda];
      if (elec.pantalon) a.pantalon = TELA[elec.pantalon];
      st.look = { base: st.look.base, aspecto: a };
      const grande = pj.figura(st.look, 'frente_reposo', 4); grande.className = 'edGrande';
      const peq = (['frente_reposo', 'izquierda_reposo', 'espalda_reposo'] as const).map((t) => { const c = pj.figura(st.look, t, 2); c.className = 'edPeq'; return c; });
      vista.replaceChildren(grande, h('div', { class: 'edEtiqueta' }, 'Vista en juego'), h('div', { class: 'edFila' }, ...peq));
    };
    const swatches = (grupo: Record<string, string[]>, clave: string) => h('div', { class: 'swatches' },
      h('div', { class: `sw${!elec[clave] ? ' sel' : ''}`, title: 'Original', style: 'background:repeating-linear-gradient(45deg,#3a2a20 0 4px,#5a4226 4px 8px)', onclick: () => { elec[clave] = ''; pintar(); } }),
      ...Object.entries(grupo).map(([k, ramp]) => h('div', { class: `sw${elec[clave] === k ? ' sel' : ''}`, title: k, style: `background:linear-gradient(${ramp[3]},${ramp[1]})`, onclick: () => { elec[clave] = k; sonido('mover'); pintar(); } })));
    const pintar = () => {
      tabs.replaceChildren(...([['cuerpo', 'Cuerpo'], ['pelo', 'Pelo'], ['piel', 'Piel'], ['ropa', 'Ropa'], ['origen', 'Origen']] as const).map(([k, t]) =>
        h('button', { class: pestana === k ? 'sel' : '', onclick: () => { pestana = k; sonido('mover'); pintar(); } }, t)));
      let c: HTMLElement;
      if (pestana === 'cuerpo') {
        c = h('div', { class: 'edRejilla' }, ...(['a1', 'rubio', 'melena'] as Base[]).map((b) => {
          const f = pj.retrato({ base: b, aspecto: st.look.aspecto }, 3);
          return h('button', { class: `edCelda${st.look.base === b ? ' sel' : ''}`, onclick: () => { st.look.base = b; sonido('mover'); pintar(); } }, f);
        }));
      } else if (pestana === 'pelo') c = h('div', {}, h('h2', {}, 'Color de pelo'), swatches(PELO, 'pelo'));
      else if (pestana === 'piel') c = h('div', {}, h('h2', {}, 'Tono de piel'), swatches(PIEL, 'piel'));
      else if (pestana === 'ropa') c = h('div', {}, h('h2', {}, 'Chaqueta'), swatches(TELA, 'chaqueta'), h('h2', {}, 'Bufanda'), swatches(TELA, 'bufanda'), h('h2', {}, 'Pantalón'), swatches(TELA, 'pantalon'));
      else {
        const nombre = h('input', { class: 'campo', value: st.nombre, maxlength: 14, oninput: (ev: Event) => { st.nombre = (ev.target as HTMLInputElement).value; } });
        const sem = h('input', { class: 'campo', value: st.semilla, maxlength: 40, oninput: (ev: Event) => { st.semilla = (ev.target as HTMLInputElement).value; } });
        c = h('div', {},
          h('h2', {}, 'Nombre'), nombre,
          h('h2', {}, 'Origen en el 12'),
          ...Object.entries(ORIGENES).map(([k, o]) => h('div', { class: `tarjeta${st.origen === k ? ' sel' : ''}`, style: 'cursor:pointer', onclick: () => { st.origen = k; sonido('mover'); pintar(); } }, h('div', { class: 't' }, o.nombre), h('div', { class: 'd' }, `${o.texto} ${o.monedas} monedas.`))),
          h('h2', {}, 'Semilla del mundo'), sem, h('div', { class: 'nota' }, 'La misma semilla genera el mismo distrito, conflicto y rivales.'));
      }
      contenido.replaceChildren(c);
      aplicar();
    };
    const aleatorio = () => {
      const pick = <T,>(a: T[]) => a[Math.floor(Math.random() * a.length)];
      st.look.base = pick(['a1', 'rubio', 'melena']);
      elec.pelo = pick(Object.keys(PELO)); elec.piel = pick(Object.keys(PIEL)); elec.chaqueta = pick(Object.keys(TELA)); elec.bufanda = pick(Object.keys(TELA)); elec.pantalon = pick(['marron', 'carbon', 'gris', 'oliva', 'azul']);
      sonido('ok'); pintar();
    };
    const confirmar = () => { st.nombre = st.nombre.trim().slice(0, 14) || 'Ceniza'; st.semilla = normalizeSeed(st.semilla) || randomSeed(); sonido('exito'); cerrar({ ...st, look: { ...st.look } }); };
    const el = h('div', { class: 'editor' },
      h('div', { class: 'edCabecera' }, emblema(2), h('span', {}, 'Crea tu personaje'), emblema(2)),
      h('div', { class: 'edCuerpo' }, h('div', { class: 'edIzq' }, vista),
        h('div', { class: 'edDer' }, tabs, contenido,
          h('div', { class: 'botones' }, h('button', { class: 'btn sec', onclick: aleatorio }, '⟳ Aleatorio'), h('button', { class: 'btn', onclick: confirmar }, 'Confirmar personaje')))));
    pintar();
    return { el, tecla: (e) => { if ((e.target as HTMLElement).tagName === 'INPUT') { if (e.code === 'Enter') { confirmar(); return true; } return false; } if (e.code === 'Enter') { confirmar(); return true; } if (e.code === 'KeyR') { aleatorio(); return true; } return false; } };
  });
}

// ---------------------------------------------------------------- tienda
const NOMBRE_TIENDA: Record<string, string> = { panaderia: 'Panadería', hob: 'El Hob', clinica: 'Clínica' };

export function tienda(ui: UI, e: Estado, id: string, alCambiar: () => void): Promise<void> {
  return ui.ventana<void>((cerrar) => {
    let modo: 'comprar' | 'vender' = 'comprar', sel = 0, msg = '';
    const el = h('div', { class: 'panel' });
    const filas = () => modo === 'comprar'
      ? articulos(e, id).map((a) => ({ o: a.id, precio: a.precio, stock: a.stock as number | null }))
      : (Object.keys(e.inventario) as ObjetoId[]).filter((o) => precioVenta(id, o) > 0).map((o) => ({ o, precio: precioVenta(id, o), stock: null as number | null }));
    const pintar = () => {
      const f = filas(); sel = Math.min(sel, Math.max(0, f.length - 1));
      el.replaceChildren(
        h('h1', {}, emblema(2), NOMBRE_TIENDA[id] ?? id, emblema(2)),
        h('div', { class: 'sub' }, `Monedas: ${e.monedas} · ← → comprar / vender · E para ${modo} · Esc para salir`),
        h('div', { class: 'pestanas' }, ...(['comprar', 'vender'] as const).map((m) => h('button', { class: modo === m ? 'sel' : '', onclick: () => { modo = m; sel = 0; pintar(); } }, m === 'comprar' ? 'Comprar' : 'Vender'))),
        f.length ? h('table', { class: 'lista' },
          h('tr', {}, h('th', {}, 'Objeto'), h('th', {}, 'Para qué sirve'), h('th', {}, modo === 'comprar' ? 'Quedan' : 'Llevas'), h('th', {}, 'Precio')),
          ...f.map((r, i) => h('tr', { class: i === sel ? 'sel' : '', style: 'cursor:pointer', onmouseenter: () => { sel = i; pintar(); }, onclick: () => { sel = i; actuar(); } },
            h('td', {}, OBJETOS[r.o].nombre), h('td', { class: 'nota' }, OBJETOS[r.o].uso), h('td', {}, String(modo === 'comprar' ? r.stock : e.inventario[r.o] ?? 0)), h('td', { class: 'precio' }, `${r.precio} ◉`))))
          : h('div', { class: 'nota' }, modo === 'comprar' ? 'No queda nada a la venta.' : 'Aquí no compran nada de lo que llevas.'),
        h('div', { class: 'nota', style: 'min-height:1.4em;margin-top:calc(var(--u)*6)' }, msg),
        h('div', { class: 'botones' }, h('span'), h('button', { class: 'btn sec', onclick: () => cerrar() }, 'Salir')));
    };
    const actuar = () => {
      const r = filas()[sel]; if (!r) return;
      const err = modo === 'comprar' ? comprar(e, id, r.o) : vender(e, id, r.o);
      if (err) { msg = err; sonido('no'); } else { msg = `${modo === 'comprar' ? 'Compras' : 'Vendes'}: ${OBJETOS[r.o].nombre}.`; sonido('moneda'); alCambiar(); }
      pintar();
    };
    pintar();
    return {
      el, tecla: (ev) => {
        const n = filas().length;
        if (ev.code === 'Escape') { cerrar(); return true; }
        if (ev.code === 'ArrowDown' || ev.code === 'KeyS') { sel = n ? (sel + 1) % n : 0; sonido('mover'); pintar(); return true; }
        if (ev.code === 'ArrowUp' || ev.code === 'KeyW') { sel = n ? (sel - 1 + n) % n : 0; sonido('mover'); pintar(); return true; }
        if (ev.code === 'ArrowLeft' || ev.code === 'ArrowRight' || ev.code === 'KeyA' || ev.code === 'KeyD') { modo = modo === 'comprar' ? 'vender' : 'comprar'; sel = 0; msg = ''; sonido('mover'); pintar(); return true; }
        if (CONF.has(ev.code) && !ev.repeat) { actuar(); return true; }
        return false;
      },
    };
  });
}

// ---------------------------------------------------------------- diario
export function diario(ui: UI, e: Estado, alCambiar: () => void): Promise<void> {
  return ui.ventana<void>((cerrar) => {
    const tabs = ['inventario', 'diario', 'recados', 'reputacion'] as const;
    let t: (typeof tabs)[number] = 'inventario', sel = 0, msg = '';
    const el = h('div', { class: 'panel' });
    const inv = () => Object.entries(e.inventario).filter(([, n]) => n! > 0) as [ObjetoId, number][];
    const pintar = () => {
      let c: HTMLElement;
      if (t === 'inventario') {
        const l = inv(); sel = Math.min(sel, Math.max(0, l.length - 1));
        c = h('div', {},
          h('div', { class: 'fila' },
            h('div', { class: 'col' }, h('h2', {}, `Monedas: ${e.monedas}`),
              l.length ? h('table', { class: 'lista' }, ...l.map(([o, n], i) => h('tr', { class: i === sel ? 'sel' : '', style: 'cursor:pointer', onclick: () => { sel = i; usar(); } }, h('td', {}, `${OBJETOS[o].nombre} ×${n}`), h('td', { class: 'nota' }, OBJETOS[o].uso)))) : h('div', { class: 'nota' }, 'No llevas nada.')),
            h('div', { class: 'col', style: 'max-width:38%' }, h('h2', {}, 'Necesidades'),
              ...([['Salud', e.necesidades.salud, 'rojo'], ['Hambre', e.necesidades.hambre, ''], ['Sed', e.necesidades.sed, 'azul'], ['Energía', e.necesidades.energia, 'verde']] as const).map(([k, v, cl]) => h('div', { class: 'stat' }, h('span', {}, k), barra(v, cl), h('span', {}, String(Math.round(v))))),
              h('h2', {}, 'Habilidades'),
              ...(Object.entries(e.stats) as [Stat, number][]).map(([k, v]) => h('div', { class: 'stat' }, h('span', {}, k[0].toUpperCase() + k.slice(1)), barra((v / 24) * 100), h('span', {}, String(v)))))),
          h('div', { class: 'nota', style: 'min-height:1.3em' }, msg || 'E sobre un objeto para usarlo (comer, beber, curarse).'));
      } else if (t === 'diario') {
        c = h('div', { style: 'max-height:calc(var(--u)*330);overflow:auto' }, ...[...e.diario].reverse().map((d) => h('div', { class: 'tarjeta' }, h('div', { class: 'nota' }, `Día ${d.dia} · ${FASES[d.fase]}`), h('div', { class: 'd' }, d.texto))));
      } else if (t === 'recados') {
        c = h('div', {}, ...e.recados.map((r) => h('div', { class: 'tarjeta' }, h('div', { class: 't' }, tituloRecado(e, r)),
          h('div', { class: 'd' }, `${r.estado === 'pendiente' ? 'Sin aceptar' : r.estado === 'aceptado' ? 'Aceptado' : r.estado === 'hecho' ? 'Cumplido' : 'Caducado'} · plazo: ${plazoTexto(r.limite)} · recompensa ${r.recompensa} · de ${npc(e, r.de).nombre}`))),
          h('h2', {}, 'Conflicto'), h('div', { class: 'tarjeta' }, h('div', { class: 'd' }, e.diario[0]?.texto ?? ''), h('div', { class: 'nota' }, e.conflicto.desenlace ? `Resuelto (${e.conflicto.desenlace === 'fallo' ? 'llegaste tarde' : 'desenlace ' + e.conflicto.desenlace})` : `Empeora el ${plazoTexto(e.conflicto.empeora)} · se pierde el ${plazoTexto(e.conflicto.limite)}`)));
      } else {
        const rep = e.reputacion;
        const vinc = Object.entries(e.vinculos).filter(([, v]) => v !== 0).sort((a, b) => b[1] - a[1]);
        c = h('div', { class: 'fila' },
          h('div', { class: 'col' }, h('h2', {}, 'Reputación'),
            ...([['Vecinos de la Veta', rep.vecinos], ['Autoridad', rep.autoridad], ['El Hob', rep.hob]] as const).map(([k, v]) => h('div', { class: 'stat' }, h('span', {}, k), barra(((v + 5) / 10) * 100, v >= 0 ? 'verde' : 'rojo'), h('span', {}, (v > 0 ? '+' : '') + v)))),
          h('div', { class: 'col' }, h('h2', {}, 'Vínculos'),
            vinc.length ? h('div', {}, ...vinc.map(([id, v]) => h('div', { class: 'stat' }, h('span', {}, npc(e, id).nombre), barra(((v + 3) / 6) * 100, v >= 0 ? 'verde' : 'rojo'), h('span', {}, (v > 0 ? '+' : '') + v)))) : h('div', { class: 'nota' }, 'Aún nadie te debe nada, ni tú a nadie.')));
      }
      el.replaceChildren(
        h('h1', {}, emblema(2), 'Diario', emblema(2)),
        h('div', { class: 'sub' }, `Día ${e.dia} · ${FASES[e.fase]} · ${e.jugador.nombre} · semilla ${e.semilla}`),
        h('div', { class: 'pestanas' }, ...tabs.map((k) => h('button', { class: t === k ? 'sel' : '', onclick: () => { t = k; pintar(); } }, { inventario: 'Inventario', diario: 'Diario', recados: 'Recados', reputacion: 'Reputación' }[k]))),
        c, h('div', { class: 'botones' }, h('span', { class: 'nota' }, '← → pestañas · Esc cerrar'), h('button', { class: 'btn sec', onclick: () => cerrar() }, 'Cerrar')));
    };
    const usar = () => {
      const l = inv()[sel]; if (!l) return;
      const err = consumir(e, l[0]);
      if (err) { msg = err; sonido('no'); } else { msg = `Usas: ${OBJETOS[l[0]].nombre}.`; sonido('ok'); alCambiar(); }
      pintar();
    };
    pintar();
    return {
      el, tecla: (ev) => {
        if (ev.code === 'Escape' || ev.code === 'KeyI' || ev.code === 'Tab') { cerrar(); return true; }
        if (ev.code === 'ArrowRight' || ev.code === 'KeyD') { t = tabs[(tabs.indexOf(t) + 1) % tabs.length]; sonido('mover'); pintar(); return true; }
        if (ev.code === 'ArrowLeft' || ev.code === 'KeyA') { t = tabs[(tabs.indexOf(t) + tabs.length - 1) % tabs.length]; sonido('mover'); pintar(); return true; }
        if (t === 'inventario') {
          const n = inv().length;
          if (ev.code === 'ArrowDown' || ev.code === 'KeyS') { sel = n ? (sel + 1) % n : 0; pintar(); return true; }
          if (ev.code === 'ArrowUp' || ev.code === 'KeyW') { sel = n ? (sel - 1 + n) % n : 0; pintar(); return true; }
          if (CONF.has(ev.code) && !ev.repeat) { usar(); return true; }
        }
        return false;
      },
    };
  });
}

// ---------------------------------------------------------------- mapa general (tecla M)
/** Lámina ATLAS con la marca «Estás aquí» y la lista de distritos. Solo consulta: no se viaja desde aquí. */
export function mapaGeneral(ui: UI, e: Estado, objetivo: string): Promise<void> {
  return ui.ventana<void>((cerrar) => {
    const ls = lugaresAtlas(e);
    let sel = Math.max(0, ls.findIndex((l) => l.estado === 'actual'));
    const pct = (l: LugarAtlas) => `left:${(l.x / ATLAS_W) * 100}%;top:${(l.y / ATLAS_H) * 100}%`;
    const aqui = ls.find((l) => l.estado === 'actual');
    const anillo = h('div', { class: 'anilloSel' });
    const lamina = h('div', { class: 'lamina' },
      h('img', { src: `${import.meta.env.BASE_URL}arte/ui/atlas.png`, alt: 'Mapa de Panem', draggable: 'false' }),
      aqui ? h('div', { class: 'aqui', style: pct(aqui) }, h('span', {}, 'Estás aquí')) : null, anillo);
    const filas = ls.map((l, i) => h('tr', { class: `e-${l.estado}`, style: 'cursor:pointer', onmouseenter: () => { sel = i; pintar(); } },
      h('td', {}, l.nombre, h('small', {}, ` · ${l.sector}`)), h('td', { class: 'nota' }, TEXTO_ESTADO[l.estado])));
    const lista = h('div', { class: 'listaMapa' }, h('table', { class: 'lista' }, ...filas));
    const pintar = () => {
      filas.forEach((f, i) => f.classList.toggle('sel', i === sel));
      anillo.setAttribute('style', pct(ls[sel]));
      filas[sel].scrollIntoView({ block: 'nearest' });
    };
    const el = h('div', { class: 'panel mapa' },
      h('h1', {}, 'Mapa de Panem'),
      h('div', { class: 'sub' }, aqui ? `Estás en ${aqui.n === 0 ? 'el Capitolio' : `el ${aqui.nombre}`}. ${destinoAtlas(e)}` : 'Estás en la arena: fuera de cualquier mapa.'),
      h('div', { class: 'fila' }, lamina, lista),
      h('div', { class: 'botones' }, h('span', { class: 'nota objetivo' }, objetivo), h('span', { class: 'nota' }, '↑ ↓ distritos · M / Esc cerrar'), h('button', { class: 'btn sec', onclick: () => cerrar() }, 'Cerrar')));
    pintar();
    return {
      el, tecla: (ev) => {
        if (ev.code === 'Escape' || ev.code === 'KeyM') { cerrar(); return true; }
        if (ev.code === 'ArrowDown' || ev.code === 'KeyS') { sel = (sel + 1) % ls.length; sonido('mover'); pintar(); return true; }
        if (ev.code === 'ArrowUp' || ev.code === 'KeyW') { sel = (sel - 1 + ls.length) % ls.length; sonido('mover'); pintar(); return true; }
        return false;
      },
    };
  });
}

// ---------------------------------------------------------------- Cosecha
export function panelCosecha(ui: UI, e: Estado, pj: Personajes, s: Sorteo): Promise<void> {
  return ui.ventana<void>((cerrar) => {
    const comp = npc(e, s.companero);
    const tarjetaTributo = (nombre: string, look: Look, linea: string) => {
      const r = pj.figura(look, 'frente_reposo', 3); r.className = 'retratoGrande';
      return h('div', { class: 'col tarjeta sel', style: 'text-align:center' }, r, h('div', { class: 't' }, nombre), h('div', { class: 'd' }, linea));
    };
    const total = s.pesos.reduce((a, b) => a + b.papeletas, 0);
    const el = h('div', { class: 'panel' },
      h('h1', {}, emblema(2), 'Tributos elegidos', emblema(2)),
      h('div', { class: 'sub' }, 'Distrito 12 · La Cosecha'),
      h('div', { class: 'fila' },
        tarjetaTributo(comp.nombre, comp.look, `${comp.papeletas} papeletas de ${total} en la urna`),
        tarjetaTributo(e.jugador.nombre, e.jugador.look, 'Tu nombre sale de la segunda urna')),
      h('h2', {}, 'La urna'),
      h('div', { class: 'nota' }, s.pesos.sort((a, b) => b.papeletas - a.papeletas).map((p) => `${p.nombre} ${p.papeletas}`).join(' · ')),
      h('div', { class: 'nota' }, 'Las teselas, las deudas y los lutos añaden papeletas: lo que pasó en el distrito cambia a quién le toca.'),
      h('div', { class: 'botones' }, h('span'), h('button', { class: 'btn', onclick: () => cerrar() }, 'Al tren')));
    sonido('campana');
    return { el, tecla: (ev) => { if (CONF.has(ev.code) && !ev.repeat) { cerrar(); return true; } return false; } };
  });
}

// ---------------------------------------------------------------- entrevista
export async function entrevista(ui: UI, e: Estado, retrato: (id: string) => HTMLCanvasElement | null) {
  const qs = preguntas(e);
  for (let i = 0; i < qs.length; i++) {
    const q = qs[i];
    const ops = q.respuestas.map((r, j) => ({ texto: r.texto, accion: String(j) }));
    const v = await ui.dialogo({ estilo: 'A', lineas: [{ quien: 'presentador', texto: q.texto }], opciones: ops }, (id) => (id === 'presentador' ? 'Presentador del Capitolio' : id), () => null, retrato);
    responder(e, i, Number(v ?? 0));
    sonido(q.respuestas[Number(v ?? 0)].favor >= 2 ? 'exito' : 'ok');
  }
  const ed = e.edicion!;
  await ui.dialogo({ estilo: 'A', lineas: [{ quien: 'presentador', texto: `¡Un aplauso para ${e.jugador.nombre}, del Distrito 12! (favor del público: ${ed.entrevista?.favor ?? 0})` }] }, () => 'Presentador del Capitolio', () => null, retrato);
}

// ---------------------------------------------------------------- exhibición
export async function exhibicion(ui: UI, e: Estado) {
  const ed = e.edicion!;
  const n = await mjBarra(ui, { titulo: 'Exhibición ante el jurado', instr: 'Cinco ejercicios. Pulsa E en la zona verde: cuanto más centrado, mejor.', golpes: 5, velocidad: 1.0, semilla: `${e.semilla}:exh:${ed.intentos}` });
  const ex = exhibir(e, n);
  await ui.ventana<void>((cerrar) => {
    const el = h('div', { class: 'panel' },
      h('h1', {}, emblema(2), 'Exhibición', emblema(2)),
      h('div', { class: 'sub' }, `Aciertos: ${Math.round(n * 100)}% · nota del jurado ${ex.nota.toFixed(1)} / 12`),
      h('div', { class: 'fila' }, ...ex.jurado.map((j, i) => h('div', { class: 'col tarjeta', style: 'text-align:center' }, h('div', { class: 'nota' }, `Jurado ${i + 1}`), h('div', { class: 't', style: 'font-size:calc(var(--u)*34)' }, j.toFixed(1))))),
      h('h2', {}, 'Patrocinadores'),
      ...PATROCINADORES.map((p) => {
        const si = ed.patrocinadores.includes(p.id);
        return h('div', { class: `tarjeta${si ? ' sel' : ''}` }, h('div', { class: 't' }, `${si ? '✔' : '✖'} ${p.nombre}`), h('div', { class: 'd' }, `Le gusta un tono ${p.gusta}. Exige ${p.umbral}. Regalos: ${p.regalo.map((o) => OBJETOS[o].nombre).join(', ')}.`));
      }),
      h('div', { class: 'botones' }, h('span'), h('button', { class: 'btn', onclick: () => cerrar() }, 'Continuar')));
    sonido(ed.patrocinadores.length ? 'exito' : 'fallo');
    return { el, tecla: (ev) => { if (CONF.has(ev.code) && !ev.repeat) { cerrar(); return true; } return false; } };
  });
}

// ---------------------------------------------------------------- objeto personal
export async function objetoPersonal(ui: UI, e: Estado) {
  const l = objetosElegibles(e);
  const o = await ui.elegir(l.map((x) => ({ texto: OBJETOS[x].nombre, valor: x, sub: OBJETOS[x].uso + (x === 'cuerda' && e.flags.regalo_familia === 'cuerda' ? ' (regalo de la familia rescatada)' : '') })), { titulo: 'Elige tu objeto personal para la arena', centro: true });
  elegirObjeto(e, o!);
  e.inventario[o!] = (e.inventario[o!] ?? 0) + 1;
}

// ---------------------------------------------------------------- combate
export interface VistaCombate { c: Combate; t: Tributo; saludMax: number; }

/** Panel del combate por turnos. Devuelve la acción del jugador ('atacar' lleva precisión). */
export function panelCombate(ui: UI, e: Estado, pj: Personajes, v: VistaCombate): Promise<{ accion: 'atacar' | 'defender' | 'huir' | { objeto: ObjetoId }; precision: number }> {
  return (async () => {
    const curas = (Object.keys(e.inventario) as ObjetoId[]).filter((o) => OBJETOS[o].cura || OBJETOS[o].comida || OBJETOS[o].bebida);
    const info = h('div', { class: 'panel combate', style: 'top:auto;transform:translateX(-50%);bottom:3%;width:62%' },
      h('div', { class: 'fila', style: 'align-items:center' },
        (() => { const r = pj.retrato(e.jugador.look, 2); r.style.imageRendering = 'pixelated'; return r; })(),
        h('div', { class: 'col' }, h('div', { class: 't' }, e.jugador.nombre), barra(e.necesidades.salud, 'rojo')),
        h('div', { class: 't', style: 'font-size:calc(var(--u)*22);color:var(--oro2)' }, 'VS'),
        h('div', { class: 'col' }, h('div', { class: 't' }, `${v.t.nombre} · D${v.t.distrito}`), barra((v.c.saludRival / v.saludMax) * 100, 'rojo')),
        (() => { const r = pj.retrato(v.t.look, 2); return r; })()),
      h('div', { class: 'log' }, ...v.c.log.slice(-3).map((l) => h('div', {}, l))));
    const m = ui.abrir({ el: info });
    const accion = await ui.elegir<string>([
      { texto: 'Atacar', valor: 'atacar', sub: 'Pulsa E en el momento justo' },
      { texto: 'Cubrirse', valor: 'defender', sub: 'Recibes menos daño y recuperas aliento' },
      { texto: 'Usar objeto', valor: 'objeto', bloqueada: curas.length ? undefined : 'No llevas nada útil' },
      { texto: 'Huir', valor: 'huir', sub: `Agilidad ${e.stats.agilidad} contra ${v.t.stats.agilidad}` },
    ]);
    ui.cerrar(m);
    if (accion === 'atacar') {
      const p = await mjBarra(ui, { titulo: 'Golpe', instr: 'E en la zona verde.', golpes: 1, velocidad: 1.4, zona: 0.2 });
      return { accion: 'atacar' as const, precision: p };
    }
    if (accion === 'objeto') {
      const o = await ui.elegir(curas.map((x) => ({ texto: `${OBJETOS[x].nombre} ×${e.inventario[x]}`, valor: x, sub: OBJETOS[x].uso })), { cancelable: true });
      if (o) return { accion: { objeto: o }, precision: 0 };
      return { accion: 'defender' as const, precision: 0 };
    }
    return { accion: accion as 'defender' | 'huir', precision: 0 };
  })();
}

// ---------------------------------------------------------------- resultados
export function resultadoArena(ui: UI, e: Estado, res: 'victoria' | 'derrota', registro: string[]): Promise<void> {
  return ui.ventana<void>((cerrar) => {
    const ed = e.edicion!;
    const el = h('div', { class: 'panel estrecho' },
      h('h1', {}, res === 'victoria' ? '¡Victoria!' : 'Has caído'),
      h('div', { class: 'sub' }, res === 'victoria' ? 'Vuelves al Distrito 12. El paso hacia el 11 espera.' : `Vuelves a la preparación. El sorteo se conserva: ${npc(e, ed.companero).nombre} sigue siendo tu compañero/a.`),
      h('div', { style: 'max-height:calc(var(--u)*220);overflow:auto' }, ...registro.slice(-10).map((r) => h('div', { class: 'nota' }, '· ' + r))),
      h('div', { class: 'botones' }, h('span', { class: 'nota' }, `Intento ${ed.intentos + 1}`), h('button', { class: 'btn', onclick: () => cerrar() }, 'Continuar')));
    sonido(res === 'victoria' ? 'exito' : 'fallo');
    return { el, tecla: (ev) => { if (CONF.has(ev.code) && !ev.repeat) { cerrar(); return true; } return false; } };
  });
}

export function finCapitulo(ui: UI, e: Estado): Promise<void> {
  return ui.ventana<void>((cerrar) => {
    const c = e.conflicto, ed = e.edicion!;
    const fam = c.familia === 'distrito' ? (DISTRITOS[e.distrito ?? 12]?.conflictos.find((p) => p.id === c.plantilla)?.titulo ?? '') : { derrumbe: 'Derrumbe en la galería tres', medicinas: 'Medicinas para un enfermo', pan: 'La deuda del pan' }[c.familia];
    const des = c.desenlace === 'fallo' ? 'Llegaste tarde.' : (e.diario.find((d) => /Sacaste|Firmaste|Llevaste|Presentaste|Pagaste|Trabajaste|Acompañaste/.test(d.texto))?.texto ?? '');
    const vinc = Object.entries(e.vinculos).filter(([, v]) => v !== 0).sort((a, b) => Math.abs(b[1]) - Math.abs(a[1])).slice(0, 5);
    const el = h('div', { class: 'panel' },
      h('h1', {}, emblema(2), (e.distrito ?? 12) === 12 ? 'Fin del capítulo 1' : `Fin del capítulo del Distrito ${e.distrito}`, emblema(2)),
      h('div', { class: 'sub' }, `El tren hacia ${nombreDistrito(siguienteDistrito(e.distrito ?? 12))} sale con las primeras luces. Se abre el acceso.`),
      h('div', { class: 'fila' },
        h('div', { class: 'col' },
          h('h2', {}, fam), h('div', { class: 'd' }, des),
          h('h2', {}, 'La edición'), h('div', { class: 'd' }, `Compañero/a: ${npc(e, ed.companero).nombre}${ed.rivales.find((t) => t.npc)?.aliado ? ' (aliado)' : ''}. Patrocinadores: ${ed.patrocinadores.map((id) => PATROCINADORES.find((p) => p.id === id)!.nombre).join(', ') || 'ninguno'}. Intentos: ${ed.intentos + 1}.`),
          h('h2', {}, 'El regreso'), h('div', { class: 'd' }, e.diario.filter((d) => /verja|salvoconducto|aguja|peaje/i.test(d.texto)).slice(-1)[0]?.texto ?? '')),
        h('div', { class: 'col' },
          h('h2', {}, 'Reputación'),
          ...([['Vecinos', e.reputacion.vecinos], ['Autoridad', e.reputacion.autoridad], ['Hob', e.reputacion.hob]] as const).map(([k, v]) => h('div', { class: 'stat' }, h('span', {}, k), barra(((v + 5) / 10) * 100, v >= 0 ? 'verde' : 'rojo'), h('span', {}, (v > 0 ? '+' : '') + v))),
          h('h2', {}, 'Vínculos'), ...vinc.map(([id, v]) => h('div', { class: 'stat' }, h('span', {}, npc(e, id).nombre), barra(((v + 3) / 6) * 100, v >= 0 ? 'verde' : 'rojo'), h('span', {}, (v > 0 ? '+' : '') + v))))),
      h('div', { class: 'botones' }, h('span', { class: 'nota' }, `Semilla ${e.semilla}`), h('button', { class: 'btn', onclick: () => cerrar() }, hayDistrito(siguienteDistrito(e.distrito ?? 12)) ? 'Subir al tren' : 'Volver al menú')));
    sonido('exito');
    return { el };
  });
}
