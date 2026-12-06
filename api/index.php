<?php
// API de Panem en PHP para hosting compartido sin Node.js (Hostinger Unlimited).
// Misma interfaz que server/index.mjs: cuentas, sesión por cookie y partidas con revisión (409 si es vieja).
// Credenciales de MySQL en config.php, que solo existe en el servidor (no está en el repositorio).
declare(strict_types=1);
header('Content-Type: application/json; charset=utf-8');
header('X-Content-Type-Options: nosniff');
header('Cache-Control: no-store');

const SESION_DIAS = 60;

function salir(int $code, array $data): void { http_response_code($code); echo json_encode($data, JSON_UNESCAPED_UNICODE); exit; }

$cfgPath = __DIR__ . '/config.php';
if (!is_file($cfgPath)) salir(503, ['error' => 'Servidor sin configurar.']);
$cfg = require $cfgPath;
try {
  $db = new PDO("mysql:host={$cfg['host']};port={$cfg['port']};dbname={$cfg['name']};charset=utf8mb4", $cfg['user'], $cfg['password'], [PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION, PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC]);
  $db->exec('CREATE TABLE IF NOT EXISTS usuarios (id INT AUTO_INCREMENT PRIMARY KEY, usuario VARCHAR(24) NOT NULL UNIQUE, hash VARCHAR(255) NOT NULL, creado BIGINT NOT NULL) CHARACTER SET utf8mb4');
  $db->exec('CREATE TABLE IF NOT EXISTS sesiones (token CHAR(64) PRIMARY KEY, uid INT NOT NULL, caduca BIGINT NOT NULL, INDEX(uid)) CHARACTER SET utf8mb4');
  $db->exec('CREATE TABLE IF NOT EXISTS partidas (uid INT PRIMARY KEY, estado MEDIUMTEXT NOT NULL, revision INT NOT NULL, actualizado BIGINT NOT NULL) CHARACTER SET utf8mb4');
  $db->exec('CREATE TABLE IF NOT EXISTS intentos (ip VARCHAR(64) NOT NULL, t BIGINT NOT NULL, INDEX(ip, t)) CHARACTER SET utf8mb4');
} catch (Throwable $e) { error_log((string)$e); salir(500, ['error' => 'Error de base de datos.']); }

$ms = fn() => (int) floor(microtime(true) * 1000);
$ruta = preg_replace('#^.*/api/?#', '', parse_url($_SERVER['REQUEST_URI'] ?? '', PHP_URL_PATH) ?? '');
$metodo = $_SERVER['REQUEST_METHOD'] ?? 'GET';
$cuerpo = json_decode(file_get_contents('php://input') ?: 'null', true);
if (strlen(file_get_contents('php://input') ?: '') > 1024 * 1024) salir(413, ['error' => 'Demasiado grande.']);

function usuarioActual(PDO $db): ?array {
  $t = $_COOKIE['panem_sesion'] ?? '';
  if (!preg_match('/^[a-f0-9]{64}$/', $t)) return null;
  $q = $db->prepare('SELECT u.id, u.usuario FROM sesiones s JOIN usuarios u ON u.id = s.uid WHERE s.token = ? AND s.caduca > ?');
  $q->execute([hash('sha256', $t), (int) floor(microtime(true) * 1000)]);
  return $q->fetch() ?: null;
}
function ponerSesion(PDO $db, int $uid): void {
  $t = bin2hex(random_bytes(32));
  $cad = (int) floor(microtime(true) * 1000) + SESION_DIAS * 86400000;
  $db->prepare('INSERT INTO sesiones (token, uid, caduca) VALUES (?, ?, ?)')->execute([hash('sha256', $t), $uid, $cad]);
  setcookie('panem_sesion', $t, ['expires' => time() + SESION_DIAS * 86400, 'path' => '/', 'secure' => true, 'httponly' => true, 'samesite' => 'Lax']);
}
function limitar(PDO $db): void {
  $ip = substr($_SERVER['REMOTE_ADDR'] ?? '?', 0, 64); $ahora = (int) floor(microtime(true) * 1000);
  $db->prepare('DELETE FROM intentos WHERE t < ?')->execute([$ahora - 600000]);
  $q = $db->prepare('SELECT COUNT(*) n FROM intentos WHERE ip = ?'); $q->execute([$ip]);
  if ((int) $q->fetch()['n'] >= 20) salir(429, ['error' => 'Demasiados intentos. Espera unos minutos.']);
  $db->prepare('INSERT INTO intentos (ip, t) VALUES (?, ?)')->execute([$ip, $ahora]);
}
$valido = fn($u, $c) => is_string($u) && preg_match('/^[a-zA-Z0-9_ñÑ]{3,24}$/u', $u) && is_string($c) && strlen($c) >= 8 && strlen($c) <= 200;

try {
  if ($ruta === 'salud') salir(200, ['ok' => true, 'almacen' => 'mysql-php']);
  if ($ruta === 'yo') { $u = usuarioActual($db); salir(200, ['usuario' => $u ? ['id' => (int) $u['id'], 'usuario' => $u['usuario']] : null]); }
  if ($ruta === 'registro' && $metodo === 'POST') {
    limitar($db);
    $u = $cuerpo['usuario'] ?? null; $c = $cuerpo['clave'] ?? null;
    if (!$valido($u, $c)) salir(400, ['error' => 'Usuario de 3 a 24 letras o números y contraseña de al menos 8 caracteres.']);
    $q = $db->prepare('SELECT id FROM usuarios WHERE usuario = ?'); $q->execute([$u]);
    if ($q->fetch()) salir(409, ['error' => 'Ese usuario ya existe.']);
    $db->prepare('INSERT INTO usuarios (usuario, hash, creado) VALUES (?, ?, ?)')->execute([$u, password_hash($c, PASSWORD_DEFAULT), $ms()]);
    $id = (int) $db->lastInsertId(); ponerSesion($db, $id);
    salir(201, ['usuario' => ['id' => $id, 'usuario' => $u]]);
  }
  if ($ruta === 'entrar' && $metodo === 'POST') {
    limitar($db);
    $u = $cuerpo['usuario'] ?? null; $c = $cuerpo['clave'] ?? null;
    $q = $db->prepare('SELECT id, usuario, hash FROM usuarios WHERE usuario = ?'); $q->execute([is_string($u) ? $u : '']);
    $f = $q->fetch();
    if (!$f || !is_string($c) || !password_verify($c, $f['hash'])) salir(401, ['error' => 'Usuario o contraseña incorrectos.']);
    ponerSesion($db, (int) $f['id']);
    salir(200, ['usuario' => ['id' => (int) $f['id'], 'usuario' => $f['usuario']]]);
  }
  if ($ruta === 'salir' && $metodo === 'POST') {
    $t = $_COOKIE['panem_sesion'] ?? '';
    if ($t) $db->prepare('DELETE FROM sesiones WHERE token = ?')->execute([hash('sha256', $t)]);
    setcookie('panem_sesion', '', ['expires' => 1, 'path' => '/', 'secure' => true, 'httponly' => true, 'samesite' => 'Lax']);
    salir(200, ['ok' => true]);
  }
  if ($ruta === 'partida') {
    $u = usuarioActual($db);
    if (!$u) salir(401, ['error' => 'Inicia sesión.']);
    $uid = (int) $u['id'];
    if ($metodo === 'GET') {
      $q = $db->prepare('SELECT estado, revision, actualizado FROM partidas WHERE uid = ?'); $q->execute([$uid]);
      $f = $q->fetch(); if (!$f) salir(404, ['error' => 'Sin partida.']);
      salir(200, ['estado' => json_decode($f['estado']), 'revision' => (int) $f['revision'], 'actualizado' => (int) $f['actualizado']]);
    }
    if ($metodo === 'PUT') {
      $estado = $cuerpo['estado'] ?? null; $rev = $cuerpo['revision'] ?? null; $forzar = !empty($cuerpo['forzar']);
      if (!is_array($estado) || ($estado['version'] ?? null) !== 1 || !is_int($rev)) salir(400, ['error' => 'Partida no válida.']);
      $db->beginTransaction();
      $q = $db->prepare('SELECT estado, revision, actualizado FROM partidas WHERE uid = ? FOR UPDATE'); $q->execute([$uid]);
      $prev = $q->fetch();
      if ($prev && (int) $prev['revision'] !== $rev && !$forzar) { $db->rollBack(); salir(409, ['estado' => json_decode($prev['estado']), 'revision' => (int) $prev['revision'], 'actualizado' => (int) $prev['actualizado']]); }
      $nueva = ($prev ? (int) $prev['revision'] : 0) + 1; $act = $ms();
      $db->prepare('REPLACE INTO partidas (uid, estado, revision, actualizado) VALUES (?, ?, ?, ?)')->execute([$uid, json_encode($estado, JSON_UNESCAPED_UNICODE), $nueva, $act]);
      $db->commit();
      salir(200, ['revision' => $nueva, 'actualizado' => $act]);
    }
    if ($metodo === 'DELETE') { $db->prepare('DELETE FROM partidas WHERE uid = ?')->execute([$uid]); salir(200, ['ok' => true]); }
  }
  salir(404, ['error' => 'No existe.']);
} catch (Throwable $e) { if ($db->inTransaction()) $db->rollBack(); error_log((string)$e); salir(500, ['error' => 'Error del servidor.']); }
