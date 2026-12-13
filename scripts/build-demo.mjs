import { copyFile, mkdir } from 'node:fs/promises';
import { constants } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const destination = resolve(process.argv[2] || '.demo-site');
await mkdir(destination);
const inputs = [
  ['../demo/index.html', 'index.html'],
  ['../demo/style.css', 'style.css'],
  ['../demo/app.js', 'app.js'],
  ['../src/organization.js', 'organization.js'],
];
for (const [input, name] of inputs) {
  await copyFile(fileURLToPath(new URL(input, import.meta.url)), resolve(destination, name), constants.COPYFILE_EXCL);
}
console.log('Built the static demo in ' + destination);
