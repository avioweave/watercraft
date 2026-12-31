import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');

test('published docs demo uses a self-contained mirror of the real hull module', () => {
  const html = read('docs/index.html');
  assert.match(html, /<canvas\b/);
  assert.match(html, /<script type="module" src="\.\/demo\.mjs\?v=webgl-fit"/);
  assert.match(html, /href="\.\/icon\.svg"/);
  assert.equal(read('docs/icon.svg'), read('icon.svg'));
  assert.match(read('docs/demo.mjs'), /from '\.\/src\/canoe\.mjs'/);
  assert.match(html, /data-craft="kayak"/);
  assert.match(read('docs/demo.mjs'), /createKayakHull/);
  assert.equal(read('docs/src/kayak.mjs'), read('src/kayak.mjs'));
  assert.match(html, /data-craft="rowboat"/);
  assert.match(read('docs/demo.mjs'), /createRowboatHull/);
  assert.equal(read('docs/src/rowboat.mjs'), read('src/rowboat.mjs'));
  assert.match(html, /data-craft="jonboat"/);
  assert.match(read('docs/demo.mjs'), /createJonboatHull/);
  assert.equal(read('docs/src/jonboat.mjs'), read('src/jonboat.mjs'));
  assert.equal(read('docs/src/canoe.mjs'), read('src/canoe.mjs'));
  assert.match(html, /data-craft="motorboat"/);
  assert.match(html, /data-craft="jetski"/);
  assert.match(html, /data-craft="sailboat"/);
  assert.equal(read('docs/src/sailboat.mjs'), read('src/sailboat.mjs'));
  assert.match(html, /type="importmap"/);
  assert.match(read('docs/demo.mjs'), /new THREE\.WebGLRenderer/);
  assert.match(read('docs/demo.mjs'), /toThreeWatercraft/);
  assert.match(read('docs/demo.mjs'), /Box3\(\)\.setFromObject\(current\)/);
  assert.equal(read('docs/src/three.mjs'), read('src/three.mjs'));
  assert.ok(read('docs/vendor/three.module.js').length>100000);
  assert.equal(read('docs/src/jetski.mjs'), read('src/jetski.mjs'));
  assert.match(html, /id="craft-search"/);
  assert.match(read('docs/demo.mjs'), /createMotorboat/);
  for (const module of ['motorboat','scene']) assert.equal(read(`docs/src/${module}.mjs`), read(`src/${module}.mjs`));
});
