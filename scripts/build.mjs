import { mkdir, copyFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const root = new URL('../', import.meta.url);
const target = new URL('../docs/src/', import.meta.url);
await mkdir(fileURLToPath(target), { recursive: true });
for (const name of ['canoe','kayak','rowboat','jonboat','small-craft-scene','scene','motorboat','speedboat','pontoon','jetski','sailboat','tourboat','tugboat','yacht','trawler','houseboat','scene-catalog','three','textures','fittings','preview-water']) {
  await copyFile(fileURLToPath(new URL(`src/${name}.mjs`, root)), fileURLToPath(new URL(`${name}.mjs`, target)));
}
for(const name of ['mesh','catalog','hull','material','accessories','behavior','rng'])
  await copyFile(fileURLToPath(new URL(`src/${name}.js`,root)),fileURLToPath(new URL(`${name}.js`,target)));
await copyFile(fileURLToPath(new URL('src/index.js',root)),fileURLToPath(new URL('index.js',target)));
const vendor = new URL('../docs/vendor/', import.meta.url);
await mkdir(fileURLToPath(new URL('addons/controls/',vendor)),{recursive:true});
await copyFile(fileURLToPath(new URL('node_modules/three/build/three.module.js',root)),fileURLToPath(new URL('three.module.js',vendor)));
await copyFile(fileURLToPath(new URL('node_modules/three/examples/jsm/controls/OrbitControls.js',root)),fileURLToPath(new URL('addons/controls/OrbitControls.js',vendor)));
await copyFile(fileURLToPath(new URL('node_modules/three/LICENSE',root)),fileURLToPath(new URL('three-LICENSE',vendor)));
await copyFile(fileURLToPath(new URL('icon.svg', root)), fileURLToPath(new URL('docs/icon.svg', root)));
