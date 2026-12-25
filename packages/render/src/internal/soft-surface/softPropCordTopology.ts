import type { ISoftPropCordTopology } from "./ISoftPropCordTopology";

/**
 * Create two triangles for each side between two rings, whose seam vertex is
 * repeated, and a fan over each end of a capped cord. The rings of the two ends
 * follow the others and have no seam vertex.
 */
export function softPropCordTopology(
  ringCount: number,
  sides: number,
  capped: boolean,
): ISoftPropCordTopology {
  const indices: number[] = [];
  const ringSize: number = sides + 1;
  for (let ring: number = 0; ring < ringCount - 1; ++ring) {
    const start: number = ring * ringSize;
    for (let side: number = 0; side < sides; ++side) {
      const here: number = start + side;
      const next: number = here + ringSize;
      indices.push(here, next, here + 1, next, next + 1, here + 1);
    }
  }
  if (capped) {
    const head: number = ringCount * ringSize;
    const tail: number = head + sides;
    for (let side: number = 1; side < sides - 1; ++side)
      indices.push(head, head + side, head + side + 1, tail, tail + side + 1, tail + side);
  }
  return { ringCount, sides, capped, indices };
}
