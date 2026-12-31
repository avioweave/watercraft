// Attachable detail: paddles, oars, life jackets, seat thwarts and a kayak cockpit coaming.
// Real (if simplified) geometry assembled from primitives -- no texture downloads.
import * as THREE from 'three';

export function buildPaddleBlade(length, width, color) {
  const g = new THREE.Group();
  const blade = new THREE.Mesh(
    new THREE.CapsuleGeometry(width / 2, length * 0.55, 4, 10),
    new THREE.MeshStandardMaterial({ color, roughness: 0.55, metalness: 0.02 }),
  );
  blade.scale.set(0.18, 1, 1);
  blade.rotation.z = Math.PI / 2;
  g.add(blade);
  return g;
}

/** A single-blade canoe paddle: shaft + grip + one blade. */
export function buildCanoePaddle({ length = 1.5, color = 0x8a5a2b } = {}) {
  const g = new THREE.Group();
  const shaftMat = new THREE.MeshStandardMaterial({ color: 0xcaa06a, roughness: 0.7 });
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, length * 0.72, 10), shaftMat);
  shaft.position.y = length * 0.14;
  g.add(shaft);
  const grip = new THREE.Mesh(new THREE.SphereGeometry(0.03, 8, 6), shaftMat);
  grip.position.y = length * 0.5;
  g.add(grip);
  const blade = buildPaddleBlade(length * 0.42, 0.2, color);
  blade.position.y = -length * 0.42;
  g.add(blade);
  g.userData.kind = 'canoe-paddle';
  return g;
}

/** A double-bladed kayak paddle: one long shaft, a blade at each end, feathered ~0 for simplicity. */
export function buildKayakPaddle({ length = 2.1, color = 0x3f6ea8 } = {}) {
  const g = new THREE.Group();
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, length * 0.78, 10),
    new THREE.MeshStandardMaterial({ color: 0xcaa06a, roughness: 0.7 }));
  shaft.rotation.z = Math.PI / 2;
  g.add(shaft);
  for (const side of [-1, 1]) {
    const blade = buildPaddleBlade(length * 0.22, 0.18, color);
    blade.rotation.z = Math.PI / 2;
    blade.position.x = side * length * 0.49;
    g.add(blade);
  }
  g.userData.kind = 'kayak-paddle';
  return g;
}

/** A rowing oar: long shaft, small flat blade at one end, used in a pair with oarlocks. */
export function buildOar({ length = 1.9, color = 0x8a5a2b } = {}) {
  const g = new THREE.Group();
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.024, length * 0.8, 10),
    new THREE.MeshStandardMaterial({ color: 0xcaa06a, roughness: 0.7 }));
  shaft.rotation.z = Math.PI / 2;
  g.add(shaft);
  const blade = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.22, 0.09),
    new THREE.MeshStandardMaterial({ color, roughness: 0.6 }));
  blade.position.x = length * 0.46;
  g.add(blade);
  g.userData.kind = 'oar';
  return g;
}

/** A simplified PFD/life jacket: vest torso + two side floatation panels + collar. */
export function buildLifeJacket({ color = 0xff6a00 } = {}) {
  const g = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({ color, roughness: 0.85 });
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.4, 0.14), mat);
  g.add(torso);
  for (const side of [-1, 1]) {
    const panel = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.38, 0.16), mat);
    panel.position.x = side * 0.2;
    g.add(panel);
  }
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.03, 6, 10, Math.PI), mat);
  collar.rotation.x = Math.PI / 2;
  collar.position.y = 0.22;
  g.add(collar);
  g.userData.kind = 'life-jacket';
  return g;
}

/** A flat bench seat spanning the beam at a given half-width. */
export function buildThwart(halfBeam, color = 0x9a7a4e) {
  const w = Math.max(0.2, halfBeam * 1.7);
  return new THREE.Mesh(new THREE.BoxGeometry(w, 0.025, 0.18),
    new THREE.MeshStandardMaterial({ color, roughness: 0.8 }));
}

/** A kayak cockpit coaming: a raised ring on the deck that the paddler sits inside. */
export function buildCockpitCoaming(radiusX = 0.28, radiusZ = 0.22, color = 0x222222) {
  const g = new THREE.Group();
  const ring = new THREE.Mesh(new THREE.TorusGeometry((radiusX + radiusZ) / 2, 0.025, 8, 24),
    new THREE.MeshStandardMaterial({ color, roughness: 0.6 }));
  ring.rotation.x = Math.PI / 2;
  ring.scale.set(radiusX / ((radiusX + radiusZ) / 2), 1, radiusZ / ((radiusX + radiusZ) / 2));
  g.add(ring);
  return g;
}

/** A sit-on-top kayak's raised seat well pad. */
export function buildSeatPad(width = 0.4, color = 0x222222) {
  return new THREE.Mesh(new THREE.CylinderGeometry(width * 0.5, width * 0.55, 0.04, 16),
    new THREE.MeshStandardMaterial({ color, roughness: 0.75 }));
}

/** A small outboard motor mount block on a transom (johnboat). */
export function buildMotor(color = 0x2a2a2a) {
  const g = new THREE.Group();
  const housing = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.07, 0.42, 10),
    new THREE.MeshStandardMaterial({ color, roughness: 0.4, metalness: 0.4 }));
  housing.position.y = -0.18;
  g.add(housing);
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.18, 0.1),
    new THREE.MeshStandardMaterial({ color: 0x3a3a3a, roughness: 0.5, metalness: 0.3 }));
  head.position.y = 0.06;
  g.add(head);
  const tiller = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.3, 6),
    new THREE.MeshStandardMaterial({ color: 0x1a1a1a, roughness: 0.6 }));
  tiller.rotation.z = Math.PI / 2;
  tiller.position.set(-0.18, 0.1, 0);
  g.add(tiller);
  g.userData.kind = 'motor';
  return g;
}
