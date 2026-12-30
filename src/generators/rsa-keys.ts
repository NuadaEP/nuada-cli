import { generateKeyPairSync } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

export function writeRsaKeyPair(apiRoot: string): void {
  const keysDir = path.join(apiRoot, 'keys');
  fs.mkdirSync(keysDir, { recursive: true });

  const { privateKey, publicKey } = generateKeyPairSync('rsa', {
    modulusLength: 2048,
    publicKeyEncoding: { type: 'spki', format: 'pem' },
    privateKeyEncoding: { type: 'pkcs8', format: 'pem' },
  });

  fs.writeFileSync(path.join(keysDir, 'private.pem'), privateKey, {
    encoding: 'utf8',
    mode: 0o600,
  });
  fs.writeFileSync(path.join(keysDir, 'public.pem'), publicKey, {
    encoding: 'utf8',
    mode: 0o644,
  });
}
