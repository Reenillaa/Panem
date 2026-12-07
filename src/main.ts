// Panem · capítulo 1. Bucle del juego: mapas del 12 e interiores, NPC con rutinas, diálogos C y A,
// tiendas, recados, conflicto con dos desenlaces, Cosecha, preparación, entrevista, exhibición,
// arena en tiempo real con combate por turnos, regreso y paso al Distrito 11. Guardado local o en cuenta.
import '@fontsource/pixelify-sans/400.css';
import '@fontsource/pixelify-sans/600.css';
import '@fontsource/alegreya/500.css';
import '@fontsource/alegreya/700.css';
import './ui/estilo.css';
import './ui/laminas.css';
import { View, VIEW_W, VIEW_H, rasterToCanvas } from './engine/view';
import { Input, DirKey } from './engine/input';
import { Walker } from './engine/walker';
import { Raster } from './art/raster';
import { TILE } from './art/d12';
import { paracaidas } from './art/arena';
import { Rng, derive } from './core/rng';
import { Personajes, Look } from './personajes';
import { cargarArte, arte } from './engine/arte';
import { UI, h, barra } from './ui/ui';
import { sonido } from './ui/sonido';
import * as P from './ui/pantallas';
import * as MJ from './ui/minijuegos';
import type { MapaDef } from './world/mapa';
import { esSolido, salidaPorBorde } from './world/mapa';
import { construirRuta12 } from './world/rutas';
import { construirD12 } from './world/d12';
import { construirInterior } from './world/interiores';
import { construirArena, piezaSuministro } from './world/arenaMapa';
import { dibujablesMapa, dibujarSuelo, dibujarLuz, dibujarHalos, Dibujable } from './world/render';
import type { Estado, Npc, Tributo } from './game/estado';
import { FASES, OBJETOS } from './game/datos';
import * as Hi from './game/historia';
import * as Pi from './game/pistas';
import * as Dx from './game/capitulos';
import { DISTRITOS, hayDistrito, siguienteDistrito, nombreDistrito } from './game/distritos';
import { construirMapaDistrito } from './world/distritos';
import * as Ed from './game/edicion';
import * as Ar from './game/arena';
import * as Co from './game/combate';
import { Guardado, AdaptadorLocal, AdaptadorCuenta, api, Usuario } from './guardado';

const FASE_S = 150;                 // segundos reales por fase en el 12
const DELTA: Record<DirKey, [number, number]> = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
const OPUESTA: Record<DirKey, DirKey> = { up: 'down', down: 'up', left: 'right', right: 'left' };
const NOMBRES_ESP: Record<string, string> = { narrador: '', tablon: 'Tablón de anuncios', presentador: 'Presentador del Capitolio', escolta: 'Escolta del Capitolio', mentor: 'Mentor' };

interface Actor { id: string; w: Walker; npc?: Npc; tributo?: Tributo; ancla: [number, number]; espera: number; pasea: boolean; }

function sombra() {
  const r = new Raster(30, 8);
  for (let y = 0; y < 8; y++) for (let x = 0; x < 30; x++) { const d = ((x - 14.5) / 15) ** 2 + ((y - 3.5) / 4) ** 2; if (d < 1) r.set(x, y, '#00000059'); }
  return rasterToCanvas(r);
}

class Juego {
  /** Corazón sobre quien recibe un recado (fila 4: «Usar / Entregar»), con la hora en que se dio. */
  corazones = new Map<string, number>();
  view: View; input = new Input(); ui: UI;
  pj!: Personajes;
  e: Estado | null = null;
  mapa!: MapaDef;
  yo!: Walker;
  actores: Actor[] = [];
  cam = { x: 0, y: 0 }; zoom = 1;
  t = 0;
  flujo = 0;                       // >0 mientras corre una secuencia (diálogo, minijuego, escena)
  modo: 'menu' | 'juego' = 'menu';
  sombraC = sombra();
  paraC = rasterToCanvas(paracaidas().r);
  guardado!: Guardado;
  usuario: Usuario | null = null;
  servidor = false;
  arena: { a: Ar.Arena; r: Rng; regalos: { o: string; t: number }[] } | null = null;
  pasear = new Rng('paseo');
  ultimaFase = -1;
  pendienteGuardar = false;

  constructor() {
    this.view = new View(document.getElementById('juego')!);
    this.ui = new UI(this.view);
  }

  // ---------------------------------------------------------------- arranque
  async iniciar() {
    [this.pj] = await Promise.all([Personajes.cargar(), cargarArte('d12c'), cargarArte('ui'), cargarArte('arena'), cargarArte('d11'), cargarArte('d10'), cargarArte('d9')]);
    this.servidor = await api.disponible();
    this.usuario = this.servidor ? await api.yo() : null;
    this.prepararGuardado();
    requestAnimationFrame((t) => this.frame(t));
    const q = new URLSearchParams(location.search);
    if (import.meta.env.DEV) (window as any).__juego = this;   // capturas de prueba (solo en desarrollo)
    if (q.get('nueva')) { await this.empezar({ nombre: q.get('nombre') ?? 'Ceniza', origen: q.get('origen') ?? 'veta', look: { base: 'a1', aspecto: {} }, semilla: q.get('nueva')! }, !q.has('sinintro')); return; }
    this.menu();
  }

  prepararGuardado() {
    const ad = this.usuario ? new AdaptadorCuenta() : new AdaptadorLocal();
    this.guardado = new Guardado(ad, (mia, otra) => P.conflictoGuardado(this.ui, mia, otra), (m) => this.ui.aviso(`No se pudo guardar: ${m}`, 'info'));
  }

  async menu() {
    this.modo = 'menu'; this.arena = null;
    this.ui.cerrarTodo(); this.ui.hud.classList.add('oculto');
    // fondo: el 12 de verdad, al atardecer, junto a la vía (lámina MENU)
    const fondo = Hi.nuevaPartida('MENU-12', { nombre: '', origen: 'veta', look: { base: 'a1', aspecto: {} }, mapa: 'd12', x: 50, y: 42, dir: 'up' });
    fondo.fase = 2; fondo.capitulo = 'regreso';
    this.e = null;
    this.mapa = construirD12(fondo);
    this.yo = this.walker({ base: 'a1', aspecto: {} }, 51, 43);
    this.yo.dir = 'right';
    this.actores = [];
    (this as any).fondoMenu = fondo;
    let ranura = null;
    try { ranura = await this.guardado.cargar(); } catch (err) { this.ui.aviso(String(err)); }
    const op = await P.menuPrincipal(this.ui, { hayPartida: !!ranura && ranura.estado.capitulo !== 'completo', usuario: this.usuario, servidor: this.servidor });
    if (op === 'continuar' && ranura) { this.cargar(ranura.estado); return; }
    if (op === 'nueva') {
      const c = await P.editor(this.ui, this.pj);
      await this.empezar(c, true);
      return;
    }
    if (op === 'cuenta') {
      await P.formCuenta(this.ui, this.usuario, {
        entrar: async (u, c) => { const r = await api.entrar(u, c); if (r.usuario) { this.usuario = r.usuario; this.prepararGuardado(); } return r.error ?? null; },
        registro: async (u, c) => { const r = await api.registro(u, c); if (r.usuario) { this.usuario = r.usuario; this.prepararGuardado(); await this.subirLocal(); } return r.error ?? null; },
        salir: async () => { await api.salir(); this.usuario = null; this.prepararGuardado(); },
      });
    }
    if (op === 'ajustes') await P.ajustes(this.ui);
    this.menu();
  }

  /** Al crear cuenta, la partida local pasa a la cuenta. */
  async subirLocal() {
    const local = await new AdaptadorLocal().cargar();
    if (!local) return;
    const r = await this.guardado.adaptador.guardar(local.estado, 0);
    if (r.ok) this.ui.aviso('Tu partida local se ha guardado en la cuenta.');
  }

  async empezar(c: P.Creacion, intro: boolean) {
    const e = Hi.nuevaPartida(c.semilla, { nombre: c.nombre, origen: c.origen, look: c.look, mapa: 'casa', x: 4, y: 4, dir: 'down' });
    this.guardado.revision = (await this.guardado.adaptador.cargar().catch(() => null))?.revision ?? 0;
    await this.cargar(e);
    if (intro) {
      this.flujo++;
      const madre = Hi.porRol(e, 'madre');
      await this.decir({ estilo: 'A', lineas: [
        { quien: 'narrador', texto: `Distrito 12. Faltan dos días para la Cosecha.` },
        { quien: 'narrador', texto: e.diario[0].texto },
        { quien: madre.id, texto: 'Ve a ver qué pasa. Y vuelve antes de que anochezca.' },
      ] });
      this.ui.aviso('Flechas o WASD: andar · E: hablar y usar · I: diario · M: mapa · Esc: menú', 'info', 7000);
      this.flujo--;
    }
    this.guardar();
  }

  async cargar(e: Estado) {
    this.e = e; this.modo = 'juego';
    this.ui.cerrarTodo();
    this.ultimaFase = e.dia * 4 + e.fase;
    if (e.capitulo === 'arena') { Ed.reintentar(e); e.jugador.mapa = 'centro'; e.jugador.x = 9; e.jugador.y = 9; this.ui.aviso('La arena no se guarda a medias: vuelves a la preparación.'); }
    if (e.capitulo === 'cosecha') e.capitulo = Dx.enDistrito(e) ? 'distrito' : 'd12';
    if (e.capitulo === 'entrevista' || e.capitulo === 'exhibicion') e.capitulo = 'prep';
    await this.irA(e.jugador.mapa, e.jugador.x, e.jugador.y, e.jugador.dir, false);
    this.ui.hud.classList.remove('oculto');
    if (e.capitulo === 'prep' && e.edicion && !e.edicion.huecos) this.finPreparacion();
  }

  // ---------------------------------------------------------------- mapas y actores
  walker(look: Look, x: number, y: number, bloq?: (x: number, y: number) => boolean, jugador = false) {
    return new Walker(jugador ? this.pj.hojaJugador(look) : this.pj.hoja(look), x, y, TILE, bloq ?? ((a, b) => this.bloqueado(a, b)));
  }

  ocupadaPorActor(x: number, y: number, salvo?: Walker) {
    return this.actores.some((a) => a.w !== salvo && ((a.w.tx === x && a.w.ty === y) || (a.w.moving && a.w.to.x === x && a.w.to.y === y)));
  }
  bloqueado(x: number, y: number) {
    if (esSolido(this.mapa, x, y) || this.ocupadaPorActor(x, y)) return true;
    if (this.arena) return this.arena.a.agentes.some((g) => g.id !== 'jugador' && g.vivo && g.x === x && g.y === y);
    return false;
  }

  construir(id: string): MapaDef {
    const e = this.e!;
    if (id === 'd12') return construirD12(e);
    if (id === 'arena') return construirArena(this.arena!.a);
    if (id === 'ruta12') return construirRuta12();
    const md = construirMapaDistrito(id, e); if (md) return md;
    return construirInterior(id, e) ?? construirD12(e);
  }

  async irA(id: string, x: number, y: number, dir: DirKey, fundido = true) {
    const e = this.e!;
    if (fundido) { this.flujo++; sonido('puerta'); await this.ui.fundido(220); }
    e.jugador.mapa = id; e.jugador.x = x; e.jugador.y = y; e.jugador.dir = dir;
    this.mapa = this.construir(id);
    this.yo = this.walker(e.jugador.look, x, y, undefined, true);
    this.yo.dir = dir;
    this.yo.onArrive = (tx, ty) => this.alLlegar(tx, ty);
    this.poblar();
    this.centrarCamara(true);
    if (fundido) { await this.ui.fundido(220, 'claro'); this.flujo--; }
    this.ui.nombreZona(this.mapa.nombre);
    this.pedirGuardado();
  }

  /** Reconstruye el mapa actual (cambios visibles por decisiones) sin mover a nadie. */
  rehacerMapa() {
    if (!this.e || this.mapa.id === 'arena') return;
    const id = this.mapa.id;
    this.mapa = this.construir(id);
  }

  punto(nombre: string): [number, number, DirKey?] | null {
    return this.mapa.puntos[nombre] ?? null;
  }
  libreCerca(x: number, y: number): [number, number] {
    const vistos = new Set<number>(), cola: [number, number][] = [[x, y]];
    while (cola.length) {
      const [cx, cy] = cola.shift()!;
      const k = cy * this.mapa.w + cx;
      if (vistos.has(k)) continue; vistos.add(k);
      if (!esSolido(this.mapa, cx, cy) && !this.ocupadaPorActor(cx, cy) && !(this.yo && this.yo.tx === cx && this.yo.ty === cy) && !this.mapa.puertas.has(k)) return [cx, cy];
      if (vistos.size > 200) break;
      for (const [dx, dy] of [[0, 1], [1, 0], [-1, 0], [0, -1]]) { const nx = cx + dx, ny = cy + dy; if (nx >= 0 && ny >= 0 && nx < this.mapa.w && ny < this.mapa.h) cola.push([nx, ny]); }
    }
    return [x, y];
  }

  nuevoActor(id: string, look: Look, x: number, y: number, dir: DirKey | undefined, extra: Partial<Actor>) {
    const [fx, fy] = this.libreCerca(x, y);
    const hoja = extra.npc ? this.pj.hojaNpc(extra.npc) : this.pj.hoja(look);
    const w: Walker = new Walker(hoja, fx, fy, TILE, (a, b) => esSolido(this.mapa, a, b) || this.ocupadaPorActor(a, b, w) || (this.yo.tx === a && this.yo.ty === b) || (this.yo.moving && this.yo.to.x === a && this.yo.to.y === b) || this.mapa.puertas.has(b * this.mapa.w + a));
    w.dir = dir ?? 'down'; w.stepTime = 0.34;
    const act: Actor = { id, w, ancla: [fx, fy], espera: 1 + this.pasear.next() * 3, pasea: false, ...extra };
    this.actores.push(act);
    return act;
  }

  poblar() {
    const e = this.e!;
    this.actores = [];
    if (this.mapa.id === 'arena') {
      for (const g of this.arena!.a.agentes) {
        if (g.id === 'jugador' || !g.vivo) continue;
        const t = e.edicion!.rivales.find((x) => x.id === g.id)!;
        const w = this.walker(t.look, g.x, g.y, () => false);
        w.stepTime = 0.3;
        this.actores.push({ id: g.id, w, tributo: t, ancla: [g.x, g.y], espera: 0, pasea: false });
      }
      return;
    }
    if (this.mapa.id === 'centro' && e.edicion) {
      e.edicion.rivales.forEach((t, i) => { const p = this.punto(`centro_rival_${i}`); if (p) this.nuevoActor(t.id, t.look, p[0], p[1], p[2], { tributo: t }); });
      const m = Hi.porRol(e, 'mentor'); const p = this.punto('centro_mentor');
      if (p) this.nuevoActor(m.id, m.look, p[0], p[1], p[2], { npc: m });
      return;
    }
    if (e.capitulo === 'cosecha' && this.mapa.id === 'd12') {
      const jovenes = e.npcs.filter((n) => n.presente && n.rol !== 'alcalde' && n.rol !== 'agente');
      jovenes.forEach((n, i) => this.nuevoActor(n.id, n.look, 41 + (i % 12) + (i >= 12 ? 0 : 0), 25 + Math.floor(i / 12) * 2 + (n.joven ? 0 : 3), 'up', { npc: n }));
      const al = Hi.porRol(e, 'alcalde'), ag = Hi.porRol(e, 'agente');
      this.nuevoActor(al.id, al.look, 47, 20, 'down', { npc: al });
      this.nuevoActor(ag.id, ag.look, 44, 22, 'down', { npc: ag });
      return;
    }
    if (e.capitulo === 'cosecha' && Dx.enDistrito(e) && this.mapa.id === Dx.defDe(e).mapa) {
      const fila = this.punto('cosecha_fila'), al = this.punto('cosecha_alcalde');
      const gente = e.npcs.filter((n) => n.presente && n.rol !== 'alcalde');
      if (fila) gente.forEach((n, i) => this.nuevoActor(n.id, n.look, fila[0] + (i % 10) - 5, fila[1] + Math.floor(i / 10) * 2 + (n.joven ? 0 : 3), 'up', { npc: n }));
      const alc = Hi.porRol(e, 'alcalde'); if (al) this.nuevoActor(alc.id, alc.look, al[0], al[1], 'down', { npc: alc });
      return;
    }
    for (const n of e.npcs) {
      if (!n.presente) continue;
      let pt = n.rutina[e.fase];
      if (pt.startsWith('casa:')) { const otro = e.npcs.find((x) => x.id === pt.slice(5)); pt = `casa:${otro ? otro.casa : 0}`; }
      const p = this.punto(pt);
      if (!p) continue;
      const fijo = ['panadero', 'enfermera', 'alcalde', 'comerciante', 'mentor', 'madre', 'tendero', 'viverista', 'maestro', 'ferroviario', 'veterinario', 'pastor', 'molinero', 'contable'].includes(n.rol) || pt.endsWith('camilla');
      this.nuevoActor(n.id, n.look, p[0], p[1], p[2], { npc: n, pasea: !fijo && this.mapa.exterior });
    }
  }

  // ---------------------------------------------------------------- bucle
  last = 0;
  frame(now: number) {
    const dt = Math.min(0.05, (now - (this.last || now)) / 1000); this.last = now; this.t += dt;
    this.actualizar(dt);
    this.dibujar();
    this.input.endFrame();
    requestAnimationFrame((t) => this.frame(t));
  }

  get libre() { return this.modo === 'juego' && !this.ui.ocupado && this.flujo === 0; }

  actualizar(dt: number) {
    const e = this.e;
    const libre = this.libre;
    const quiere = libre ? this.input.dir() : null;
    if (quiere && !this.yo.moving) {   // salir andando por el borde del mapa hacia el mapa vecino
      const sal = salidaPorBorde(this.mapa, this.yo.tx, this.yo.ty, quiere);
      if (sal) { this.secuencia(() => this.irA(sal.mapa, sal.x, sal.y, sal.dir)); return; }
    }
    this.yo.update(dt, quiere);
    // actores
    for (const a of this.actores) {
      if (this.arena) { this.moverTributo(a, dt); continue; }
      let want: DirKey | null = null;
      if (a.pasea && libre) {
        a.espera -= dt;
        if (a.espera <= 0 && !a.w.moving) {
          const d = this.pasear.pick<DirKey>(['up', 'down', 'left', 'right']);
          const [dx, dy] = DELTA[d];
          if (Math.abs(a.w.tx + dx - a.ancla[0]) + Math.abs(a.w.ty + dy - a.ancla[1]) <= 2 && this.pasear.chance(0.6)) want = d;
          else if (!a.w.moving) a.w.dir = this.pasear.pick<DirKey>(['down', 'left', 'right']);
          a.espera = 1.5 + this.pasear.next() * 3.5;
        }
      }
      a.w.update(dt, want);
    }
    this.ui.pista(libre && e ? this.pistaActual() : null);
    if (!e || this.modo !== 'juego') return;
    if (libre) {
      if (this.input.take('KeyE', 'Space', 'Enter', 'NumpadEnter')) this.interactuar();
      else if (this.input.take('KeyI', 'Tab')) this.secuencia(() => P.diario(this.ui, e, () => this.hud()));
      else if (this.input.take('KeyM')) { if (this.arena) this.ui.aviso('En la arena no hay mapa: solo bosque y el cielo del Capitolio.'); else this.secuencia(() => P.mapaGeneral(this.ui, e, this.objetivo())); }
      else if (this.input.take('Escape')) this.secuencia(() => this.pausa());
    }
    // tiempo en el 12
    if (libre && (Dx.explorando(e) || e.capitulo === 'regreso') && this.mapa.id !== 'arena') {
      e.reloj += dt;
      if (e.reloj >= FASE_S) { e.reloj = 0; this.procesar({ avisos: Hi.avanzar(e, 1) }); }
    }
    if (this.arena && libre) this.tickArena(dt);
    if (this.pendienteGuardar && libre) { this.pendienteGuardar = false; this.guardar(); }
    this.hud();
  }

  /** Qué hará E con lo que hay delante (misma lógica que interactuar) o la puerta a la que miras. */
  pistaActual(): string | null {
    if (this.yo.moving || !this.e) return null;
    const [fx, fy] = this.frente();
    const [dx, dy] = DELTA[this.yo.dir];
    let a = this.actorEn(fx, fy);
    if (!a && this.mapa.mostrador.has(fy * this.mapa.w + fx)) a = this.actorEn(fx + dx, fy + dy);
    if (a) {
      const id = a.npc?.id ?? a.tributo?.id;
      if (!id) return null;
      if (this.arena && a.tributo) return `E · Encarar a ${a.tributo.nombre}`;
      return Pi.textoPista({ tipo: 'hablar', nombre: this.nombre(id) });
    }
    const uso = this.mapa.usos.get(fy * this.mapa.w + fx) ?? this.mapa.usos.get(this.yo.ty * this.mapa.w + this.yo.tx);
    if (uso) return Pi.textoPista({ tipo: 'uso', uso });
    if (this.mapa.puertas.has(fy * this.mapa.w + fx)) {
      const flecha = { up: '↑', down: '↓', left: '←', right: '→' }[this.yo.dir];
      return `${flecha} ${Pi.textoPista({ tipo: 'puerta', interior: !!this.mapa.interior })}`;
    }
    return null;
  }

  centrarCamara(inst = false) {
    const f = this.yo.feet();
    let zt = 1;
    for (const z of this.mapa.zonasZoom) if (this.yo.tx >= z.x && this.yo.ty >= z.y && this.yo.tx < z.x + z.w && this.yo.ty < z.y + z.h) zt = z.z;
    if (this.e?.capitulo === 'cosecha') zt = 0.8;
    if (this.mapa.interior) zt = 1.5;   // interiores como las viñetas: 1 píxel de arte = 3 unidades, nítido
    this.zoom = inst ? zt : this.zoom + (zt - this.zoom) * 0.06;
    if (Math.abs(this.zoom - zt) < 0.004) this.zoom = zt;
    // zoom en pasos que mantienen el píxel nítido (1, 0.9, 0.8 con escala física entera)
    this.view.zoom = Math.round(this.zoom * 20) / 20;
    const vw = this.view.worldW, vh = this.view.worldH, mw = this.mapa.w * TILE, mh = this.mapa.h * TILE;
    const arriba = this.mapa.interior ? -TILE : 0;   // la pared del fondo sube una casilla por encima del mapa
    const tx = mw <= vw ? (mw - vw) / 2 : Math.max(0, Math.min(mw - vw, f.x - vw / 2));
    const ty = mh - arriba <= vh ? arriba + (mh - arriba - vh) / 2 : Math.max(arriba, Math.min(mh - vh, f.y - 32 - vh / 2));
    if (inst) { this.cam.x = tx; this.cam.y = ty; }
    else { this.cam.x += (tx - this.cam.x) * 0.2; this.cam.y += (ty - this.cam.y) * 0.2; if (Math.abs(tx - this.cam.x) < 0.5) this.cam.x = tx; if (Math.abs(ty - this.cam.y) < 0.5) this.cam.y = ty; }
  }

  dibujar() {
    if (!this.mapa) return;
    if (this.modo === 'menu') { this.cam.x = 9 * TILE + Math.sin(this.t * 0.04) * 160; this.cam.y = 19 * TILE; this.view.zoom = 1; }
    else this.centrarCamara();
    const ctx = this.view.ctx;
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = '#0d0b0c'; ctx.fillRect(0, 0, this.view.canvas.width, this.view.canvas.height);
    this.view.begin(this.cam.x, this.cam.y);
    dibujarSuelo(ctx, this.mapa);
    const vis = { x: this.cam.x - TILE * 3, y: this.cam.y - TILE * 3, w: this.view.worldW + TILE * 6, h: this.view.worldH + TILE * 8 };
    const capas = dibujablesMapa(this.mapa, this.t, vis);
    const lista: Dibujable[] = [...capas.mundo];
    const pj = (w: Walker) => ({ get baseY() { return w.feet().y; }, draw: (c: CanvasRenderingContext2D) => { const f = w.feet(); c.drawImage(this.sombraC, Math.round(f.x - 15), Math.round(f.y - 5)); w.draw(c); } });
    lista.push(pj(this.yo));
    for (const a of this.actores) lista.push(pj(a.w));
    if (this.arena) {
      for (const s of this.arena.a.suministros) { const p = piezaSuministro(s.o); const c = rasterToCanvas(p.r); lista.push({ baseY: (s.y + 1) * TILE - 2, draw: (cx) => cx.drawImage(c, s.x * TILE + (TILE - c.width) / 2, s.y * TILE + p.oy) }); }
      for (const g of this.arena.regalos) {
        const k = Math.min(1, (this.t - g.t) / 1.6), f = this.yo.feet();
        lista.push({ baseY: 1e8, draw: (cx) => cx.drawImage(this.paraC, f.x - 20, f.y - 120 - (1 - k) * 260) });
      }
      this.arena.regalos = this.arena.regalos.filter((g) => this.t - g.t < 2.2);
    }
    for (const d of capas.suelo) d.draw(ctx);
    lista.sort((a, b) => a.baseY - b.baseY).forEach((d) => d.draw(ctx));
    for (const d of capas.techo) d.draw(ctx);
    if (this.e && !this.arena && this.modo === 'juego') this.dibujarAvisos(ctx);
    // luz: noche en el 12 o en la arena, galería a oscuras con lámpara
    const e = this.e ?? (this as any).fondoMenu as Estado;
    let noche = 0;
    if (this.arena) noche = this.arena.a.noche ? 0.55 : 0;
    else if (e) noche = e.fase === 3 ? 0.5 : e.fase === 2 ? 0.14 : 0;
    const f = this.yo.feet();
    const luz = this.mapa.id === 'galeria' ? { x: f.x, y: f.y - 30, r: this.e && Hi.tiene(this.e, 'lampara') ? 150 : 60 } : undefined;
    dibujarLuz(ctx, this.mapa, { x: this.cam.x, y: this.cam.y, w: this.view.worldW, h: this.view.worldH }, noche, luz);
    dibujarHalos(ctx, capas.luces, this.arena ? noche * 1.6 : this.mapa.exterior ? Math.min(1, noche * 2.2) : 0.5, this.t);
    if (this.mapa.exterior && e && !this.arena && e.fase === 2) { ctx.fillStyle = 'rgba(240,140,60,0.10)'; ctx.fillRect(this.cam.x, this.cam.y, this.view.worldW, this.view.worldH); }
    ctx.setTransform(1, 0, 0, 1, 0, 0);
  }

  /** Bocadillos «…», «!», pan y corazón sobre los vecinos y brillo en lo que se puede recoger. */
  dibujarAvisos(ctx: CanvasRenderingContext2D) {
    const e = this.e!;
    const libre = this.libre, bote = Math.round(Math.sin(this.t * 3.2) * 2);
    for (const a of this.actores) {
      if (!a.npc) continue;
      const lejos = Math.abs(a.w.tx - this.yo.tx) + Math.abs(a.w.ty - this.yo.ty);
      const dado = this.corazones.get(a.npc.id);
      let tipo: string | null = dado !== undefined && this.t - dado < 2.5 ? 'corazon' : null;
      if (!tipo && libre) tipo = Hi.iconoNpc(e, a.npc.id) ?? (lejos <= 2 ? 'hablar' : null);
      const img = tipo && arte(`d12c/bocadillo_${tipo}`);
      if (!img) continue;
      const f = a.w.feet();
      ctx.drawImage(img, Math.round(f.x + 4), Math.round(f.y - a.w.anim.sheet.meta.frameH - 2 - img.height + bote));
    }
    if (!libre) return;
    const br = arte('d12c/brillo'); if (!br) return;
    for (const [k, uso] of this.mapa.usos) {
      if (!Pi.brillaUso(uso) || (uso.startsWith('hierbas:') && e.flags[`hierba_${uso.slice(8)}_${e.dia}`])) continue;
      const x = k % this.mapa.w, y = Math.floor(k / this.mapa.w);
      if (Math.abs(x - this.yo.tx) + Math.abs(y - this.yo.ty) > 6) continue;
      const fase = (this.t * 1.5 + x * 0.37) % 1;
      ctx.globalAlpha = fase < 0.6 ? 1 : 0.35;
      ctx.drawImage(br, x * TILE + (TILE - br.width) / 2, y * TILE + 4 - (fase < 0.6 ? 2 : 0));
      ctx.globalAlpha = 1;
    }
  }

  hud() {
    const e = this.e;
    if (!e || this.modo !== 'juego') return;
    const n = e.necesidades;
    let fase = `Día ${e.dia} · ${FASES[e.fase]}`;
    if (this.arena) fase = `Arena · día ${this.arena.a.dia} · ${this.arena.a.noche ? 'noche' : 'día'} · quedan ${Ar.vivos(this.arena.a).length}`;
    else if (e.capitulo === 'prep') fase = `Preparación · ${e.edicion!.huecos} huecos`;
    const k = `${fase}|${e.monedas}|${Math.round(n.salud)}|${Math.round(n.hambre)}|${Math.round(n.sed)}|${Math.round(n.energia)}|${this.objetivo()}`;
    if ((this.ui.hud as any)._k === k) return;
    (this.ui.hud as any)._k = k;
    this.ui.hud.replaceChildren(
      h('div', { class: 'caja' }, h('div', { class: 'fase' }, fase), h('div', {}, `◉ ${e.monedas} monedas`), h('div', { class: 'prep', style: 'font-size:calc(var(--u)*12);max-width:calc(var(--u)*260)' }, this.objetivo())),
      h('div', { class: 'caja barras' },
        h('span', {}, 'Salud'), barra(n.salud, 'rojo'), h('span', {}, 'Hambre'), barra(n.hambre), h('span', {}, 'Sed'), barra(n.sed, 'azul'), h('span', {}, 'Energía'), barra(n.energia, 'verde')));
  }

  objetivo(): string {
    const e = this.e!, c = e.conflicto;
    if (this.arena) return 'Sobrevive: agua (E junto al lago o el río), bayas, la cueva para dormir y los suministros de la cornucopia.';
    if (e.capitulo === 'prep') return 'Entrena (E en cada puesto) y sal por la puerta sur para la entrevista.';
    if (e.capitulo === 'regreso' && Dx.enDistrito(e)) return e.obstaculo?.resuelto ? `El paso está abierto: ve a la estación y sube al tren hacia ${Dx.regresoTexto(e)}.` : e.obstaculo?.tipo === 'guardia' ? 'Un agente cobra peaje para dejarte pasar al andén.' : e.obstaculo?.tipo === 'salvoconducto' ? 'Hace falta un salvoconducto del alcalde.' : 'La aguja de la vía está atascada: habla con el capataz.';
    if (Dx.enDistrito(e)) {
      if (!c.desenlace) return `${Dx.plantilla(e).titulo}: habla con los implicados y busca una salida.`;
      return 'El Ayuntamiento está abierto: entrar es empezar la Cosecha.';
    }
    if (e.capitulo === 'regreso') return e.obstaculo?.resuelto ? 'La verja del sur está abierta: ve al Distrito 11.' : e.obstaculo?.tipo === 'guardia' ? 'Un agente cobra peaje en la verja del sur.' : e.obstaculo?.tipo === 'salvoconducto' ? 'Hace falta un salvoconducto del alcalde.' : 'La aguja de la vía está atascada: habla con el capataz.';
    if (!c.desenlace) return c.familia === 'derrumbe' ? 'Sirena en la mina: alguien está atrapado.' : c.familia === 'medicinas' ? 'La clínica necesita medicinas.' : 'Problemas con una deuda en la panadería.';
    if (!e.flags.alcalde_visto) return 'El alcalde te espera en el Edificio de Justicia.';
    return 'La Cosecha es mañana. Duerme en casa o díselo al alcalde.';
  }

  // ---------------------------------------------------------------- interacción
  async secuencia(f: () => Promise<unknown>) {
    this.flujo++;
    try { await f(); } catch (err) { console.error(err); this.ui.aviso(`Error: ${err}`); } finally { this.flujo--; }
  }

  frente(): [number, number] { const [dx, dy] = DELTA[this.yo.dir]; return [this.yo.tx + dx, this.yo.ty + dy]; }

  actorEn(x: number, y: number) { return this.actores.find((a) => a.w.tx === x && a.w.ty === y); }

  interactuar() {
    const e = this.e!;
    if (this.yo.moving) return;
    const [fx, fy] = this.frente();
    const [dx, dy] = DELTA[this.yo.dir];
    let a = this.actorEn(fx, fy);
    if (!a && this.mapa.mostrador.has(fy * this.mapa.w + fx)) a = this.actorEn(fx + dx, fy + dy);
    if (a) { a.w.dir = OPUESTA[this.yo.dir]; this.secuencia(() => this.hablarCon(a!)); return; }
    const uso = this.mapa.usos.get(fy * this.mapa.w + fx) ?? this.mapa.usos.get(this.yo.ty * this.mapa.w + this.yo.tx);
    if (uso) this.secuencia(() => this.usarUso(uso));
    void e;
  }

  nombre(id: string) {
    if (id in NOMBRES_ESP) return NOMBRES_ESP[id];
    const n = this.e?.npcs.find((x) => x.id === id);
    if (n) return n.nombre;
    const t = this.e?.edicion?.rivales.find((x) => x.id === id);
    return t ? `${t.nombre} · D${t.distrito}` : id === 'jugador' ? this.e!.jugador.nombre : id;
  }
  posCabeza(id: string) {
    const a = this.actores.find((x) => x.id === id || x.npc?.id === id);
    if (!a) return null;
    const f = a.w.feet();
    const p = this.view.toCss(f.x - 4, f.y - a.w.anim.sheet.meta.frameH - 6, this.cam.x, this.cam.y);
    if (p.x < 0 || p.y < 30 || p.x > VIEW_W * this.view.cssScale || p.y > VIEW_H * this.view.cssScale) return null;
    return p;
  }
  retrato(id: string) {
    const n = this.e?.npcs.find((x) => x.id === id);
    if (n) return this.pj.retrato(n.look, 3);
    const t = this.e?.edicion?.rivales.find((x) => x.id === id);
    return t ? this.pj.retrato(t.look, 3) : null;
  }
  decir(d: Hi.Dialogo) { return this.ui.dialogo(d, (id) => this.nombre(id), (id) => this.posCabeza(id), (id) => this.retrato(id)); }

  async hablarCon(a: Actor) {
    const e = this.e!;
    if (this.arena && a.tributo) return this.encuentroArena(a.tributo.id, false);
    if (a.tributo) {
      const r = Ed.hablarRival(e, a.tributo.id);
      await this.decir({ estilo: 'C', lineas: [{ quien: a.tributo.id, texto: r.texto }] });
      if (r.alianza) this.ui.aviso(`Alianza con ${a.tributo.nombre}`, 'historia');
      return;
    }
    if (a.npc?.rol === 'mentor' && e.capitulo === 'prep') {
      const ed = e.edicion!;
      const consejo = ed.intentos ? `Ya has estado ahí dentro. Esta vez busca agua primero, y no pelees con quien lleve cuchillo.` : 'Entrena lo que te salve la vida: fuerza si vas a pelear, agilidad si vas a huir, carisma si quieres patrocinadores.';
      const v = await this.decir({ estilo: 'C', lineas: [{ quien: a.npc.id, texto: `${consejo} Te quedan ${ed.huecos} huecos.` }], opciones: [{ texto: 'Ir a la entrevista', accion: 'fin' }, { texto: 'Seguir entrenando', accion: 'nada' }] });
      if (v === 'fin') await this.finPreparacion();
      return;
    }
    const d = Hi.hablar(e, a.npc!.id);
    if (Object.values(e.conflicto.participantes).includes(a.npc!.id)) e.conflicto.pasos[`hablado_${a.npc!.id}`] = true;
    const acc = await this.decir(d);
    if (acc?.startsWith('recado_entregar')) this.corazones.set(a.npc!.id, this.t);
    if (d.escena) await this.escena(d.escena);
    if (acc && acc !== 'nada') await this.procesar(Hi.elegir(e, acc));
  }

  async usarUso(uso: string) {
    const e = this.e!;
    const [u, arg] = uso.split(':');
    if (u === 'prueba') return this.prueba(arg);
    if (u === 'salir_centro') {
      const v = await this.ui.elegir([{ texto: 'Ir a la entrevista', valor: 'si' }, { texto: 'Seguir entrenando', valor: 'no' }], { titulo: `Te quedan ${e.edicion!.huecos} huecos de entrenamiento.` });
      if (v === 'si') await this.finPreparacion();
      return;
    }
    if (this.arena) return this.usoArena(u);
    await this.procesar(Hi.usar(e, uso));
  }

  /** Resultado de una acción de la historia: avisos, diálogo encadenado, tienda, minijuego, escena o viaje. */
  async procesar(r: Hi.Resultado): Promise<void> {
    const e = this.e!;
    for (const a of r.avisos) this.ui.aviso(a.texto, a.tipo);
    for (const a of Hi.eventosProgramados(e)) this.ui.aviso(a.texto, a.tipo);
    const fase = e.dia * 4 + e.fase;
    if (fase !== this.ultimaFase) { this.ultimaFase = fase; e.reloj = 0; this.rehacerMapa(); if (this.mapa.id !== 'arena') this.poblar(); }
    else this.rehacerMapa();
    if (r.dialogo) {
      const acc = await this.decir(r.dialogo);
      if (r.dialogo.escena) await this.escena(r.dialogo.escena);
      if (acc && acc !== 'nada') return this.procesar(Hi.elegir(e, acc));
    }
    if (r.tienda) await P.tienda(this.ui, e, r.tienda, () => this.hud());
    if (r.minijuego) await this.minijuego(r.minijuego, (r as any).arg);
    if (r.escena) await this.escena(r.escena);
    const viaje = (r as any).viaje as string | undefined;
    if (viaje === 'galeria') await this.irA('galeria', 2, 5, 'up');
    if (viaje === 'justicia') await this.irA('justicia_in', 6, 7, 'up');
    if (viaje === 'ayto' && Dx.enDistrito(e)) { const p = this.punto('ayto_entrada'); await this.irA(`ayto${e.distrito}`, 6, 7, 'up'); void p; }
    if (e.flags.cosecha_ya && e.capitulo === 'd12') await this.escena('cosecha');
    this.pedirGuardado();
  }

  /** Viñeta de trabajo como la fila 4 de la lámina: el A1 con la herramienta, sobre el sitio. */
  vinetaTrabajo(accion: 'pala' | 'hornear' | 'pico' | 'martillo') {
    const sheet = this.yo.anim.sheet, m = sheet.meta;
    const fondo = accion === 'hornear' ? arte('d12c/in_horno') : accion === 'pala' ? arte('d12c/vagoneta') : accion === 'martillo' ? arte('d12c/valla') : null;
    const suelo = arte(accion === 'hornear' ? 'd12c/in_suelo_madera' : accion === 'pico' ? 'd12c/in_suelo_roca' : 'd12c/suelo_carbon');
    const pared = arte(accion === 'hornear' ? 'd12c/in_pared_piedra' : 'd12c/in_pared_mina');
    return (x: CanvasRenderingContext2D, t: number, golpe: number) => {
      x.imageSmoothingEnabled = false;
      if (pared) { x.fillStyle = x.createPattern(pared, 'repeat')!; x.fillRect(0, 0, 140, 70); }
      if (suelo) { x.fillStyle = x.createPattern(suelo, 'repeat')!; x.fillRect(0, 70, 140, 60); }
      if (fondo && accion === 'hornear') x.drawImage(fondo, 28, -8, 80, 100);
      if (fondo && accion === 'pala') x.drawImage(fondo, 70, 44, 68, 56);
      // tras un golpe acertado la animación da el golpe (fotograma 2) y luego sigue en bucle
      const k = t - golpe < 0.25 ? 2 : Math.floor(t * 5) % 4;
      const fr = (accion === 'hornear' ? m.tags['espalda_reposo'] : m.tags['derecha_reposo'])?.[0] ?? 0;
      const s = 1.5, px = accion === 'hornear' ? 32 : 26, py = accion === 'hornear' ? 22 : 18, bob = k === 2 ? 2 : 0;
      x.drawImage(this.sombraC, px + 14 * s - 4, py + 61 * s, 44, 12);
      x.drawImage(sheet.img, fr * m.frameW, 0, m.frameW, m.frameH, px, py + bob, m.frameW * s, m.frameH * s);
      const capa = arte(`d12c/acc_${accion}${k}`);
      if (capa) x.drawImage(capa, px, py + bob, 48 * s, 64 * s);
    };
  }

  /** Viñeta de un trabajo de distrito (fila 2 de su lámina): fondo, suelo y el A1 con su capa de herramienta. */
  vinetaDistrito(v: { fondo: string; suelo: string; pared?: string; capa: string; espalda?: boolean }) {
    const sheet = this.yo.anim.sheet, m = sheet.meta;
    const fondo = arte(v.fondo), suelo = arte(v.suelo), pared = v.pared ? arte(v.pared) : null;
    return (x: CanvasRenderingContext2D, t: number, golpe: number) => {
      x.imageSmoothingEnabled = false;
      if (pared) { x.fillStyle = x.createPattern(pared, 'repeat')!; x.fillRect(0, 0, 140, 70); }
      if (suelo) { x.fillStyle = x.createPattern(suelo, 'repeat')!; x.fillRect(0, pared ? 70 : 0, 140, pared ? 60 : 130); }
      if (fondo) { const k = Math.min(1.6, 110 / fondo.height); x.drawImage(fondo, 70 - (fondo.width * k) / 2 + (v.espalda ? 0 : 22), 96 - fondo.height * k, fondo.width * k, fondo.height * k); }
      const k = t - golpe < 0.25 ? 2 : Math.floor(t * 5) % 4;
      const fr = (v.espalda ? m.tags['espalda_reposo'] : m.tags['derecha_reposo'])?.[0] ?? 0;
      const s = 1.5, px = v.espalda ? 32 : 10, py = 18, bob = k === 2 ? 2 : 0;
      x.drawImage(this.sombraC, px + 14 * s - 4, py + 61 * s, 44, 12);
      x.drawImage(sheet.img, fr * m.frameW, 0, m.frameW, m.frameH, px, py + bob, m.frameW * s, m.frameH * s);
      const capa = arte(`${Dx.defDe(this.e!).mapa}/acc_${v.capa}${k}`) ?? arte(`d11/acc_${v.capa}${k}`) ?? arte(`d12c/acc_${v.capa}${k}`);
      if (capa) x.drawImage(capa, px, py + bob, 48 * s, 64 * s);
    };
  }

  async minijuego(tipo: 'carbon' | 'horno' | 'escombros' | 'trabajo', arg?: string) {
    const e = this.e!;
    const sem = `${e.semilla}:${tipo}:${e.dia}:${e.fase}:${arg ?? ''}`;
    if (tipo === 'trabajo') {
      const t = Dx.defDe(e).trabajos[arg!.split(':')[0]];
      const n = await MJ.barra(this.ui, { titulo: t.nombre, instr: t.instr, golpes: t.golpes, velocidad: t.velocidad, semilla: sem, vineta: this.vinetaDistrito(t.vineta) });
      return this.procesar(Hi.finTrabajo(e, `trabajo:${arg}`, n));
    }
    if (tipo === 'carbon') {
      const n = await MJ.barra(this.ui, { titulo: 'Turno en la Estación de Carbón', instr: 'Tres carretillas. Pulsa E cuando la pala esté en la zona verde.', golpes: 3, semilla: sem, vineta: this.vinetaTrabajo('pala') });
      return this.procesar(Hi.finTrabajo(e, 'carbon', n));
    }
    if (tipo === 'horno') {
      const n = await MJ.barra(this.ui, { titulo: 'Turno en el horno', instr: 'Saca cada hornada en su punto: E en la zona verde.', golpes: 3, velocidad: 0.8, semilla: sem, vineta: this.vinetaTrabajo('hornear') });
      return this.procesar(Hi.finTrabajo(e, 'horno', n));
    }
    const n = await MJ.barra(this.ui, { titulo: 'Despejar escombros', instr: 'Golpea con el pico donde la roca cede (zona verde).', golpes: 3, velocidad: 1.1, semilla: sem, vineta: this.vinetaTrabajo('pico') });
    if (n >= 0.35) { this.procesar(Hi.elegir(e, `escombro:${arg}`)); this.ui.aviso('El montón de escombros cede.', 'info'); }
    else { e.necesidades.energia = Math.max(0, e.necesidades.energia - 5); this.ui.aviso('La roca no cede. Inténtalo otra vez.', 'info'); }
  }

  async escena(s: 'cosecha' | 'fin_capitulo') {
    const e = this.e!;
    if (s === 'fin_capitulo') {
      this.flujo++;
      const de = Dx.distritoDe(e), sig = siguienteDistrito(de);
      await this.decir({ estilo: 'A', lineas: [{ quien: 'narrador', texto: de === 12 ? 'La verja chirría. Al otro lado, la vía brilla hacia el sur, hacia los campos del Distrito 11.' : `El tren silba. Se abre la vía hacia ${nombreDistrito(sig)}.` }] });
      Hi.nota(e, `Fin del capítulo del ${de}: sales hacia ${nombreDistrito(sig)}.`);
      await P.finCapitulo(this.ui, e);
      if (hayDistrito(sig)) {
        Dx.viajar(e, sig);
        await this.irA(e.jugador.mapa, e.jugador.x, e.jugador.y, e.jugador.dir);
        await this.decir({ estilo: 'A', lineas: DISTRITOS[sig].llegada.map((texto) => ({ quien: 'narrador', texto })) });
        this.ui.aviso(e.diario[e.diario.length - 1].texto, 'historia');
        this.flujo--;
        await this.guardar();
        return;
      }
      e.capitulo = 'completo';
      await this.guardar();
      this.flujo--;
      this.menu();
      return;
    }
    // ---- Cosecha
    if (!Dx.explorando(e)) return;
    this.flujo++;
    e.flags.cosecha_ya = true;
    e.capitulo = 'cosecha';
    if (Dx.enDistrito(e)) {
      const D = Dx.defDe(e);
      const pj = this.construir(D.mapa).puntos['cosecha_jugador'] ?? [0, 0];
      await this.irA(D.mapa, pj[0], pj[1], 'up', true);
      await this.decir({ estilo: 'A', lineas: [
        { quien: 'narrador', texto: `Todo ${nombreDistrito(D.n)} se agolpa ante el Ayuntamiento. Huele a fruta pisada y a miedo.` },
        { quien: 'escolta', texto: '¡Felices Juegos! Este año, también para los que vienen de fuera. Primero... la urna del distrito.' },
      ] });
    } else {
    await this.irA('d12', 47, 26, 'up');
    await this.decir({ estilo: 'A', lineas: [
      { quien: 'narrador', texto: 'Amanece gris. Toda la Veta llena la plaza. Las urnas brillan sobre la tarima.' },
      { quien: 'escolta', texto: '¡Felices Juegos! Como manda la tradición, primero... la urna de la izquierda.' },
    ] });
    }
    const s2 = Ed.sortear(e);
    sonido('campana');
    await this.decir({ estilo: 'A', lineas: [{ quien: 'escolta', texto: `¡${Hi.npc(e, s2.companero).nombre}!` }, { quien: 'escolta', texto: `Y de la segunda urna... ¡${e.jugador.nombre}!` }] });
    await P.panelCosecha(this.ui, e, this.pj, s2);
    e.edicion = Ed.iniciarEdicion(e);
    e.capitulo = 'prep';
    await this.irA('centro', 9, 9, 'up');
    await this.decir({ estilo: 'A', lineas: [
      { quien: 'narrador', texto: 'El tren os deja en el Capitolio. En el Centro de Entrenamiento tienes cuatro huecos antes de la entrevista.' },
      { quien: Hi.porRol(e, 'mentor').id, texto: 'Elige bien qué entrenas. Y habla con los demás: aquí dentro se hacen las alianzas.' },
    ] });
    this.flujo--;
    this.guardar();
  }

  async prueba(id: string) {
    const e = this.e!, ed = e.edicion!;
    if (ed.huecos <= 0) { this.ui.aviso('No te quedan huecos. Sal por la puerta sur para la entrevista.'); return; }
    const sem = `${e.semilla}:prueba:${id}:${ed.intentos}:${ed.huecos}`;
    const pr = Ed.PRUEBAS.find((p) => p.id === id)!;
    const v = await this.ui.elegir([{ texto: `Hacer «${pr.nombre}»`, valor: 'si', sub: `${pr.texto} Sube ${pr.stat}. Gasta 1 de ${ed.huecos} huecos.` }, { texto: 'Ahora no', valor: 'no' }]);
    if (v !== 'si') return;
    let n = 0;
    if (id === 'punteria') n = await MJ.dianas(this.ui, sem);
    else if (id === 'agilidad') n = await MJ.secuencia(this.ui, sem);
    else if (id === 'memoria') n = await MJ.memoria(this.ui, sem);
    else if (id === 'combate') n = await MJ.barra(this.ui, { titulo: 'Combate con maniquí', instr: 'Cinco golpes: E en la zona verde.', golpes: 5, velocidad: 1.2, semilla: sem });
    else n = await MJ.oratoria(this.ui, sem);
    const t = Ed.hacerPrueba(e, id, n);
    this.ui.aviso(`${pr.nombre}: ${Math.round(n * 100)}% · ${t}`, 'historia');
    this.pedirGuardado();
    if (ed.huecos <= 0) this.ui.aviso('Has gastado los huecos. Sal por la puerta sur cuando quieras.', 'info');
  }

  async finPreparacion() {
    const e = this.e!;
    this.flujo++;
    e.capitulo = 'entrevista';
    await this.ui.fundido(300);
    const fondoEnt = h('div', { class: 'pantalla', style: 'background:radial-gradient(#4a3020,#120d0b 70%);align-items:flex-start;padding-top:9%' }, h('div', { class: 'titulo' }, h('div', { class: 'logo', style: 'font-size:calc(var(--u)*48)' }, 'Entrevista'), h('div', { class: 'lema' }, 'Plató del Capitolio · en directo')));
    const m = this.ui.abrir({ el: fondoEnt });
    await this.ui.fundido(300, 'claro');
    await P.entrevista(this.ui, e, (id) => (id === 'presentador' ? null : this.retrato(id)));
    e.capitulo = 'exhibicion';
    await P.exhibicion(this.ui, e);
    await P.objetoPersonal(this.ui, e);
    this.ui.cerrar(m);
    await this.entrarArena();
    this.flujo--;
  }

  // ---------------------------------------------------------------- arena
  async entrarArena() {
    const e = this.e!;
    e.capitulo = 'arena';
    const a = Ar.crearArena(e);
    this.arena = { a, r: derive(e.semilla, `arena:juego:${e.edicion!.intentos}`), regalos: [] };
    const j = Ar.jugadorA(a);
    await this.irA('arena', j.x, j.y, 'down');
    sonido('canon');
    await this.decir({ estilo: 'A', lineas: [{ quien: 'narrador', texto: 'Sesenta segundos en la plataforma. Un gong. El bosque huele a resina y a miedo.' }, { quien: 'narrador', texto: 'El arcón del centro tiene suministros. El agua está donde baja el terreno.' }] });
  }

  moverTributo(a: Actor, dt: number) {
    const g = this.arena!.a.agentes.find((x) => x.id === a.id);
    if (!g || !g.vivo) { a.w.update(dt, null); return; }
    let want: DirKey | null = null;
    if (!a.w.moving && (a.w.tx !== g.x || a.w.ty !== g.y)) {
      const dx = g.x - a.w.tx, dy = g.y - a.w.ty;
      if (Math.abs(dx) + Math.abs(dy) === 1) want = dx > 0 ? 'right' : dx < 0 ? 'left' : dy > 0 ? 'down' : 'up';
      else { a.w.tx = g.x; a.w.ty = g.y; }
    }
    a.w.update(dt, want);
  }

  async tickArena(dt: number) {
    const ar = this.arena!, e = this.e!, a = ar.a;
    const j = Ar.jugadorA(a);
    j.x = this.yo.moving ? this.yo.to.x : this.yo.tx; j.y = this.yo.moving ? this.yo.to.y : this.yo.ty;
    const evs = Ar.tick(a, e, dt, ar.r);
    // los caídos desaparecen
    this.actores = this.actores.filter((x) => a.agentes.find((g) => g.id === x.id)?.vivo);
    for (const ev of evs) {
      if (ev.tipo === 'canon') { sonido('canon'); this.ui.aviso(ev.texto, 'historia'); }
      else if (ev.tipo === 'regalo' && ev.objeto) { ar.regalos.push({ o: ev.objeto, t: this.t }); e.inventario[ev.objeto] = (e.inventario[ev.objeto] ?? 0) + 1; this.ui.aviso(`${ev.texto} ${OBJETOS[ev.objeto].nombre}.`, 'historia'); sonido('exito'); }
      else if (ev.tipo === 'encuentro' && ev.id) { this.secuencia(() => this.encuentroArena(ev.id!, true)); break; }
      else this.ui.aviso(ev.texto, ev.tipo === 'victoria' ? 'historia' : 'info');
    }
    if (a.terminado) this.secuencia(() => this.finArena());
  }

  alLlegar(x: number, y: number) {
    const e = this.e;
    if (!e || this.modo !== 'juego') return;
    const k = y * this.mapa.w + x;
    const p = this.mapa.puertas.get(k);
    if (p) { this.secuencia(() => this.irA(p.mapa, p.x, p.y, p.dir)); return; }
    if (this.arena) {
      const a = this.arena.a, i = a.suministros.findIndex((s) => s.x === x && s.y === y);
      if (i >= 0) { const o = a.suministros[i].o; a.suministros.splice(i, 1); e.inventario[o] = (e.inventario[o] ?? 0) + 1; this.ui.aviso(`Coges: ${OBJETOS[o].nombre}`); sonido('moneda'); }
    }
    if (this.mapa.usos.get(k) === 'verja' && e.flags.verja_abierta) this.secuencia(() => this.escena('fin_capitulo'));
  }

  async usoArena(u: string) {
    const e = this.e!, n = e.necesidades;
    if (u === 'agua') { n.sed = 100; sonido('ok'); this.ui.aviso('Bebes del río. Agua fría, con sabor a barro.'); }
    else if (u === 'bayas') { n.hambre = Math.min(100, n.hambre + 25); n.sed = Math.min(100, n.sed + 5); sonido('ok'); this.ui.aviso('Bayas agrias, pero no te matan.'); }
    else if (u === 'cueva') {
      if (n.energia > 80) { this.ui.aviso('La cueva huele a humedad. Aún no tienes sueño.'); return; }
      n.energia = 100; n.sed = Math.max(0, n.sed - 8); n.hambre = Math.max(0, n.hambre - 6); sonido('ok');
      this.ui.aviso('Te encoges al fondo de la cueva y duermes un rato. Nadie te ve desde aquí.');
    }
  }

  /** Encuentro con un tributo: hablar, evitar o luchar (combate por turnos con minijuego). */
  async encuentroArena(id: string, teAtaca: boolean) {
    const e = this.e!, ar = this.arena!, a = ar.a, ed = e.edicion!;
    const t = ed.rivales.find((x) => x.id === id)!, g = Ar.agente(a, id);
    if (!g.vivo || a.terminado) return;
    const v = await this.ui.elegir([
      { texto: 'Luchar', valor: 'luchar' },
      { texto: 'Hablar', valor: 'hablar', sub: `Carisma ${e.stats.carisma} · ${t.conocido ? t.caracter : 'carácter desconocido'}` },
      { texto: teAtaca ? 'Esquivar y huir' : 'Dejarle en paz', valor: 'evitar', sub: teAtaca ? `Agilidad ${e.stats.agilidad} contra ${t.stats.agilidad}` : undefined },
    ], { titulo: `${t.nombre}, del Distrito ${t.distrito}${t.aliado ? ' (aliado)' : ''}${teAtaca ? ', se lanza contra ti' : ''}` });
    if (v === 'evitar') {
      if (!teAtaca || Co.evitar(e, t, ar.r)) { this.ui.aviso(teAtaca ? 'Te escabulles entre los árboles.' : 'Os miráis y cada cual sigue su camino.'); g.huyeHasta = a.t + 8; return; }
      this.ui.aviso('No consigues escapar.');
    } else if (v === 'hablar') {
      const r = Co.hablarEncuentro(e, t, ar.r);
      if (r !== 'pelea') { await this.decir({ estilo: 'C', lineas: [{ quien: id, texto: r === 'alianza' ? 'Vale. Juntos llegaremos más lejos. Trato hecho.' : 'Lárgate. Hoy no tengo ganas de matar a nadie.' }] }); g.huyeHasta = a.t + 10; if (r === 'alianza') this.ui.aviso(`Alianza con ${t.nombre}`, 'historia'); return; }
      await this.decir({ estilo: 'C', lineas: [{ quien: id, texto: 'Las palabras no te van a salvar.' }] });
    }
    const c = Co.empezar(t, g.salud);
    const max = Math.max(g.salud, 1);
    while (!c.fin) {
      const { accion, precision } = await P.panelCombate(this.ui, e, this.pj, { c, t, saludMax: max });
      const { hecho, recibido } = Co.turno(e, c, t, accion, precision, g.arma, ar.r);
      if (hecho) { sonido('golpe'); for (const ev of Ar.aplicarDanoAgente(a, e, id, hecho)) { sonido('canon'); this.ui.aviso(ev.texto, 'historia'); } }
      if (recibido) sonido('golpe');
    }
    this.ui.aviso(c.log[c.log.length - 1], 'info');
    if (c.fin === 'pierde') { Ar.jugadorA(a).vivo = false; a.terminado = 'derrota'; a.registro.push(`${e.jugador.nombre} cae ante ${t.nombre}`); }
    else { g.huyeHasta = a.t + 10; }
  }

  async finArena() {
    const e = this.e!, ar = this.arena!;
    if (!ar || (this as any)._cerrandoArena) return;
    (this as any)._cerrandoArena = true;
    const res = ar.a.terminado!;
    e.edicion!.resultado = res;
    await P.resultadoArena(this.ui, e, res, ar.a.registro);
    this.arena = null;
    if (res === 'victoria') {
      Ed.victoria(e);
      await this.irA(e.jugador.mapa, e.jugador.x, e.jugador.y, e.jugador.dir);
      await this.decir({ estilo: 'A', lineas: [{ quien: 'narrador', texto: e.diario[e.diario.length - 1].texto }] });
    } else {
      Ed.reintentar(e);
      await this.irA('centro', 9, 9, 'up');
      await this.decir({ estilo: 'A', lineas: [{ quien: Hi.porRol(e, 'mentor').id, texto: 'Otra vez. Lo que aprendiste ahí dentro no se olvida. Cuatro huecos, como antes.' }] });
    }
    (this as any)._cerrandoArena = false;
    this.guardar();
  }

  // ---------------------------------------------------------------- pausa y guardado
  async pausa() {
    const v = await this.ui.elegir([
      { texto: 'Continuar', valor: 'seguir' }, { texto: 'Diario e inventario', valor: 'diario' }, { texto: 'Guardar ahora', valor: 'guardar' },
      { texto: 'Ajustes', valor: 'ajustes' }, { texto: 'Salir al menú', valor: 'menu' },
    ], { titulo: `Pausa · semilla ${this.e!.semilla}`, centro: true, cancelable: true });
    if (v === 'diario') await P.diario(this.ui, this.e!, () => this.hud());
    if (v === 'guardar') { if (this.arena) this.ui.aviso('En la arena no se puede guardar.'); else { await this.guardar(); this.ui.aviso(this.usuario ? 'Guardado en tu cuenta.' : 'Guardado en este navegador.'); } }
    if (v === 'ajustes') await P.ajustes(this.ui);
    if (v === 'menu') { if (!this.arena) await this.guardar(); this.menu(); }
  }

  pedirGuardado() { this.pendienteGuardar = true; }

  async guardar() {
    const e = this.e;
    if (!e || this.arena || this.modo !== 'juego') return;
    e.jugador.mapa = this.mapa.id; e.jugador.x = this.yo.tx; e.jugador.y = this.yo.ty; e.jugador.dir = this.yo.dir;
    const otra = await this.guardado.guardar(structuredClone(e));
    if (otra) { this.ui.aviso('Se ha cargado la copia más reciente.'); await this.cargar(otra); }
  }
}

const juego = new Juego();
(window as any).__panem = juego;
// QA: pulsar E mientras haya una ventana abierta, durante ms
(window as any).__e = async (ms = 3000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (juego.ui.ocupado) dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyE' })); await new Promise((q) => setTimeout(q, 120)); } };
// QA: mantener pulsada una dirección durante ms (las pruebas automáticas no pueden mantener teclas)
(window as any).__andar = (code: string, ms: number) => new Promise<void>((r) => { dispatchEvent(new KeyboardEvent('keydown', { code })); setTimeout(() => { dispatchEvent(new KeyboardEvent('keyup', { code })); setTimeout(r, 260); }, ms); });
juego.iniciar();
