// On-water behavior hooks: pure functions of time, seed and rate -- no three.js dependency so these
// are trivial to unit test and to drive from a demo's render loop or a sim's own clock.

/**
 * Gentle drift/bob on open water: small positional sway plus a slow heading wander, driven by a
 * few summed sine waves at different periods (keeps it smooth and non-repeating-looking without
 * needing noise tables). Deterministic per seed.
 */
export function driftOffset(t, seed = 0) {
  const s = (seed % 97) * 0.37 + 1;
  const bobY = 0.025 * Math.sin(t * 1.3 * s + seed) + 0.012 * Math.sin(t * 2.9 * s + seed * 1.7);
  const swayX = 0.08 * Math.sin(t * 0.21 * s + seed * 0.5);
  const swayZ = 0.06 * Math.sin(t * 0.17 * s + seed * 0.9 + 1.1);
  const rotY = 0.03 * Math.sin(t * 0.13 * s + seed * 0.3);
  const rotZ = 0.02 * Math.sin(t * 0.9 * s + seed) + 0.01 * Math.sin(t * 2.1 * s);
  const rotX = 0.012 * Math.sin(t * 0.8 * s + seed * 1.3 + 0.4);
  return { x: swayX, y: bobY, z: swayZ, rotX, rotY, rotZ };
}

/**
 * Double-bladed kayak paddle stroke: the shaft rotates about its long axis, alternating which
 * blade bites the water, plus a small forward/back dip. `rate` is strokes per second (one full
 * left+right cycle).
 */
export function paddleStrokeAngle(t, rate = 0.6) {
  const phase = t * rate * Math.PI * 2;
  return { spin: phase, dip: 0.12 * Math.sin(phase * 2), lean: 0.35 * Math.sin(phase) };
}

/**
 * Single-blade canoe paddle stroke: forward reach, pull, recovery -- modelled as an asymmetric
 * swing (fast pull, slower recovery) rather than a pure sine, so it reads as a real stroke.
 */
export function canoeStrokeAngle(t, rate = 0.5) {
  const phase = (t * rate) % 1;
  const swing = phase < 0.4 ? (phase / 0.4) : 1 - ((phase - 0.4) / 0.6);
  return { reach: swing, lean: 0.4 * Math.sin(phase * Math.PI * 2) };
}

/** Rowing stroke for a pair of oars: catch, drive, finish, recovery. */
export function oarStrokeAngle(t, rate = 0.4) {
  const phase = (t * rate) % 1;
  const drive = phase < 0.45 ? (phase / 0.45) : 1 - ((phase - 0.45) / 0.55);
  const angle = -0.9 + 1.5 * drive; // oar sweep, radians
  return { angle, drive };
}
