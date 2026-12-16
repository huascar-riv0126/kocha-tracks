import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const envFile = resolve(root, 'src/environments/environment.production.ts');
const configuredApiBaseUrl = process.env.API_BASE_URL;
const apiBaseUrl = (
  configuredApiBaseUrl || 'https://kocha-tracks.onrender.com'
).replace(/\/+$/, '');

if (configuredApiBaseUrl) {
  const content = `export const environment = {\n  apiBaseUrl: '${apiBaseUrl.replace(/'/g, "\\'")}' };\n`;
  if (readFileSync(envFile, 'utf8') !== content) {
    writeFileSync(envFile, content);
  }
}

console.log(`Production API URL: ${apiBaseUrl}`);
