import { mkdir, copyFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const root = new URL('../', import.meta.url);
const target = new URL('../docs/src/', import.meta.url);
await mkdir(fileURLToPath(target), { recursive: true });
await copyFile(fileURLToPath(new URL('src/canoe.mjs', root)), fileURLToPath(new URL('canoe.mjs', target)));
await copyFile(fileURLToPath(new URL('src/kayak.mjs', root)), fileURLToPath(new URL('kayak.mjs', target)));
await copyFile(fileURLToPath(new URL('src/rowboat.mjs', root)), fileURLToPath(new URL('rowboat.mjs', target)));
await copyFile(fileURLToPath(new URL('src/jonboat.mjs', root)), fileURLToPath(new URL('jonboat.mjs', target)));
await copyFile(fileURLToPath(new URL('icon.svg', root)), fileURLToPath(new URL('docs/icon.svg', root)));
