// Crea la llave que firma la aplicacion de Android y la guarda en los secretos de GitHub. Se usa una sola vez.
//   node nube/llave.mjs          necesita Git (trae openssl) y gh con la sesion iniciada por la persona
import fs from 'node:fs'; import path from 'node:path'; import os from 'node:os'; import { execFileSync } from 'node:child_process'; import { randomBytes } from 'node:crypto';
const D = path.join(os.homedir(), '.rasante'), F = path.join(D, 'llave.p12'), C = path.join(D, 'llave.clave.txt'), solo = process.argv.includes('--sin-subir');
const OS = ['openssl', 'C:/Program Files/Git/usr/bin/openssl.exe', 'C:/Program Files/Git/mingw64/bin/openssl.exe'].find((x) => { try { execFileSync(x, ['version'], { stdio: 'ignore' }); return true; } catch { return false; } });
if (!fs.existsSync(F)) {
  if (!OS) { console.error('No encuentro openssl. Viene con Git para Windows.'); process.exit(1); }
  fs.mkdirSync(D, { recursive: true, mode: 0o700 }); const cl = randomBytes(18).toString('hex'), k = path.join(D, 'k.pem'), c = path.join(D, 'c.pem'); fs.writeFileSync(C, cl, { mode: 0o600 });
  try { execFileSync(OS, ['req', '-x509', '-newkey', 'rsa:3072', '-nodes', '-keyout', k, '-out', c, '-days', '10950', '-subj', '/CN=Rasante'], { stdio: 'ignore' }); execFileSync(OS, ['pkcs12', '-export', '-inkey', k, '-in', c, '-name', 'rasante', '-out', F, '-passout', `file:${C}`], { stdio: 'ignore' }); } finally { fs.rmSync(k, { force: true }); fs.rmSync(c, { force: true }); }
  console.log(`Llave creada en ${D}. Guarda una copia de esa carpeta: sin ella no se puede actualizar la aplicación.`);
} else console.log('La llave ya existía: uso la misma.');
if (!solo) { execFileSync('gh', ['secret', 'set', 'RASANTE_LLAVE'], { input: fs.readFileSync(F).toString('base64') }); execFileSync('gh', ['secret', 'set', 'RASANTE_CLAVE_LLAVE'], { input: fs.readFileSync(C, 'utf8') }); console.log('Guardada en los secretos del repositorio.'); }
