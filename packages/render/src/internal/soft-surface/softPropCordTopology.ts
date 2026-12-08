import { CORD_RADIAL_SEGMENTS } from "./CORD_RADIAL_SEGMENTS";
import { CORD_RING_SIZE } from "./CORD_RING_SIZE";
import type { ISoftPropCordTopology } from "./ISoftPropCordTopology";

/** Create the open tube's seam UVs and two triangles per adjacent ring side. */
export function softPropCordTopology(ringCount: number): ISoftPropCordTopology {
  const uvs: number[] = [];
  const indices: number[] = [];
  const segments: number = ringCount - 1;
  for (let ring: number = 0; ring < ringCount; ++ring) {
    const u: number = Math.fround(ring / segments);
    for (let side: number = 0; side < CORD_RING_SIZE; ++side)
      uvs.push(u, side / CORD_RADIAL_SEGMENTS);
  }
  for (let ring: number = 0; ring < segments; ++ring) {
    const start: number = ring * CORD_RING_SIZE;
    for (let side: number = 0; side < CORD_RADIAL_SEGMENTS; ++side) {
      const here: number = start + side;
      const next: number = here + CORD_RING_SIZE;
      indices.push(here, next, here + 1, next, next + 1, here + 1);
    }
  }
  return { ringCount, uvs, indices };
}
