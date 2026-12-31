import { mkdir, copyFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const root = new URL('../', import.meta.url);
const target = new URL('../docs/src/', import.meta.url);
await mkdir(fileURLToPath(target), { recursive: true });
for (const name of ['canoe','kayak','rowboat','jonboat','scene','motorboat','jetski','sailboat']) {
  await copyFile(fileURLToPath(new URL(`src/${name}.mjs`, root)), fileURLToPath(new URL(`${name}.mjs`, target)));
}
await copyFile(fileURLToPath(new URL('icon.svg', root)), fileURLToPath(new URL('docs/icon.svg', root)));
