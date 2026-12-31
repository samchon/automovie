import { AutoMovieGeometrySeparationOperations } from "@automovie/geometry";

import type { IClearanceCorners } from "./IClearanceCorners";
import type { IClearanceGround } from "./IClearanceGround";
import type { IClearanceWorkspace } from "./IClearanceWorkspace";
import { originalMeshCorners } from "./originalMeshCorners";

const ZERO = new Float64Array(3);

/**
 * Resolve a close plane comparison before rounding either turn. A lowest
 * corner above the plane certifies the gap only when its perpendicular
 * foot belongs to the finite face. Otherwise keep the wall bounds.
 */
export function projectGroundFace(
  corners: IClearanceCorners,
  places: Float64Array,
  at: number,
  ground: IClearanceGround,
  heights: Float64Array,
  ceiling: number,
  work: IClearanceWorkspace,
): AutoMovieGeometrySeparationOperations.ISphereSeparationGrid | undefined {
  const vertices = corners.tree
    ? originalMeshCorners(corners.tree, 0, corners.count / 3, heights, ceiling)
    : corners.source ?? corners.corners;
  if (!vertices) return undefined;
  const plane = Float64Array.of(0, ground.height, 0, 0, 0, 0, 1);
  const up = Float64Array.of(-ground.slopeX, 1, -ground.slopeZ);
  const { grid, scale, radius } = AutoMovieGeometrySeparationOperations.sphereSeparationGrid(
    places, at, plane, 0, ZERO, 0, ZERO, 0, corners.radius, 0, false,
    corners.origin, undefined, vertices, undefined, undefined, corners.turns, undefined, up,
  );
  const end = grid.length - 3;
  const normal = [grid[end]!, grid[end + 1]! - grid[7]!, grid[end + 2]!];
  const norm = normal.reduce((sum, n) => sum + n * n, 0n);
  let lowest = end - vertices.length;
  let dot = height(lowest);
  for (let i = lowest + 3; i < end; i += 3) {
    const next = height(i);
    if (next < dot) {
      lowest = i;
      dot = next;
    }
  }
  if (dot < 0n) return undefined;
  const r = radius * norm;
  const result = [1n, r, 0n];
  const unit: bigint = norm << BigInt(-scale);
  const { rings } = ground;
  // Equal minima can project onto different sides of a rim. A single
  // foot on the finite face attains the lower bound of the whole plane.
  for (let i = lowest; i < end; i += 3) {
    if (i !== lowest && height(i) !== dot) continue;
    for (let k = 0; k < 3; ++k) {
      result[3 + k] = grid[i + k]! * norm;
      result[6 + k] = result[3 + k]! - normal[k]! * dot;
    }
    if (rings.every(onFace)) return {
      grid: result, squared: dot * dot * norm, scale, denominator: norm, radius: r,
      ...(dot === 0n && { direction: normal.map((v) => -v) }),
    };
  }
  return undefined;

  // Compare the rational foot with each ring using half-open crossings.
  // Rims of the outer boundary and of holes belong to the face.
  function onFace(_: IClearanceGround["rings"][number], index: number): boolean {
    const p = work.groundRing(rings, index, ground);
    const x = result[6]! * p[0]!, z = result[8]! * p[0]!;
    let ax = p[p.length - 2]! * unit - x, az = p[p.length - 1]! * unit - z;
    let inside = false;
    for (let i = 1; i < p.length; i += 2) {
      const bx = p[i]! * unit - x, bz = p[i + 1]! * unit - z;
      const side = ax * bz - az * bx;
      if (side === 0n && ax * bx <= 0n && az * bz <= 0n) return true;
      if ((az > 0n) !== (bz > 0n) && (side > 0n) === (bz > az)) inside = !inside;
      ax = bx;
      az = bz;
    }
    return inside === (index === 0);
  }

  function height(i: number): bigint {
    return normal[0]! * grid[i]! + normal[1]! * (grid[i + 1]! - grid[7]!) + normal[2]! * grid[i + 2]!;
  }
}
