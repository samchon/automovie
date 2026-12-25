import * as THREE from "three";

import type { ISkinRest } from "./ISkinRest";
import { readBufferAttribute } from "./readBufferAttribute";
import { readSkinRest } from "./readSkinRest";

/**
 * Scale each vertex's weights to the sum one over all its influences, once for
 * a geometry that every copy of a model shares. A vertex without a weight goes
 * to its first joint, as three.js puts it.
 *
 * @param shared The caller's own weights, which are copied before a change
 *   when the geometry holds them by reference.
 */
export function normalizeGeometrySkinWeights(
  geometry: THREE.BufferGeometry,
  shared?: Float32Array | readonly number[] | null,
): void {
  if (!geometry.hasAttribute("skinWeight")) return;
  let weights: THREE.BufferAttribute = readBufferAttribute(
    geometry,
    "skinWeight",
  );
  const rest: ISkinRest | undefined = readSkinRest(geometry);
  const ranges: THREE.BufferAttribute | null =
    rest === undefined ? null : readBufferAttribute(geometry, "skinRest");
  let changed: boolean = false;
  let restChanged: boolean = false;
  for (let vertex: number = 0; vertex < weights.count; ++vertex) {
    const x: number = weights.getX(vertex);
    const y: number = weights.getY(vertex);
    const z: number = weights.getZ(vertex);
    const w: number = weights.getW(vertex);
    const first: number = ranges?.getX(vertex) ?? 0;
    const end: number = first + (ranges?.getY(vertex) ?? 0);
    let sum: number = Math.abs(x) + Math.abs(y) + Math.abs(z) + Math.abs(w);
    for (let pair: number = first; pair < end; ++pair)
      sum += Math.abs(rest!.pairs[2 * pair + 1]!);
    if (sum === 1) continue;
    if (!changed && weights.array === shared) {
      weights = weights.clone();
      geometry.setAttribute("skinWeight", weights);
    }
    changed = true;
    if (sum === 0) {
      weights.setXYZW(vertex, 1, 0, 0, 0);
      continue;
    }
    const scale: number = 1 / sum;
    weights.setXYZW(vertex, x * scale, y * scale, z * scale, w * scale);
    for (let pair: number = first; pair < end; ++pair) {
      rest!.pairs[2 * pair + 1]! *= scale;
      restChanged = true;
    }
  }
  if (changed) weights.needsUpdate = true;
  if (restChanged) rest!.texture.needsUpdate = true;
}
