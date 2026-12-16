// Servidor/fortress/run.js — FORTRESS: respaldos cifrados (AES-256-GCM) + registro en BackupLog.
// Solo módulos nativos de Node 20: corre en un contenedor node:alpine sin `npm install`.
//
//   node run.js                       → bucle: respalda cada FORTRESS_INTERVAL_HOURS
//   node run.js --once                → un respaldo y sale
//   node run.js --decrypt in.enc out  → descifra (requiere FORTRESS_KEY)
//
// Formato .enc: "FRTR1" | salt(16) | iv(12) | ciphertext | authTag(16). Clave = scrypt(FORTRESS_KEY, salt).
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { pipeline } from 'node:stream/promises';

const run = promisify(execFile);
const env = process.env;
const API = (env.FORTRESS_API || 'http://host.docker.internal:4000/api').replace(/\/$/, '');
const TOKEN = env.FORTRESS_TOKEN || 'fortress-dev-token';
const OUT_DIR = env.OUT_DIR || '/backups';
const SQLITE_PATH = env.SQLITE_PATH || '/data/prisma/dev.db';
const PLAN = env.FORTRESS_PLAN || 'DB_BASICO';          // DB_BASICO (diario) | DB_AVANZADO (cada 6 h)
const HOURS = Number(env.FORTRESS_INTERVAL_HOURS) || (PLAN === 'DB_AVANZADO' ? 6 : 24);
const MAGIC = Buffer.from('FRTR1');

const passphrase = () => {
  if (!env.FORTRESS_KEY || env.FORTRESS_KEY.length < 16) throw new Error('FORTRESS_KEY (mínimo 16 caracteres) es obligatoria.');
  return env.FORTRESS_KEY;
};

async function encryptFile(src, dest) {
  const salt = crypto.randomBytes(16);
  const iv = crypto.randomBytes(12);
  const key = crypto.scryptSync(passphrase(), salt, 32);
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
  const out = fs.createWriteStream(dest, { mode: 0o600 });
  out.write(Buffer.concat([MAGIC, salt, iv]));
  await pipeline(fs.createReadStream(src), cipher, out, { end: false });
  out.end(cipher.getAuthTag());
  await new Promise((r) => out.on('finish', r));
}

async function decryptFile(src, dest) {
  const buf = fs.readFileSync(src);
  if (!buf.subarray(0, 5).equals(MAGIC)) throw new Error('Archivo no es FRTR1.');
  const salt = buf.subarray(5, 21);
  const iv = buf.subarray(21, 33);
  const tag = buf.subarray(buf.length - 16);
  const decipher = crypto.createDecipheriv('aes-256-gcm', crypto.scryptSync(passphrase(), salt, 32), iv);
  decipher.setAuthTag(tag);
  fs.writeFileSync(dest, Buffer.concat([decipher.update(buf.subarray(33, buf.length - 16)), decipher.final()]));
}

async function report(entry) {
  try {
    const res = await fetch(`${API}/backups/log`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-fortress-token': TOKEN },
      body: JSON.stringify(entry)
    });
    if (!res.ok) console.error('[fortress] API rechazó el registro:', res.status);
  } catch (e) {
    console.error('[fortress] No se pudo registrar en BackupLog:', e.message);
  }
}

async function backupTarget({ target, engine, dump }) {
  const stamp = new Date().toISOString().replace(/[:.]/g, '-');
  const tmp = path.join(OUT_DIR, `.tmp_${target}_${stamp}`);
  const dest = path.join(OUT_DIR, `${target}_${stamp}.enc`);
  try {
    await dump(tmp);
    await encryptFile(tmp, dest);
    const sizeBytes = fs.statSync(dest).size;
    console.log(`[fortress] OK ${target} (${engine}) → ${dest} ${sizeBytes} B`);
    await report({ target, engine, plan: PLAN, file: path.basename(dest), sizeBytes, encrypted: true, status: 'OK' });
  } catch (e) {
    console.error(`[fortress] ERROR ${target}:`, e.message);
    await report({ target, engine, plan: PLAN, file: '', sizeBytes: 0, encrypted: true, status: 'ERROR' });
  } finally {
    fs.rmSync(tmp, { force: true });
  }
}

async function cycle() {
  fs.mkdirSync(OUT_DIR, { recursive: true });
  if (fs.existsSync(SQLITE_PATH)) {
    await backupTarget({
      target: 'plataforma-titanium', engine: 'SQLite',
      dump: (tmp) => run('sqlite3', [`file:${SQLITE_PATH}?mode=ro`, `.backup '${tmp}'`])
    });
  } else console.warn(`[fortress] SQLITE_PATH no existe: ${SQLITE_PATH}`);
  if (env.PG_URL) {
    await backupTarget({
      target: 'clientes-postgres', engine: 'PostgreSQL',
      dump: (tmp) => run('pg_dump', ['--format=custom', `--dbname=${env.PG_URL}`, '-f', tmp])
    });
  }
  // Retención: elimina .enc más viejos que FORTRESS_RETENTION_DAYS (por defecto 14).
  const maxAge = (Number(env.FORTRESS_RETENTION_DAYS) || 14) * 86400000;
  for (const f of fs.readdirSync(OUT_DIR)) {
    const p = path.join(OUT_DIR, f);
    if (f.endsWith('.enc') && Date.now() - fs.statSync(p).mtimeMs > maxAge) fs.rmSync(p);
  }
}

const args = process.argv.slice(2);
if (args[0] === '--decrypt') {
  await decryptFile(args[1], args[2]);
  console.log('Descifrado →', args[2]);
} else {
  passphrase();
  await cycle();
  if (!args.includes('--once')) {
    console.log(`[fortress] plan ${PLAN}: próximo respaldo cada ${HOURS} h`);
    setInterval(() => cycle().catch((e) => console.error('[fortress]', e.message)), HOURS * 3600 * 1000);
  }
}
