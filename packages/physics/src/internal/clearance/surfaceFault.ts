import type { IAutoMovieRigSolidMesh } from "@automovie/interface";

import { placeSurfaceCorners } from "./placeSurfaceCorners";

/**
 * Say why triangles are no surface, as the end of a sentence, or `null` when they are
 * one.
 *
 * A surface that states a volume is closed when each edge is run through as often one
 * way as the other. Join render copies by position unless the input has
 * already identified each physical corner by its index.
 */
export function surfaceFault(
  solid: IAutoMovieRigSolidMesh,
  incidence: "indices" | "positions" = "positions",
): string | null {
  const { positions, indices, closed } = solid;
  if (positions.length % 3 !== 0)
    return `has ${positions.length} corner coordinates, which is not a multiple of three.`;
  for (let at: number = 0; at < positions.length; ++at) {
    const coordinate: number = positions[at]!;
    if (!Number.isFinite(coordinate))
      return `has a non-finite coordinate at corner ${Math.floor(at / 3)}.`;
  }
  if (indices.length === 0 || indices.length % 3 !== 0)
    return `has ${indices.length} corner numbers, which make no list of triangles.`;
  const count: number = positions.length / 3;
  for (const [place, corner] of indices.entries())
    if (corner >= count)
      return `names corner ${corner} in triangle ${Math.floor(place / 3)} and has ${count} corners.`;
  if (placeSurfaceCorners(solid).length === 0)
    return "has only triangles without an area.";
  if (!closed) return null;
  let own: Int32Array | undefined;
  if (incidence === "positions") {
    const places: Map<string, number> = new Map();
    own = new Int32Array(count);
    for (let corner: number = 0; corner < count; ++corner) {
      // Adding 0 makes one place of 0 and -0.
      const key: string = `${positions[3 * corner]! + 0},${positions[3 * corner + 1]! + 0},${positions[3 * corner + 2]! + 0}`;
      const first: number | undefined = places.get(key);
      if (first === undefined) places.set(key, corner);
      own[corner] = first === undefined ? corner : first;
    }
  }
  /** How much more often each edge is run through upward than downward. */
  const edges: Map<number, number> = new Map();
  for (let at: number = 0; at < indices.length; at += 3) {
    for (let corner: number = 0; corner < 3; ++corner) {
      const a: number = indices[at + corner]!;
      const b: number = indices[at + (corner + 1) % 3]!;
      const from: number = own ? own[a]! : a;
      const to: number = own ? own[b]! : b;
      if (from === to) continue;
      const key: number = Math.min(from, to) * count + Math.max(from, to);
      const before: number | undefined = edges.get(key);
      edges.set(
        key,
        (before === undefined ? 0 : before) + (from < to ? 1 : -1),
      );
    }
  }
  for (const [key, sum] of edges)
    if (sum !== 0)
      return `states a volume, and its edge between corners ${Math.floor(key / count)} and ${key % count} has a side that is open.`;
  return null;
}
