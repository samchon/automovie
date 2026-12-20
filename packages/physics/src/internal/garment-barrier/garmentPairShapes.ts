import type { IGarmentPairShape } from "./IGarmentPairShape";

/**
 * Closest features by distance type, after Codim-IPC 9c6cbe3a
 * (Apache-2.0), `Math/Distance/DISTANCE_TYPE.h`.
 *
 * For a point `p` and triangle `t`, `u = t1 - t0`, `w = t2 - t0` and
 * `v = p - t0`. For edges `a` and `b`, `u = a1 - a0`, `w = b1 - b0` and
 * `v = a0 - b0`.
 */
export const garmentPairShapes: {
  readonly point: readonly IGarmentPairShape[];
  readonly edges: readonly IGarmentPairShape[];
} = {
  point: [
    { vertices: [0, 1], separation: [0, 0, 1], edge: null },
    { vertices: [0, 2], separation: [-1, 0, 1], edge: null },
    { vertices: [0, 3], separation: [0, -1, 1], edge: null },
    { vertices: [0, 1, 2], separation: [0, 0, 1], edge: [1, 0, 0] },
    { vertices: [0, 2, 3], separation: [-1, 0, 1], edge: [-1, 1, 0] },
    { vertices: [0, 1, 3], separation: [0, -1, 1], edge: [0, -1, 0] },
    { vertices: [0, 1, 2, 3], separation: null, edge: null },
  ],
  edges: [
    { vertices: [0, 2], separation: [0, 0, 1], edge: null },
    { vertices: [0, 3], separation: [0, -1, 1], edge: null },
    { vertices: [0, 2, 3], separation: [0, 0, 1], edge: [0, 1, 0] },
    { vertices: [1, 2], separation: [1, 0, 1], edge: null },
    { vertices: [1, 3], separation: [1, -1, 1], edge: null },
    { vertices: [1, 2, 3], separation: [1, 0, 1], edge: [0, 1, 0] },
    { vertices: [0, 1, 2], separation: [0, 0, -1], edge: [1, 0, 0] },
    { vertices: [0, 1, 3], separation: [0, 1, -1], edge: [1, 0, 0] },
    { vertices: [0, 1, 2, 3], separation: null, edge: null },
  ],
};
