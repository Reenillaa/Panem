// Servidor de Panem: sirve el juego compilado (dist/) y la API de cuentas y partidas.
// Almacén: MySQL si hay DB_HOST/DB_USER/DB_NAME en el entorno (Hostinger: 127.0.0.1:3306),
// si no, un archivo JSON en data/ (desarrollo). Contraseñas con scrypt; sesión con cookie httpOnly.
// Cada partida lleva una revisión: guardar con una revisión vieja devuelve 409 con la copia del servidor.
import express from 'express';
import { scryptSync, randomBytes, timingSafeEqual, createHash } from 'node:crypto';
import { readFileSync, writeFileSync, mkdirSync, existsSync, renameSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const raiz = join(dirname(fileURLToPath(import.meta.url)), '..');
const PORT = Number(process.env.PORT ?? 8787);
const PROD = process.env.NODE_ENV === 'production';
const SESION_DIAS = 60;

// ---------------------------------------------------------------- almacenes
class AlmacenJSON {
  constructor(ruta) {
    this.ruta = ruta;
    mkdirSync(dirname(ruta), { recursive: true });
    this.d = existsSync(ruta) ? JSON.parse(readFileSync(ruta, 'utf8')) : { usuarios: [], sesiones: {}, partidas: {}, sig: 1 };
  }
  async init() {}
  persistir() { const tmp = `${this.ruta}.tmp`; writeFileSync(tmp, JSON.stringify(this.d)); renameSync(tmp, this.ruta); }
  async usuarioPorNombre(n) { return this.d.usuarios.find((u) => u.usuario === n) ?? null; }
  async crearUsuario(usuario, hash) { const u = { id: this.d.sig++, usuario, hash, creado: Date.now() }; this.d.usuarios.push(u); this.persistir(); return u; }
  async crearSesion(tokenHash, uid, caduca) { this.d.sesiones[tokenHash] = { uid, caduca }; this.persistir(); }
  async sesion(tokenHash) {
    const s = this.d.sesiones[tokenHash]; if (!s || s.caduca < Date.now()) return null;
    return this.d.usuarios.find((u) => u.id === s.uid) ?? null;
  }
  async borrarSesion(tokenHash) { delete this.d.sesiones[tokenHash]; this.persistir(); }
  async partida(uid) { return this.d.partidas[uid] ?? null; }
  /** Escribe si la revisión coincide (o forzar). Devuelve {ok, fila}. */
  async guardarPartida(uid, estado, revision, forzar) {
    const prev = this.d.partidas[uid];
    if (prev && prev.revision !== revision && !forzar) return { ok: false, fila: prev };
    const fila = { estado, revision: (prev?.revision ?? 0) + 1, actualizado: Date.now() };
    this.d.partidas[uid] = fila; this.persistir();
    return { ok: true, fila };
  }
  async borrarPartida(uid) { delete this.d.partidas[uid]; this.persistir(); }
}

class AlmacenMySQL {
  async init() {
    const mysql = (await import('mysql2/promise')).default;
    this.pool = mysql.createPool({
      host: process.env.DB_HOST, port: Number(process.env.DB_PORT ?? 3306), user: process.env.DB_USER,
      password: process.env.DB_PASSWORD, database: process.env.DB_NAME, connectionLimit: 4, charset: 'utf8mb4',
    });
    await this.pool.query(`CREATE TABLE IF NOT EXISTS usuarios (id INT AUTO_INCREMENT PRIMARY KEY, usuario VARCHAR(24) NOT NULL UNIQUE, hash VARCHAR(255) NOT NULL, creado BIGINT NOT NULL) CHARACTER SET utf8mb4`);
    await this.pool.query(`CREATE TABLE IF NOT EXISTS sesiones (token CHAR(64) PRIMARY KEY, uid INT NOT NULL, caduca BIGINT NOT NULL, INDEX(uid)) CHARACTER SET utf8mb4`);
    await this.pool.query(`CREATE TABLE IF NOT EXISTS partidas (uid INT PRIMARY KEY, estado MEDIUMTEXT NOT NULL, revision INT NOT NULL, actualizado BIGINT NOT NULL) CHARACTER SET utf8mb4`);
  }
  async usuarioPorNombre(n) { const [r] = await this.pool.query('SELECT * FROM usuarios WHERE usuario = ?', [n]); return r[0] ?? null; }
  async crearUsuario(usuario, hash) { const [r] = await this.pool.query('INSERT INTO usuarios (usuario, hash, creado) VALUES (?, ?, ?)', [usuario, hash, Date.now()]); return { id: r.insertId, usuario }; }
  async crearSesion(t, uid, caduca) { await this.pool.query('INSERT INTO sesiones (token, uid, caduca) VALUES (?, ?, ?)', [t, uid, caduca]); }
  async sesion(t) { const [r] = await this.pool.query('SELECT u.* FROM sesiones s JOIN usuarios u ON u.id = s.uid WHERE s.token = ? AND s.caduca > ?', [t, Date.now()]); return r[0] ?? null; }
  async borrarSesion(t) { await this.pool.query('DELETE FROM sesiones WHERE token = ?', [t]); }
  async partida(uid) { const [r] = await this.pool.query('SELECT estado, revision, actualizado FROM partidas WHERE uid = ?', [uid]); return r[0] ? { ...r[0], estado: JSON.parse(r[0].estado), actualizado: Number(r[0].actualizado) } : null; }
  async guardarPartida(uid, estado, revision, forzar) {
    const c = await this.pool.getConnection();
    try {
      await c.beginTransaction();
      const [r] = await c.query('SELECT revision, estado, actualizado FROM partidas WHERE uid = ? FOR UPDATE', [uid]);
      const prev = r[0];
      if (prev && prev.revision !== revision && !forzar) { await c.rollback(); return { ok: false, fila: { estado: JSON.parse(prev.estado), revision: prev.revision, actualizado: Number(prev.actualizado) } }; }
      const fila = { estado, revision: (prev?.revision ?? 0) + 1, actualizado: Date.now() };
      await c.query('REPLACE INTO partidas (uid, estado, revision, actualizado) VALUES (?, ?, ?, ?)', [uid, JSON.stringify(estado), fila.revision, fila.actualizado]);
      await c.commit();
      return { ok: true, fila };
    } catch (e) { await c.rollback(); throw e; } finally { c.release(); }
  }
  async borrarPartida(uid) { await this.pool.query('DELETE FROM partidas WHERE uid = ?', [uid]); }
}

export async function crearAlmacen() {
  const s = process.env.DB_HOST && process.env.DB_USER && process.env.DB_NAME ? new AlmacenMySQL() : new AlmacenJSON(process.env.DATA_FILE ?? join(raiz, 'data', 'panem.json'));
  await s.init();
  return s;
}

// ---------------------------------------------------------------- contraseñas y sesiones
const hashClave = (clave) => { const sal = randomBytes(16); const h = scryptSync(clave, sal, 64, { N: 16384, r: 8, p: 1 }); return `scrypt$${sal.toString('hex')}$${h.toString('hex')}`; };
const verificar = (clave, guardado) => {
  const [, salHex, hHex] = String(guardado).split('$');
  if (!salHex || !hHex) return false;
  const h = scryptSync(clave, Buffer.from(salHex, 'hex'), 64, { N: 16384, r: 8, p: 1 });
  return timingSafeEqual(h, Buffer.from(hHex, 'hex'));
};
const sha = (t) => createHash('sha256').update(t).digest('hex');
const cookies = (req) => Object.fromEntries((req.headers.cookie ?? '').split(';').map((c) => c.trim().split('=')).filter((p) => p[0]).map(([k, ...v]) => [k, decodeURIComponent(v.join('='))]));

// límite sencillo de intentos de acceso por IP
const intentos = new Map();
const limitar = (ip) => {
  const ahora = Date.now(), v = (intentos.get(ip) ?? []).filter((t) => ahora - t < 10 * 60_000);
  v.push(ahora); intentos.set(ip, v);
  return v.length > 20;
};

export function crearApp(almacen) {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '1mb' }));
  app.use((req, res, next) => { res.set('X-Content-Type-Options', 'nosniff'); res.set('Referrer-Policy', 'same-origin'); next(); });

  const ponerSesion = async (res, uid) => {
    const token = randomBytes(32).toString('hex');
    await almacen.crearSesion(sha(token), uid, Date.now() + SESION_DIAS * 86400_000);
    res.cookie('panem_sesion', token, { httpOnly: true, sameSite: 'lax', secure: PROD, maxAge: SESION_DIAS * 86400_000, path: '/' });
  };
  const usuario = async (req) => { const t = cookies(req).panem_sesion; return t ? almacen.sesion(sha(t)) : null; };
  const requiere = async (req, res, next) => { try { const u = await usuario(req); if (!u) return res.status(401).json({ error: 'Inicia sesión.' }); req.u = u; next(); } catch (e) { next(e); } };
  const valido = (u, c) => typeof u === 'string' && /^[a-zA-Z0-9_ñÑ]{3,24}$/.test(u) && typeof c === 'string' && c.length >= 8 && c.length <= 200;

  app.get('/api/salud', (req, res) => res.json({ ok: true, almacen: almacen instanceof AlmacenMySQL ? 'mysql' : 'json' }));
  app.get('/api/yo', async (req, res, next) => { try { const u = await usuario(req); res.json({ usuario: u ? { id: u.id, usuario: u.usuario } : null }); } catch (e) { next(e); } });
  app.post('/api/registro', async (req, res, next) => {
    try {
      if (limitar(req.ip)) return res.status(429).json({ error: 'Demasiados intentos. Espera unos minutos.' });
      const { usuario: u, clave } = req.body ?? {};
      if (!valido(u, clave)) return res.status(400).json({ error: 'Usuario de 3 a 24 letras o números y contraseña de al menos 8 caracteres.' });
      if (await almacen.usuarioPorNombre(u)) return res.status(409).json({ error: 'Ese usuario ya existe.' });
      const nu = await almacen.crearUsuario(u, hashClave(clave));
      await ponerSesion(res, nu.id);
      res.status(201).json({ usuario: { id: nu.id, usuario: nu.usuario } });
    } catch (e) { next(e); }
  });
  app.post('/api/entrar', async (req, res, next) => {
    try {
      if (limitar(req.ip)) return res.status(429).json({ error: 'Demasiados intentos. Espera unos minutos.' });
      const { usuario: u, clave } = req.body ?? {};
      const fila = typeof u === 'string' ? await almacen.usuarioPorNombre(u) : null;
      if (!fila || typeof clave !== 'string' || !verificar(clave, fila.hash)) return res.status(401).json({ error: 'Usuario o contraseña incorrectos.' });
      await ponerSesion(res, fila.id);
      res.json({ usuario: { id: fila.id, usuario: fila.usuario } });
    } catch (e) { next(e); }
  });
  app.post('/api/salir', async (req, res, next) => {
    try { const t = cookies(req).panem_sesion; if (t) await almacen.borrarSesion(sha(t)); res.clearCookie('panem_sesion', { path: '/' }); res.json({ ok: true }); } catch (e) { next(e); }
  });
  app.get('/api/partida', requiere, async (req, res, next) => {
    try { const p = await almacen.partida(req.u.id); if (!p) return res.status(404).json({ error: 'Sin partida.' }); res.json(p); } catch (e) { next(e); }
  });
  app.put('/api/partida', requiere, async (req, res, next) => {
    try {
      const { estado, revision, forzar } = req.body ?? {};
      if (!estado || typeof estado !== 'object' || estado.version !== 1 || typeof revision !== 'number') return res.status(400).json({ error: 'Partida no válida.' });
      const r = await almacen.guardarPartida(req.u.id, estado, revision, !!forzar);
      if (!r.ok) return res.status(409).json(r.fila);
      res.json({ revision: r.fila.revision, actualizado: r.fila.actualizado });
    } catch (e) { next(e); }
  });
  app.delete('/api/partida', requiere, async (req, res, next) => { try { await almacen.borrarPartida(req.u.id); res.json({ ok: true }); } catch (e) { next(e); } });
  app.use('/api', (req, res) => res.status(404).json({ error: 'No existe.' }));

  // juego compilado
  const dist = join(raiz, 'dist');
  app.use(express.static(dist, { index: 'index.html', maxAge: '1h', setHeaders: (res, p) => { if (p.endsWith('.html')) res.set('Cache-Control', 'no-cache'); } }));
  app.get('*', (req, res) => existsSync(join(dist, 'index.html')) ? res.sendFile(join(dist, 'index.html')) : res.status(404).send('Compila primero: npm run build'));
  // eslint-disable-next-line no-unused-vars
  app.use((err, req, res, next) => { console.error(err); res.status(500).json({ error: 'Error del servidor.' }); });
  return app;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const almacen = await crearAlmacen();
  crearApp(almacen).listen(PORT, () => console.log(`Panem en http://localhost:${PORT} (almacén: ${almacen instanceof AlmacenMySQL ? 'MySQL' : 'JSON'})`));
}
