import * as THREE from "three";

import type { IRigidPartRanges } from "./IRigidPartRanges";

/**
 * Read live local bounds once per shared source for one point query. A write
 * made before setting needsUpdate may already have invalidated Three's box.
 * Check that unsignalled index edits did not move a corner to a different part.
 */
export function readRigidPickBounds(
  source: IRigidPartRanges,
  geometry: THREE.BufferGeometry,
): THREE.Box3 | null {
  const { positions, index } = source.input;
  const parts: THREE.BufferAttribute | THREE.InterleavedBufferAttribute | undefined =
    geometry.getAttribute("automoviePart");
  if (parts === undefined || parts.count !== positions.count) return null;
  const bounds: THREE.Box3 = new THREE.Box3();
  const point: THREE.Vector3 = new THREE.Vector3();
  for (let vertex: number = 0; vertex < positions.count; ++vertex)
    bounds.expandByPoint(point.fromBufferAttribute(positions, vertex));
  if (index !== null)
    for (const [part, range] of source.ranges.entries())
      for (let i: number = range.start; i < range.end; ++i)
        if (parts.getX(index.getX(i)) !== part) return null;
  return bounds;
}
