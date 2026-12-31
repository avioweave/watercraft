// Hull + deck materials. Flat PBR colours (no downloaded textures, nothing to credit/licence) --
// see docs/CREDITS.md. Kept intentionally simple: this repo's interesting geometry is the hull
// loft, not a material shader.
import * as THREE from 'three';

const cache = new Map();

export function getHullMaterial(color, { wet = false } = {}) {
  const key = `hull:${color}:${wet}`;
  if (cache.has(key)) return cache.get(key);
  const mat = new THREE.MeshStandardMaterial({
    color, roughness: wet ? 0.25 : 0.55, metalness: 0.03, side: THREE.DoubleSide,
  });
  cache.set(key, mat);
  return mat;
}

export function getWaterMaterial() {
  const key = 'water';
  if (cache.has(key)) return cache.get(key);
  const mat = new THREE.MeshStandardMaterial({
    color: 0x1c5a73, roughness: 0.22, metalness: 0.05, transparent: true, opacity: 0.92,
  });
  cache.set(key, mat);
  return mat;
}

export function clearMaterialCache() { cache.clear(); }
