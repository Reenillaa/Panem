// Guardado de partidas. Dos adaptadores con la misma interfaz:
// - Local (localStorage): desarrollo y juego sin cuenta.
// - Cuenta (API /api del servidor Node): la partida va ligada al usuario; cada guardado lleva la
//   revisión en la que se basa y el servidor responde 409 si otra sesión guardó antes (conflicto).
// Siempre se deja además una copia local de respaldo.
import type { Estado } from './game/estado';

export interface Ranura { estado: Estado; revision: number; actualizado: number; }
export type ResultadoGuardar = { ok: true; revision: number } | { ok: false; conflicto: Ranura } | { ok: false; error: string };

export interface Adaptador {
  nombre: 'local' | 'cuenta';
  cargar(): Promise<Ranura | null>;
  guardar(e: Estado, revisionBase: number, forzar?: boolean): Promise<ResultadoGuardar>;
  borrar(): Promise<void>;
}

const CLAVE = 'panem:partida:v1';

export class AdaptadorLocal implements Adaptador {
  nombre = 'local' as const;
  constructor(private clave = CLAVE) {}
  async cargar(): Promise<Ranura | null> {
    try { const t = localStorage.getItem(this.clave); return t ? JSON.parse(t) : null; } catch { return null; }
  }
  async guardar(e: Estado, revisionBase: number, forzar = false): Promise<ResultadoGuardar> {
    const prev = await this.cargar();
    if (prev && prev.revision !== revisionBase && !forzar) return { ok: false, conflicto: prev };
    const r: Ranura = { estado: e, revision: (prev?.revision ?? 0) + 1, actualizado: Date.now() };
    try { localStorage.setItem(this.clave, JSON.stringify(r)); } catch (err) { return { ok: false, error: String(err) }; }
    return { ok: true, revision: r.revision };
  }
  async borrar() { localStorage.removeItem(this.clave); }
}

export interface Usuario { id: number; usuario: string; }

async function json(res: Response) { try { return await res.json(); } catch { return {}; } }

export const api = {
  disponible: async (): Promise<boolean> => {
    try { const r = await fetch('api/salud', { cache: 'no-store' }); return r.ok; } catch { return false; }
  },
  yo: async (): Promise<Usuario | null> => {
    try { const r = await fetch('api/yo', { credentials: 'same-origin' }); return r.ok ? (await json(r)).usuario ?? null : null; } catch { return null; }
  },
  registro: async (usuario: string, clave: string): Promise<{ usuario?: Usuario; error?: string }> => {
    const r = await fetch('api/registro', { method: 'POST', headers: { 'content-type': 'application/json' }, credentials: 'same-origin', body: JSON.stringify({ usuario, clave }) });
    const j = await json(r); return r.ok ? { usuario: j.usuario } : { error: j.error ?? `Error ${r.status}` };
  },
  entrar: async (usuario: string, clave: string): Promise<{ usuario?: Usuario; error?: string }> => {
    const r = await fetch('api/entrar', { method: 'POST', headers: { 'content-type': 'application/json' }, credentials: 'same-origin', body: JSON.stringify({ usuario, clave }) });
    const j = await json(r); return r.ok ? { usuario: j.usuario } : { error: j.error ?? `Error ${r.status}` };
  },
  salir: async () => { await fetch('api/salir', { method: 'POST', credentials: 'same-origin' }).catch(() => {}); },
};

export class AdaptadorCuenta implements Adaptador {
  nombre = 'cuenta' as const;
  async cargar(): Promise<Ranura | null> {
    const r = await fetch('api/partida', { credentials: 'same-origin', cache: 'no-store' });
    if (r.status === 404) return null;
    if (!r.ok) throw new Error(`No se pudo cargar (${r.status})`);
    return json(r);
  }
  async guardar(e: Estado, revisionBase: number, forzar = false): Promise<ResultadoGuardar> {
    try {
      const r = await fetch('api/partida', {
        method: 'PUT', credentials: 'same-origin', headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ estado: e, revision: revisionBase, forzar }),
      });
      const j = await json(r);
      if (r.status === 409) return { ok: false, conflicto: j };
      if (!r.ok) return { ok: false, error: j.error ?? `Error ${r.status}` };
      return { ok: true, revision: j.revision };
    } catch (err) { return { ok: false, error: String(err) }; }
  }
  async borrar() { await fetch('api/partida', { method: 'DELETE', credentials: 'same-origin' }); }
}

/** Guarda con la revisión conocida; ante conflicto pregunta qué copia conservar. */
export class Guardado {
  revision = 0;
  private respaldo = new AdaptadorLocal('panem:respaldo:v1');
  enCurso: Promise<unknown> | null = null;
  constructor(public adaptador: Adaptador, private alConflicto: (mia: Estado, otra: Ranura) => Promise<'mia' | 'otra'>, private alError: (m: string) => void) {}

  async cargar() { const r = await this.adaptador.cargar(); this.revision = r?.revision ?? 0; return r; }

  async guardar(e: Estado): Promise<Estado | null> {
    if (this.enCurso) await this.enCurso.catch(() => {});
    const p = (async () => {
      await this.respaldo.guardar(e, 0, true);
      const r = await this.adaptador.guardar(e, this.revision);
      if (r.ok) { this.revision = r.revision; return null; }
      if ('conflicto' in r) {
        const elec = await this.alConflicto(e, r.conflicto);
        if (elec === 'otra') { this.revision = r.conflicto.revision; return r.conflicto.estado; }
        const f = await this.adaptador.guardar(e, r.conflicto.revision, true);
        if (f.ok) this.revision = f.revision;
        return null;
      }
      this.alError(r.error);
      return null;
    })();
    this.enCurso = p;
    try { return await p; } finally { this.enCurso = null; }
  }
}
