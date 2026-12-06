// Servidor: cuentas, sesión y conflicto de guardado por revisión (almacén JSON temporal).
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { Server } from 'node:http';

let srv: Server, base = '';
beforeAll(async () => {
  process.env.DATA_FILE = join(mkdtempSync(join(tmpdir(), 'panem-')), 'db.json');
  // @ts-ignore módulo JS del servidor
  const m = await import('../server/index.mjs');
  const app = m.crearApp(await m.crearAlmacen());
  await new Promise<void>((r) => { srv = app.listen(0, () => r()); });
  base = `http://localhost:${(srv.address() as any).port}`;
});
afterAll(() => srv?.close());

const pedir = (ruta: string, cookie = '', init: RequestInit = {}) => fetch(base + ruta, { ...init, headers: { 'content-type': 'application/json', cookie, ...(init.headers ?? {}) } });

describe('guardado en cuenta', () => {
  it('registro, guardado y conflicto entre dos sesiones', async () => {
    const r = await pedir('/api/registro', '', { method: 'POST', body: JSON.stringify({ usuario: 'tributo12', clave: 'carbon-y-pan' }) });
    expect(r.status).toBe(201);
    const c1 = r.headers.get('set-cookie')!.split(';')[0];
    const r2 = await pedir('/api/entrar', '', { method: 'POST', body: JSON.stringify({ usuario: 'tributo12', clave: 'carbon-y-pan' }) });
    const c2 = r2.headers.get('set-cookie')!.split(';')[0];
    expect(c1).not.toBe(c2);
    const g1 = await (await pedir('/api/partida', c1, { method: 'PUT', body: JSON.stringify({ estado: { version: 1, dia: 1 }, revision: 0 }) })).json();
    expect(g1.revision).toBe(1);
    // la segunda sesión guarda sobre una revisión vieja: conflicto con la copia del servidor
    const g2 = await pedir('/api/partida', c2, { method: 'PUT', body: JSON.stringify({ estado: { version: 1, dia: 3 }, revision: 0 }) });
    expect(g2.status).toBe(409);
    expect((await g2.json()).estado.dia).toBe(1);
    // forzar conserva la copia de esta sesión
    const g3 = await (await pedir('/api/partida', c2, { method: 'PUT', body: JSON.stringify({ estado: { version: 1, dia: 3 }, revision: 1, forzar: true }) })).json();
    expect(g3.revision).toBe(2);
    expect((await (await pedir('/api/partida', c1)).json()).estado.dia).toBe(3);
  });
  it('rechaza contraseñas malas y peticiones sin sesión', async () => {
    expect((await pedir('/api/entrar', '', { method: 'POST', body: JSON.stringify({ usuario: 'tributo12', clave: 'otra-cosa-1' }) })).status).toBe(401);
    expect((await pedir('/api/partida')).status).toBe(401);
  });
});
