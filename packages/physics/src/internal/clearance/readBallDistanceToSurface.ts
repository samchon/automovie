import {
  AutoMovieGeometrySeparationOperations,
  AutoMovieGeometrySurfaceGapOperations,
} from "@automovie/geometry";

import type { IClearanceConvex } from "./IClearanceConvex";
import type { IClearanceReadout } from "./IClearanceReadout";
import type { IClearanceSurface } from "./IClearanceSurface";
import type { IClearanceWorkspace } from "./IClearanceWorkspace";
import { SURFACE_TREE_HEADER } from "./SURFACE_TREE_HEADER";
import { centreDifference } from "./centreDifference";
import { insidePlacedSurface } from "./insidePlacedSurface";
import { lowerSum } from "./lowerSum";
import { placeMeshProjection } from "./placeMeshProjection";
import { turnDirection } from "./turnDirection";
import { upperSum } from "./upperSum";

/**
 * Read the distance of a ball A from a surface B, or with `inside` what is left from A to that surface
 * around it.
 *
 * It is that of the middle less the radius, on either side of the surface. So one search for the nearest
 * triangle and one look at the side tell it exactly, however deep the ball lies.
 *
 * @param a A solid of one corner and a radius.
 * @returns Whether they are nearer than `within`. Only then is the reading whole.
 */
export function readBallDistanceToSurface(
  type: "apart" | "inside",
  a: IClearanceConvex,
  atA: number,
  b: IClearanceSurface,
  atB: number,
  places: Float64Array,
  within: number,
  work: IClearanceWorkspace,
  out: IClearanceReadout,
): boolean {
  const { point, way, surfaceStack: stack } = work;
  const { tree, corners: { origin } } = b;
  const { vertices, radius } = a.corners;
  const corners = SURFACE_TREE_HEADER + 8 * tree[0]!;
  if (tree.length === corners) return false;
  // The local point only screens boxes and determines which side is allowed.
  // Retain both original placements for each competing face.
  turnDirection(places, atA, 1, vertices[0]!, vertices[1]!, vertices[2]!, point);
  if (origin) turnDirection(places, atB, 1, origin[0]!, origin[1]!, origin[2]!, way);
  let scale = 0;
  for (let k = 0; k < 3; ++k) {
    const from = places[atB + k]!, to = places[atA + k]!;
    point[k] = centreDifference(from, to, origin ? way[k]! : 0, point[k]!);
    scale += Math.abs(to - from) + Math.abs(vertices[k]!) + Math.abs(origin?.[k] ?? 0);
  }
  turnDirection(places, atB, -1, point[0]!, point[1]!, point[2]!, point);
  const x = point[0]!, y = point[1]!, z = point[2]!;
  // Two quaternion turns on each side, translation and box differences.
  // A wide or overflowing interval leaves the decision to the exact grid.
  if (tree.source) scale += Math.abs(tree[1]!) + Math.abs(tree[2]!) + Math.abs(tree[3]!) + tree[4]!;
  // The stored vertex includes a rounded addition. Its operands can
  // be much larger than their sum, and the solid turn precedes it.
  if (a.corners.origin) for (let k = 0; k < 3; ++k)
    scale += Math.abs(a.corners.origin[k]!) + Math.abs(a.corners.corners![k]!);
  const error = upperSum(128 * (Number.EPSILON * scale + Number.MIN_VALUE), a.corners.turnError ?? 0);
  const wrong = b.closed && b.holds(tree, x, y, z, stack) === (type === "apart");
  const closedMesh = b.closed && b.solid.kind === "mesh";
  let limit = wrong ? Infinity : Math.max(closedMesh ? error : 0, upperSum(within, radius));
  if (limit <= 0) return false;
  let best: AutoMovieGeometrySeparationOperations.ISphereSeparationGrid | undefined;
  // Keep the least centre distance excluded by a node or face box. Even
  // a projected face outside the cutoff can be farther than a skipped one.
  let excluded: number = Infinity;
  let nearest = -1;
  let face: AutoMovieGeometrySeparationOperations.ISeparationCore | undefined;
  let projection: ReturnType<typeof placeMeshProjection>;
  let top = 0;
  stack[top++] = 0;
  stack[top++] = bound(0);
  while (top > 0) {
    const lower = stack[--top]!;
    const node = stack[--top]!;
    if (lower > limit) {
      excluded = Math.min(excluded, lower);
      continue;
    }
    const from = SURFACE_TREE_HEADER + 8 * node;
    const first = tree[from + 6]!;
    const count = tree[from + 7]!;
    if (count === 0) {
      const left = bound(node + 1), right = bound(first);
      if (left <= right) {
        open(first, right);
        open(node + 1, left);
      } else {
        open(node + 1, left);
        open(first, right);
      }
      continue;
    }
    if (tree.source)
      projection ??= placeMeshProjection(b, atB, a.corners, atA, places);
    else if (!face) {
      // Both orientations have the same projection. A single three-point
      // loop always has a support and needs no planes, edge axes or slab.
      work.sphereFace ??= {
        ...AutoMovieGeometrySurfaceGapOperations.createSurfaceGapTriangle(),
        starts: Int32Array.of(0, 3),
      };
      const triangle = work.sphereFace;
      face = origin ? { ...triangle, origin, corners: triangle.vertices } : triangle;
    }
    const previous = best;
    for (let index = first; index < first + count; ++index) {
      const start = corners + 9 * index;
      if (limit < Infinity && count > 1 && beyond(start)) continue;
      if (face) for (let i = 0; i < 9; ++i) face.vertices[i] = tree[start + i]!;
      const candidate = projection ? projection.project(index)
        : AutoMovieGeometrySeparationOperations.projectSphereCore(face!, places, atB, a.corners, places, atA, true)!;
      if (best) {
        const order = AutoMovieGeometrySeparationOperations.compareSeparationGaps(candidate, best);
        if (order > 0 || (order === 0 && index > nearest)) continue;
      }
      nearest = index;
      best = candidate;
    }
    // Only the unsigned nearest distance bounds the remaining boxes,
    // even for a point inside. Round at most once per improving leaf.
    if (top > 0 && best && best !== previous) {
      AutoMovieGeometrySeparationOperations.roundSeparationGrid(best, work.separation.sphere, Infinity);
      limit = Math.min(limit, upperSum(work.separation.sphere.far, radius));
    }
  }
  if (!best) {
    if (excluded < Infinity) out.near = lowerSum(excluded, -radius);
    return false;
  }
  const { found } = work.separation;
  let signed = type === "inside" && best.direction
    ? { ...best, direction: best.direction.map((v) => -v) }
    : wrong ? { ...best, interior: true } : best;
  AutoMovieGeometrySeparationOperations.roundSeparationGrid(signed, out, within, found);
  if (closedMesh && best.squared !== 0n &&
    Math.abs(out.distance + radius) <= error + 4 * Number.EPSILON * radius) {
    const inside = insidePlacedSurface(b, atB, a.corners, atA, places, point, error, stack, projection?.frame,
      projection && ((start) => projection!.corners((start - corners) / 9)));
    if ((inside === (type === "apart")) !== wrong) {
      signed = wrong ? best : { ...best, interior: true };
      AutoMovieGeometrySeparationOperations.roundSeparationGrid(signed, out, within, found);
    }
  }
  if (out.near >= within) {
    if (excluded < Infinity) out.near = Math.min(out.near, lowerSum(excluded, -radius));
    return false;
  }
  if (a.spread > 0) out.far = upperSum(out.far, a.spread);
  else if (!a.enclosure && out.near !== out.far) work.trialGap = signed;
  out.normal.x = found[0]!;
  out.normal.y = found[1]!;
  out.normal.z = found[2]!;
  out.pointA.x = found[4]!;
  out.pointA.y = found[5]!;
  out.pointA.z = found[6]!;
  out.pointB.x = found[7]!;
  out.pointB.y = found[8]!;
  out.pointB.z = found[9]!;
  return true;

  function open(node: number, lower: number): void {
    if (lower > limit) {
      excluded = Math.min(excluded, lower);
      return;
    }
    stack[top++] = node;
    stack[top++] = lower;
  }

  function beyond(start: number): boolean {
    for (let k = 0; k < 3; ++k) {
      const u = tree[start + k]!, v = tree[start + 3 + k]!, w = tree[start + 6 + k]!;
      const p = point[k]!;
      const gap = Math.max(Math.min(u, v, w) - p, p - Math.max(u, v, w));
      if (gap <= limit || gap === Infinity) continue;
      const lower = gap - (error + 4 * Number.EPSILON * gap);
      if (lower > limit) {
        excluded = Math.min(excluded, lower);
        return true;
      }
    }
    return false;
  }

  function bound(node: number): number {
    const at = SURFACE_TREE_HEADER + 8 * node;
    const distance = Math.max(0,
      tree[at]! - x, x - tree[at + 3]!,
      tree[at + 1]! - y, y - tree[at + 4]!,
      tree[at + 2]! - z, z - tree[at + 5]!,
    );
    return distance < Infinity ? distance - (error + 4 * Number.EPSILON * distance) : 0;
  }
}
