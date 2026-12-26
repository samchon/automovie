import { AutoMovieGeometrySurfaceGapOperations } from "@automovie/geometry";

import { searchSurface } from "../clearance/searchSurface";
import type { ILooseCase } from "./ILooseCase";
import type { ILooseMeshSpan } from "./ILooseMeshSpan";
import type { ILooseState } from "./ILooseState";
import { placeLooseLinks } from "./placeLooseLinks";
import { readPairs } from "./readPairs";

/**
 * Project the load onto the unilateral normal cone at each supported point.
 *
 * Measure every facet too. A ball witness alone cannot exclude a ridge
 * through the middle of a face. The minimum gap bounds the entire path
 * to the next trial by the largest displacement of a vertex.
 */
export function readSheetSupport(
  one: ILooseCase,
  span: ILooseMeshSpan,
  state: ILooseState,
  places: Float64Array,
  gradient: Float64Array,
  active: Uint8Array,
  reach: number,
): number {
  const { solids, distance, radii } = one;
  if (solids.length === 0) return reach;
  const { work, pairs } = span;
  const second: number = one.props.interval.start;
  const poses: Float64Array = placeLooseLinks(one, places, state.rigids, second);
  const readings = readPairs(one, pairs, places, state.rigids, second, undefined, poses);
  for (const [index, { item, slot }] of pairs.entries()) {
    const { distance: gap, exact, normal: { x, y, z } } = readings[index]!;
    if (!exact || !(gap >= 0)) return -Infinity;
    if (gap > distance) continue;
    const at: number = 3 * item;
    const load: number = x * gradient[at]! + y * gradient[at + 1]! + z * gradient[at + 2]!;
    if (load <= 0) continue;
    active[slot] = 1;
    gradient[at]! -= load * x;
    gradient[at + 1]! -= load * y;
    gradient[at + 2]! -= load * z;
  }
  const { facets } = one.meshes!;
  const corners: Float64Array = new Float64Array(9);
  const triangle = work.triangles[0];
  const origin: number = 7 * solids.length;
  poses.fill(0, origin, origin + 6);
  poses[origin + 6] = 1;
  let room: number = reach;
  for (let i: number = 0; i < facets.length; i += 3) {
    let radius: number = 0;
    for (let k: number = 0; k < 3; ++k) {
      const point: number = facets[i + k]!;
      radius = Math.max(radius, radii[point]!);
      for (let j: number = 0; j < 3; ++j) corners[3 * k + j] = places[3 * point + j]!;
    }
    AutoMovieGeometrySurfaceGapOperations.fillSurfaceGapTriangle(triangle, corners, 0, null, 0);
    for (const [solid, obstacle] of span.solids.entries()) {
      if (obstacle?.type !== "surface") return -Infinity;
      const needed: number = Math.max(radius, one.props.wallRadii?.minimum[solid] ?? 0);
      const gap: number = searchSurface(triangle, origin, obstacle.tree, 7 * solid, poses, needed + room, 0, work);
      room = Math.min(room, gap - needed);
      if (room < 0) return room;
    }
  }
  return room;
}
