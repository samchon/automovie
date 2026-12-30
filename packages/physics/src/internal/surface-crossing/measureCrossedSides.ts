import { AutoMovieGeometryMath } from "@automovie/geometry";

import type { ICrossingDepth } from "./ICrossingDepth";
import type { ICrossingDirection } from "./ICrossingDirection";
import { describeCrossingPlace } from "./describeCrossingPlace";
import { placeOnCrossingEdge } from "./placeOnCrossingEdge";
import { readCrossingLabel } from "./readCrossingLabel";

/**
 * Measure how far the smaller side of each cut of a surface goes beyond the other surface, which
 * needs no inside.
 *
 * Where a cut parts the surface, the two regions along it are its sides, and the one that
 * reaches less far is beyond. An edge whose ends still hang together around the end of the cut
 * is only slit, and its nearer end counts. An edge that comes back to its side is beyond with
 * the way between, measured in the middle.
 *
 * @returns The sides from the deepest on and whether the cut parts the surface, or null when
 *   the budget ends. Slits are told only when nothing is parted.
 */
export function measureCrossedSides(
  direction: ICrossingDirection,
): { readonly parted: boolean; readonly sides: readonly ICrossingDepth[] } | null {
  const { mover, holder, swapped, crossed, regions, law, budget }: ICrossingDirection = direction;
  const { labels, heldLabels }: ICrossingDirection = direction;
  const { positions, edges, regionOf }: typeof mover = mover;

  function measure(
    point: readonly [number, number, number],
    vertex: number,
    enough: number,
  ): ICrossingDepth | null {
    if (--budget.left < 0) return null;
    const near = holder.nearest(point, { enough })!;
    return describeCrossingPlace(
      direction,
      near.distance,
      point,
      labels === null ? null : labels[vertex]!,
      readCrossingLabel(direction, near),
    );
  }
  /** The vertex farthest from the holder, or one farther than `limit`. */
  function reach(vertices: ArrayLike<number>, limit: number): ICrossingDepth | null {
    let farthest: ICrossingDepth | null = null;
    for (let i: number = 0; i < vertices.length; ++i) {
      const at: number = 3 * vertices[i]!;
      const place: ICrossingDepth | null = measure(
        [positions[at]!, positions[at + 1]!, positions[at + 2]!],
        vertices[i]!,
        farthest?.depth ?? -1,
      );
      if (place === null) return null;
      if (farthest === null || place.depth > farthest.depth) farthest = place;
      if (farthest.depth > limit) break;
    }
    return farthest;
  }
  /** Whether an edge is cut at a place that counts. A side counts with the cut that bounds it. */
  function counts(edge: number, shares: readonly number[]): boolean | null {
    if (law.counts === null) return true;
    for (const share of shares) {
      const own: number | null =
        labels === null ? null : labels[edges[2 * edge + (share <= 0.5 ? 0 : 1)]!]!;
      let held: number | null = null;
      if (heldLabels !== null) {
        if (--budget.left < 0) return null;
        held = readCrossingLabel(
          direction,
          holder.nearest(placeOnCrossingEdge(mover, edge, share))!,
        );
      }
      if (swapped ? law.counts(held, own) : law.counts(own, held)) return true;
    }
    return false;
  }

  const sides: ICrossingDepth[] = [];
  const slits: ICrossingDepth[] = [];
  const whole: Map<number, ICrossingDepth> = new Map();
  const regionKey = AutoMovieGeometryMath.createMeshEdgeKey(regions.length);
  const done: Set<number | string> = new Set();
  for (const [edge, { shares, turns }] of crossed) {
    const included: boolean | null = counts(edge, shares);
    if (included === null) return null;
    if (!included) continue;
    const low: number = edges[2 * edge]!;
    const high: number = edges[2 * edge + 1]!;
    if (turns === 0) {
      for (let i: number = 0; i + 1 < shares.length; ++i) {
        const middle = AutoMovieGeometryMath.midpoint(shares[i]!, shares[i + 1]!);
        const slit: ICrossingDepth | null = measure(
          placeOnCrossingEdge(mover, edge, middle),
          middle <= 0.5 ? low : high,
          -1,
        );
        if (slit === null) return null;
        slits.push(slit);
      }
      continue;
    }
    if (regionOf[low] === regionOf[high]) {
      const one: ICrossingDepth | null = reach([low], Infinity);
      if (one === null) return null;
      const other: ICrossingDepth | null = reach([high], Infinity);
      if (other === null) return null;
      slits.push(one.depth <= other.depth ? one : other);
      continue;
    }
    const pair: [number, number] = [regionOf[low]!, regionOf[high]!];
    pair.sort((a: number, b: number): number => regions[a]!.length - regions[b]!.length || a - b);
    const [few, many]: [number, number] = pair;
    const key = regionKey(few, many);
    if (done.has(key)) continue;
    done.add(key);
    const small: ICrossingDepth | null = whole.get(few) ?? reach(regions[few]!, Infinity);
    if (small === null) return null;
    whole.set(few, small);
    const large: ICrossingDepth | null = whole.get(many) ?? reach(regions[many]!, small.depth);
    if (large === null) return null;
    if (large.depth <= small.depth) whole.set(many, large);
    sides.push(small.depth <= large.depth ? small : large);
  }
  const parted: boolean = sides.length !== 0;
  return {
    parted,
    sides: (parted ? sides : slits).sort(
      (a: ICrossingDepth, b: ICrossingDepth): number => b.depth - a.depth,
    ),
  };
}
