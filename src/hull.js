// Pure hull geometry builder: a lofted cross-section swept along the craft's length. No three.js
// dependency here (keeps the unit tests fast and independent of a WebGL/three install) -- mesh.js
// turns the returned flat arrays into a real THREE.BufferGeometry.
//
// Convention: x = length (bow at -length/2, stern at +length/2), y = height (up), z = half-beam axis.
// A station's cross-section is an OPEN polyline from the port gunwale lip, down to the keel, and back
// up to the starboard gunwale lip -- real small craft (canoes, johnboats, rowboats) are open-top
// shells, not closed tubes, so there is no top cap: the polyline simply stops at the lip on both sides.

const PROFILES = {
  // [u, v] pairs, u: 0 (keel centre) -> 1 (gunwale edge); v: 0 (keel) -> 1 (gunwale) -> >1 (rolled lip).
  round: [[0, 0], [0.35, 0.08], [0.7, 0.35], [0.92, 0.7], [1, 1], [0.95, 1.05]],
  flat: [[0, 0], [0.85, 0], [1, 0.15], [1, 1], [0.95, 1.05]],
  vee: [[0, 0], [1, 0.45], [1, 1], [0.95, 1.05]],
};

/** Mirror a half-profile (u >= 0) into a full port-to-starboard polyline. */
function mirrorProfile(half) {
  const left = half.slice(1).map(([u, v]) => [-u, v]).reverse();
  return [...left, ...half];
}

const clamp01 = (x) => Math.max(0, Math.min(1, x));

/** Beam fraction (0..1 of beamMax) at normalized length position t in [0,1]. */
function beamFrac(t, spec) {
  const m = spec.midBeamT;
  const endPow = (tEnd, power, minFrac) => {
    const f = Math.pow(clamp01(tEnd), power);
    return minFrac + (1 - minFrac) * f;
  };
  if (t <= m) return endPow(m === 0 ? 1 : t / m, spec.bowPower, spec.transomBow ? spec.transomBeamFrac : 0);
  return endPow(m === 1 ? 1 : (1 - t) / (1 - m), spec.sternPower, spec.transomStern ? spec.transomBeamFrac : 0);
}

/** Keel rocker (upward curve of the keel line toward bow/stern) at t in [0,1], metres. */
function keelRocker(t, spec) {
  const m = spec.midBeamT;
  const d = t < m ? (m - t) / Math.max(m, 1e-6) : (t - m) / Math.max(1 - m, 1e-6);
  return spec.rocker * Math.pow(clamp01(d), 1.6);
}

/**
 * Build a lofted hull. Returns flat typed arrays ready for a three.js BufferGeometry
 * (position + uv + index), plus the per-station centreline (for seating/paddle placement)
 * and whether each end got a flat transom cap.
 */
export function buildHull(spec) {
  const profileTemplate = PROFILES[spec.crossSection] || PROFILES.round;
  const ring = mirrorProfile(profileTemplate); // shared shape per station
  const cols = ring.length;
  const rows = spec.segmentsLength + 1;
  const L = spec.length, halfL = L / 2, B = spec.beamMax / 2, D = spec.depth;

  const position = [];
  const uv = [];
  const centreline = []; // { x, keelY, halfBeam } per station, for placing seats/accessories

  for (let i = 0; i < rows; i++) {
    const t = i / (rows - 1);
    const x = -halfL + t * L;
    const hb = beamFrac(t, spec) * B;
    const keelY = keelRocker(t, spec);
    centreline.push({ t, x, keelY, halfBeam: hb });
    for (let j = 0; j < cols; j++) {
      const [u, v] = ring[j];
      const y = keelY + v * D;
      const z = u * hb;
      position.push(x, y, z);
      uv.push(t, (j / (cols - 1)));
    }
  }

  const index = [];
  for (let i = 0; i < rows - 1; i++) {
    for (let j = 0; j < cols - 1; j++) {
      const a = i * cols + j, b = i * cols + j + 1, c = (i + 1) * cols + j, d = (i + 1) * cols + j + 1;
      index.push(a, c, b, b, c, d);
    }
  }

  // Flat transom caps: fan-triangulate the end ring when its beam did not taper to (near) zero.
  const capRing = (rowIndex) => {
    const base = rowIndex * cols;
    const tris = [];
    for (let j = 1; j < cols - 2; j++) tris.push(base, base + j, base + j + 1);
    return tris;
  };
  const bowCapped = Boolean(spec.transomBow);
  const sternCapped = Boolean(spec.transomStern);
  if (bowCapped) index.push(...capRing(0).reverse());
  if (sternCapped) index.push(...capRing(rows - 1));

  return {
    position: new Float32Array(position),
    uv: new Float32Array(uv),
    index: (position.length / 3) > 65535 ? new Uint32Array(index) : new Uint32Array(index),
    rows, cols, centreline, bowCapped, sternCapped,
    triangles: index.length / 3,
    vertexCount: position.length / 3,
  };
}

/** Interior length position (metres from midships, + toward stern) for a named seat slot. */
export function seatPosition(spec, slot) {
  const half = spec.length / 2;
  const table = {
    bow: -half * 0.58, stern: half * 0.52, mid: 0, center: -half * 0.05,
  };
  return table[slot] ?? 0;
}

/** Hull cross-section data (keel height + half-beam) at an arbitrary x via linear interpolation. */
export function sectionAt(hullData, x, spec) {
  const half = spec.length / 2;
  const t = clamp01((x + half) / spec.length);
  const rowF = t * (hullData.rows - 1);
  const i0 = Math.max(0, Math.min(hullData.rows - 2, Math.floor(rowF)));
  const f = rowF - i0;
  const a = hullData.centreline[i0], b = hullData.centreline[i0 + 1];
  return {
    keelY: a.keelY + (b.keelY - a.keelY) * f,
    halfBeam: a.halfBeam + (b.halfBeam - a.halfBeam) * f,
  };
}
