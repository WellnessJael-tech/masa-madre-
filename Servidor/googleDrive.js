// Servidor/googleDrive.js — conector opcional a Google Drive (cuenta de servicio, sin dependencias).
// Sube una propuesta HTML y Drive la convierte a Google Doc editable.
// Variables: GOOGLE_SERVICE_ACCOUNT_JSON (JSON en una línea o ruta al .json) y GOOGLE_DRIVE_FOLDER_ID.
// La carpeta de Drive debe estar COMPARTIDA con el correo de la cuenta de servicio (rol Editor).
import crypto from 'crypto';
import fs from 'fs';

export const driveConfigured = () => Boolean(process.env.GOOGLE_SERVICE_ACCOUNT_JSON && process.env.GOOGLE_DRIVE_FOLDER_ID);

function loadCredentials() {
  const raw = process.env.GOOGLE_SERVICE_ACCOUNT_JSON.trim();
  return JSON.parse(raw.startsWith('{') ? raw : fs.readFileSync(raw, 'utf8'));
}

const b64url = (v) => Buffer.from(v).toString('base64url');

async function accessToken(cred) {
  const now = Math.floor(Date.now() / 1000);
  const unsigned = `${b64url(JSON.stringify({ alg: 'RS256', typ: 'JWT' }))}.${b64url(JSON.stringify({
    iss: cred.client_email, scope: 'https://www.googleapis.com/auth/drive.file',
    aud: 'https://oauth2.googleapis.com/token', iat: now, exp: now + 3300
  }))}`;
  const sig = crypto.createSign('RSA-SHA256').update(unsigned).sign(cred.private_key).toString('base64url');
  const res = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion: `${unsigned}.${sig}` }),
    signal: AbortSignal.timeout(10000)
  });
  const data = await res.json();
  if (!res.ok) throw new Error(`Google OAuth: ${data.error_description || data.error}`);
  return data.access_token;
}

/** @returns {Promise<{id:string, url:string}>} */
export async function uploadHtmlAsGoogleDoc({ name, html }) {
  const cred = loadCredentials();
  const token = await accessToken(cred);
  const boundary = `ewb${crypto.randomBytes(8).toString('hex')}`;
  const meta = { name, mimeType: 'application/vnd.google-apps.document', parents: [process.env.GOOGLE_DRIVE_FOLDER_ID] };
  const body = `--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify(meta)}\r\n--${boundary}\r\nContent-Type: text/html; charset=UTF-8\r\n\r\n${html}\r\n--${boundary}--`;
  const res = await fetch('https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&supportsAllDrives=true&fields=id,webViewLink', {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': `multipart/related; boundary=${boundary}` },
    body,
    signal: AbortSignal.timeout(20000)
  });
  const data = await res.json();
  if (!res.ok) throw new Error(`Google Drive: ${data.error?.message || res.status}`);
  return { id: data.id, url: data.webViewLink };
}
