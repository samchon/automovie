import { garmentPairShapes } from "./garmentPairShapes";

/**
 * Squared distance between a pair's classified closest features, after
 * Codim-IPC 9c6cbe3a (Apache-2.0), `Math/Distance/POINT_POINT.h`,
 * `POINT_EDGE.h`, `POINT_TRIANGLE.h` and `EDGE_EDGE.h`.
 */
export function measureGarmentPair(
  edges: boolean,
  type: number,
  y: Float64Array,
): number {
  const { separation, edge } =
    (edges ? garmentPairShapes.edges : garmentPairShapes.point)[type]!;
  if (!separation) {
    const nx: number = y[1]! * y[5]! - y[2]! * y[4]!;
    const ny: number = y[2]! * y[3]! - y[0]! * y[5]!;
    const nz: number = y[0]! * y[4]! - y[1]! * y[3]!;
    const height: number = nx * y[6]! + ny * y[7]! + nz * y[8]!;
    return height * height / (nx * nx + ny * ny + nz * nz);
  }
  const [a, b, c] = separation;
  const dx: number = a * y[0]! + b * y[3]! + c * y[6]!;
  const dy: number = a * y[1]! + b * y[4]! + c * y[7]!;
  const dz: number = a * y[2]! + b * y[5]! + c * y[8]!;
  if (!edge) return dx * dx + dy * dy + dz * dz;
  const [p, q, r] = edge;
  const ex: number = p * y[0]! + q * y[3]! + r * y[6]!;
  const ey: number = p * y[1]! + q * y[4]! + r * y[7]!;
  const ez: number = p * y[2]! + q * y[5]! + r * y[8]!;
  const nx: number = ey * dz - ez * dy;
  const ny: number = ez * dx - ex * dz;
  const nz: number = ex * dy - ey * dx;
  return (nx * nx + ny * ny + nz * nz) / (ex * ex + ey * ey + ez * ez);
}
