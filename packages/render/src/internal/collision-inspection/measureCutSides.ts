import type * as THREE from "three";

import type { ICutSide } from "./ICutSide";
import type { IHierarchy } from "./IHierarchy";
import type { INearestSurfaceTriangle } from "./INearestSurfaceTriangle";
import type { IPosedSurface } from "./IPosedSurface";
import type { ISurfaceCut } from "./ISurfaceCut";
import { nearestSurfaceTriangle } from "./nearestSurfaceTriangle";

/**
 * Take a surface apart along its cut and measure how far each smaller side goes
 * beyond the other surface.
 *
 * Vertices at one place are one, so a seam does not part a surface. An edge
 * whose two ends still hang together around the end of the cut parts nothing:
 * it is measured alone and only used when the cut parts no side.
 *
 * @param spend Asks for one search of the nearest triangle.
 * @returns The sides from the deepest on, whether the cut parts the surface, or
 *   null when `spend` refuses.
 */
export function measureCutSides(
  { values, triangles }: IPosedSurface,
  edges: ISurfaceCut.IEdges,
  other: IPosedSurface,
  tree: IHierarchy,
  spend: () => boolean,
): { readonly parted: boolean; readonly sides: readonly ICutSide[] } | null {
  const parent: Map<number, number> = new Map();
  const places: Map<string, number> = new Map();
  const welded: Map<number, number> = new Map();
  function weld(vertex: number): number {
    let place: number | undefined = welded.get(vertex);
    if (place === undefined) {
      const { x, y, z }: THREE.Vector3 = values[vertex]!;
      const key: string = `${x},${y},${z}`;
      place = places.get(key) ?? vertex;
      places.set(key, place);
      welded.set(vertex, place);
      if (!parent.has(place)) parent.set(place, place);
    }
    return place;
  }
  function find(place: number): number {
    let root: number = place;
    while (parent.get(root) !== root) {
      const next: number = parent.get(parent.get(root)!)!;
      parent.set(root, next);
      root = next;
    }
    return root;
  }
  const cut: Set<string> = new Set();
  const pairs: [number, number][] = [];
  for (const [low, highs] of edges)
    for (const high of highs) {
      const pair: [number, number] = [weld(low), weld(high)];
      cut.add(`${pair[0]},${pair[1]}`).add(`${pair[1]},${pair[0]}`);
      pairs.push(pair);
    }
  for (let i: number = 0; i < triangles.length; i += 3)
    for (let k: number = 0; k < 3; ++k) {
      const a: number = weld(triangles[i + k]!);
      const b: number = weld(triangles[i + ((k + 1) % 3)]!);
      if (!cut.has(`${a},${b}`)) parent.set(find(a), find(b));
    }
  const members: Map<number, number[]> = new Map();
  for (const [a, b] of pairs)
    for (const place of [a, b]) members.set(find(place), []);
  for (const place of parent.keys()) members.get(find(place))?.push(place);

  const reached: Map<number, ICutSide> = new Map();
  /** The farthest vertex, or one farther than `enough`. */
  function reach(places: readonly number[], enough: number): ICutSide | null {
    let farthest: ICutSide = {
      depth: 0,
      vertex: places[0]!,
      nearest: other.triangles[0]!,
    };
    for (const vertex of places) {
      if (!spend()) return null;
      const { nearest, owner }: INearestSurfaceTriangle = nearestSurfaceTriangle(
        other,
        tree,
        values[vertex]!,
      );
      if (nearest > farthest.depth)
        farthest = { depth: nearest, vertex, nearest: owner };
      if (farthest.depth > enough) break;
    }
    return farthest;
  }

  const sides: ICutSide[] = [];
  const slits: ICutSide[] = [];
  const done: Set<string> = new Set();
  for (const [a, b] of pairs) {
    const ends: [number, number] = [find(a), find(b)];
    if (ends[0] === ends[1]) {
      const [p, q]: (ICutSide | null)[] = [
        reach([a], Infinity),
        reach([b], Infinity),
      ];
      if (p === null || q === null || p === undefined || q === undefined)
        return null;
      slits.push(p.depth <= q.depth ? p : q);
      continue;
    }
    if (done.has(`${ends[0]},${ends[1]}`)) continue;
    done.add(`${ends[0]},${ends[1]}`).add(`${ends[1]},${ends[0]}`);
    ends.sort(
      (x: number, y: number): number => members.get(x)!.length - members.get(y)!.length,
    );
    const small: ICutSide | null = reached.get(ends[0]) ??
      reach(members.get(ends[0])!, Infinity);
    if (small === null) return null;
    reached.set(ends[0], small);
    const large: ICutSide | null = reached.get(ends[1]) ??
      reach(members.get(ends[1])!, small.depth);
    if (large === null) return null;
    sides.push(small.depth <= large.depth ? small : large);
  }
  const parted: boolean = sides.length !== 0;
  return {
    parted,
    sides: (parted ? sides : slits).sort(
      (x: ICutSide, y: ICutSide): number => y.depth - x.depth,
    ),
  };
}
