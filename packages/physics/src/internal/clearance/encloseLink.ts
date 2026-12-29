import {
  AutoMovieGeometryMath,
  type AutoMovieGeometrySeparationOperations,
} from "@automovie/geometry";
import type { IAutoMovieRigSolid } from "@automovie/interface";

import { SURFACE_TREE_HEADER } from "./SURFACE_TREE_HEADER";
import { centreDifference } from "./centreDifference";
import { lowerSum } from "./lowerSum";
import { upperHypot3 } from "./upperHypot3";
import { upperSum } from "./upperSum";

/**
 * Lay a ball around all solids of a link. Its centre is the middle of the box around
 * them, and its radius reaches the furthest point.
 *
 * A ground has no end below, so a link that has one gets an infinite radius. A link
 * without a solid keeps the radius 0. Preserves local extent separately from large
 * centres (e.g. `Y = 2^54`) via `core.centre`, `core.offsets`, and `core.reach`.
 *
 * @param out Receives the centre and the radius.
 */
export function encloseLink(
  cores: readonly (AutoMovieGeometrySeparationOperations.ISeparationCore | null)[],
  trees: readonly (Float64Array | null)[],
  out: Float64Array,
  solids?: readonly IAutoMovieRigSolid[],
): void {
  const parts: (
    | { readonly kind: "core"; readonly core: AutoMovieGeometrySeparationOperations.ISeparationCore }
    | { readonly kind: "points"; readonly points: Float64Array }
  )[] = [];
  for (let number: number = 0; number < cores.length; ++number) {
    const core = cores[number]!;
    const tree: Float64Array | null =
      solids !== undefined && solids[number]!.kind === "terrain"
        ? null
        : trees[number]!;
    if (core !== null) parts.push({ kind: "core", core });
    else if (tree !== null)
      parts.push({
        kind: "points",
        points: tree.subarray(SURFACE_TREE_HEADER + 8 * tree[0]!),
      });
    else {
      out[3] = Infinity;
      return;
    }
  }
  if (parts.length === 0) return;
  if (parts.length === 1 && parts[0]!.kind === "core") {
    const { centre, reach } = parts[0]!.core;
    out[0] = centre[0]!;
    out[1] = centre[1]!;
    out[2] = centre[2]!;
    out[3] = reach;
    return;
  }
  const low: [number, number, number] = [Infinity, Infinity, Infinity];
  const high: [number, number, number] = [-Infinity, -Infinity, -Infinity];
  for (const part of parts) {
    if (part.kind === "points") {
      for (const [at, value] of part.points.entries()) {
        low[at % 3] = Math.min(low[at % 3]!, value);
        high[at % 3] = Math.max(high[at % 3]!, value);
      }
      continue;
    }
    const { centre, offsets, vertices, radius, reach } = part.core;
    if (offsets !== undefined) {
      for (let at: number = 0; at < offsets.length; at += 3) {
        for (let axis: number = 0; axis < 3; ++axis) {
          const lo: number = lowerSum(lowerSum(centre[axis]!, offsets[at + axis]!), -radius);
          const hi: number = upperSum(upperSum(centre[axis]!, offsets[at + axis]!), radius);
          low[axis] = Math.min(low[axis]!, lo);
          high[axis] = Math.max(high[axis]!, hi);
        }
      }
    } else {
      for (const [at, value] of vertices.entries()) {
        low[at % 3] = Math.min(low[at % 3]!, lowerSum(value, -radius));
        high[at % 3] = Math.max(high[at % 3]!, upperSum(value, radius));
      }
      for (let axis: number = 0; axis < 3; ++axis) {
        low[axis] = Math.min(low[axis]!, lowerSum(centre[axis]!, -reach));
        high[axis] = Math.max(high[axis]!, upperSum(centre[axis]!, reach));
      }
    }
  }
  for (let axis: number = 0; axis < 3; ++axis)
    out[axis] = low[axis]! / 2 + high[axis]! / 2;
  let reach: number = 0;
  for (const part of parts) {
    if (part.kind === "points") {
      const { points } = part;
      for (let at: number = 0; at < points.length; at += 3)
        reach = Math.max(
          reach,
          AutoMovieGeometryMath.hypot(
            points[at]! - out[0]!,
            points[at + 1]! - out[1]!,
            points[at + 2]! - out[2]!,
          ),
        );
      continue;
    }
    const { centre, offsets, vertices, radius, reach: coreReach } = part.core;
    if (offsets !== undefined) {
      for (let at: number = 0; at < offsets.length; at += 3) {
        const dx: number = centreDifference(centre[0]!, out[0]!, offsets[at]!, 0);
        const dy: number = centreDifference(centre[1]!, out[1]!, offsets[at + 1]!, 0);
        const dz: number = centreDifference(centre[2]!, out[2]!, offsets[at + 2]!, 0);
        reach = Math.max(reach, upperSum(radius, upperHypot3(dx, dy, dz)));
      }
    } else {
      for (let at: number = 0; at < vertices.length; at += 3)
        reach = Math.max(
          reach,
          upperSum(
            radius,
            upperHypot3(
              vertices[at]! - out[0]!,
              vertices[at + 1]! - out[1]!,
              vertices[at + 2]! - out[2]!,
            ),
          ),
        );
      const coreBound: number = upperSum(
        coreReach,
        upperHypot3(centre[0]! - out[0]!, centre[1]! - out[1]!, centre[2]! - out[2]!),
      );
      if (coreBound > reach) reach = coreBound;
    }
  }
  out[3] = reach;
}
