import { createCanoeHull } from './src/canoe.mjs';
import { createKayakHull } from './src/kayak.mjs';
import { createRowboatHull } from './src/rowboat.mjs';
import { createJonboatHull } from './src/jonboat.mjs';
import { createMotorboat } from './src/motorboat.mjs';
import { createJetSki } from './src/jetski.mjs';
import { createSailboat } from './src/sailboat.mjs';

const canvas = document.querySelector('#scene');
const ctx = canvas.getContext('2d');
const sliders = ['length', 'beam', 'draft'].map((id) => document.querySelector(`#${id}`));
const spinButton = document.querySelector('#spin');
let yaw = 0.62;
let spinning = true;
let hull;
let craft = 'canoe';
const presets = {
  canoe: { length: 4.8, beam: 0.9, draft: 0.3, stations: 12, factory: createCanoeHull,
    title: 'A canoe, shaped in code.', description: 'Adjust the proportions and turn the model. This open-top mesh is generated here in your browser.', note: 'An open-top visual hull—not a buoyancy or paddling simulation.' },
  kayak: { length: 3.6, beam: 0.62, draft: 0.18, stations: 16, factory: createKayakHull,
    title: 'A kayak, with room to paddle.', description: 'A narrower hull carries a raised deck around an open cockpit. Change its proportions or turn it to inspect the shape.', note: 'The cockpit is a real opening in the deck mesh. This is visual geometry, not water physics.' },
  rowboat: { length: 4.2, beam: 1.4, draft: 0.32, stations: 12, factory: createRowboatHull,
    title: 'A rowboat, broad and open.', description: 'A pointed bow, broad transom and two seats give this open hull room for a pair of rowers.', note: 'A visual hull and seats—not an oar or water simulation.' },
  jonboat: { length: 4, beam: 1.5, draft: 0.25, stations: 10, factory: createJonboatHull,
    title: 'A jonboat, flat and practical.', description: 'A shallow flat-bottomed hull with squared ends and an open interior, generated from six-point sections.', note: 'This flat-bottomed mesh is visual geometry, not a loading or flotation model.' },
  motorboat: { length: 6, beam: 2.2, draft: 0.35, stations: 16, factory: createMotorboat,
    title: 'A motorboat with a pilothouse.', description: 'Sculpted chine hull, recessed deck, upholstered seats, helm, framed glazing, cabin roof, bow rails and an outboard.', note: 'Materials and fittings are actual rendered geometry. Propulsion and flotation remain visual only.' },
  jetski: { length: 3.2, beam: 1.15, draft: 0.2, stations: 16, factory: createJetSki,
    title: 'A jet ski built for one or two.', description: 'A closed sculpted bow meets recessed footwells, an upholstered saddle, console and handlebars; the jet outlet sits aft.', note: 'Personal watercraft geometry, not a powered motion or wake simulation.' },
  sailboat: { length: 5.2, beam: 1.7, draft: 0.3, stations: 16, factory: createSailboat,
    title: 'A sailboat with a working silhouette.', description: 'A broad cockpit, deck, fin keel, mast, boom and curved sailcloth panels build the rig above a shaped hull.', note: 'Visual rigging only: sails do not trim or generate forces.' },
};
let lastFrame = 0;

function rebuild() {
  const [length, beam, draft] = sliders.map((input) => Number(input.value));
  hull = presets[craft].factory({ length, beam, draft, stations: presets[craft].stations });
  document.querySelector('#stations').textContent = presets[craft].stations;
  document.querySelector('#length-value').value = `${length.toFixed(1)} m`;
  document.querySelector('#beam-value').value = `${beam.toFixed(2)} m`;
  document.querySelector('#draft-value').value = `${draft.toFixed(2)} m`;
  document.querySelector('#faces').textContent = hull.triangles.length;
}

function selectCraft(next) {
  craft = next;
  const config = presets[craft];
  sliders.forEach((input, i) => { input.max = i === 1 ? (craft === 'motorboat' ? '3.0' : '1.8') : '6.5'; input.value = config[['length', 'beam', 'draft'][i]]; });
  document.querySelector('#craft-title').textContent = config.title;
  document.querySelector('#craft-description').textContent = config.description;
  document.querySelector('#craft-note').textContent = config.note;
  document.querySelector('#craft-number').textContent = String(Object.keys(presets).indexOf(craft) + 1).padStart(2, '0');
  document.querySelector('#craft-label').textContent = `/ ${craft.toUpperCase()}`;
  canvas.setAttribute('aria-label', `Rotating procedural ${craft} hull`);
  for (const button of document.querySelectorAll('[data-craft]')) {
    const active = button.dataset.craft === craft;
    button.classList.toggle('active', active);
    button.setAttribute('aria-pressed', String(active));
  }
  rebuild();
}

function resize() {
  const ratio = Math.min(window.devicePixelRatio || 1, 2);
  const width = canvas.clientWidth;
  const height = canvas.clientHeight;
  canvas.width = Math.round(width * ratio);
  canvas.height = Math.round(height * ratio);
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
}

function draw(time) {
  const dt = Math.min(50, time - (lastFrame || time));
  lastFrame = time;
  if (spinning) yaw += dt * 0.00023;
  const w = canvas.clientWidth;
  const h = canvas.clientHeight;
  ctx.clearRect(0, 0, w, h);
  const cx = w * 0.5;
  const maxHeight = Math.max(...hull.vertices.map(v => v[2]));
  const tall = maxHeight > 2;
  const cy = h * (tall ? .79 : .52);
  const scale = Math.min(w / 6.9, h / (tall ? maxHeight * 1.16 : 2.6));
  const camera = hull.vertices.map(([x, y, z]) => {
    const rx = x * Math.cos(yaw) - y * Math.sin(yaw);
    const ry = x * Math.sin(yaw) + y * Math.cos(yaw);
    return [cx + rx * scale, cy + (ry * 0.53 - z * 0.85) * scale, ry * 0.85 + z * 0.53];
  });
  ctx.strokeStyle = '#9ed2d41b';
  ctx.lineWidth = 1;
  for (let i = 1; i <= 5; i++) {
    ctx.beginPath();
    ctx.ellipse(cx, cy + i * 5, scale * (2.6 + i * 0.24), scale * (0.52 + i * 0.13), 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  const faces = hull.triangles.map((indices, i) => ({
    indices, i,
    depth: indices.reduce((sum, index) => sum + camera[index][2], 0) / 3,
    z: indices.reduce((sum, index) => sum + hull.vertices[index][2], 0) / 3,
  })).sort((a, b) => a.depth - b.depth);
  ctx.save();
  ctx.shadowColor = '#02131acc';
  ctx.shadowBlur = 24;
  ctx.shadowOffsetY = 19;
  for (const face of faces) {
    ctx.beginPath();
    const [first, ...rest] = face.indices;
    ctx.moveTo(camera[first][0], camera[first][1]);
    for (const index of rest) ctx.lineTo(camera[index][0], camera[index][1]);
    ctx.closePath();
    if (hull.materials) {
      const material = hull.materials[hull.faceMaterials[face.i]];
      const [a,b,c] = face.indices.map(index => hull.vertices[index]);
      const u=b.map((n,i)=>n-a[i]), v=c.map((n,i)=>n-a[i]);
      const normal=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];
      const norm=Math.hypot(...normal)||1;
      const light=Math.max(.48,Math.min(1.12,.72+.25*(normal[0]*-.3+normal[1]*-.5+normal[2]*.8)/norm));
      const rgb=material.color.match(/\w\w/g).map(hex=>parseInt(hex,16));
      ctx.fillStyle=`rgba(${rgb.map(n=>Math.round(Math.min(255,n*light))).join(',')},${material.opacity??1})`;
    } else ctx.fillStyle = face.z < -0.13 ? '#185365' : face.depth > 0 ? '#3c94a2' : '#287889';
    ctx.fill();
    ctx.shadowColor = 'transparent';
    ctx.strokeStyle = hull.materials ? '#15333a20' : '#0c435377';
    ctx.lineWidth = hull.materials ? 0.35 : 0.7;
    ctx.stroke();
  }
  ctx.restore();
  if (hull.cockpit?.port.length) {
    const outline = [...hull.cockpit.port, ...hull.cockpit.starboard.toReversed()];
    ctx.beginPath();
    outline.forEach((index, i) => i ? ctx.lineTo(camera[index][0], camera[index][1]) : ctx.moveTo(camera[index][0], camera[index][1]));
    ctx.closePath();
    ctx.fillStyle = '#092a39';
    ctx.fill();
    ctx.strokeStyle = '#d4e7da';
    ctx.lineWidth = 5;
    ctx.stroke();
  }
  if (!hull.materials) for (const [side, indices] of Object.entries(hull.gunwales)) {
    ctx.beginPath();
    indices.forEach((index, i) => i ? ctx.lineTo(camera[index][0], camera[index][1]) : ctx.moveTo(camera[index][0], camera[index][1]));
    ctx.strokeStyle = side === 'port' ? '#b9e3d5' : '#82c9bd';
    ctx.lineWidth = 4;
    ctx.lineJoin = 'round';
    ctx.stroke();
  }
  if (craft === 'canoe') for (const ring of [3, 7]) {
    const a = camera[2 + ring * 5];
    const b = camera[6 + ring * 5];
    ctx.beginPath();
    ctx.moveTo(a[0], a[1]);
    ctx.lineTo(b[0], b[1]);
    ctx.strokeStyle = '#c9b994';
    ctx.lineWidth = 8;
    ctx.lineCap = 'round';
    ctx.stroke();
  }
  for (const [port, starboard] of hull.seats || []) {
    ctx.beginPath();
    ctx.moveTo(camera[port][0], camera[port][1]);
    ctx.lineTo(camera[starboard][0], camera[starboard][1]);
    ctx.strokeStyle = '#c9b994';
    ctx.lineWidth = 10;
    ctx.lineCap = 'round';
    ctx.stroke();
  }
  requestAnimationFrame(draw);
}

for (const input of sliders) input.addEventListener('input', rebuild);
const search = document.querySelector('#craft-search');
search.addEventListener('input', () => {
  const term = search.value.trim().toLowerCase();
  for (const button of document.querySelectorAll('[data-craft]')) button.hidden = !button.textContent.toLowerCase().includes(term);
});
for (const button of document.querySelectorAll('[data-craft]')) {
  button.addEventListener('click', () => selectCraft(button.dataset.craft));
}
spinButton.addEventListener('click', () => {
  spinning = !spinning;
  spinButton.innerHTML = spinning ? 'Pause rotation <span>Ⅱ</span>' : 'Resume rotation <span>↻</span>';
  document.querySelector('#spin-state').textContent = spinning ? 'ON' : 'OFF';
});
let previousX;
canvas.addEventListener('pointerdown', (event) => {
  previousX = event.clientX;
  spinning = false;
  spinButton.innerHTML = 'Resume rotation <span>↻</span>';
  document.querySelector('#spin-state').textContent = 'OFF';
  canvas.setPointerCapture(event.pointerId);
});
canvas.addEventListener('pointermove', (event) => {
  if (previousX === undefined) return;
  yaw += (event.clientX - previousX) * 0.008;
  previousX = event.clientX;
});
canvas.addEventListener('pointerup', () => { previousX = undefined; });
canvas.addEventListener('pointercancel', () => { previousX = undefined; });
new ResizeObserver(resize).observe(canvas);
selectCraft('canoe');
resize();
requestAnimationFrame(draw);
