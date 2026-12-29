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
  ): ICrossingDepth {
    --budget.left;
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
  function reach(vertices: ArrayLike<number>, limit: number): ICrossingDepth {
    let farthest: ICrossingDepth | null = null;
    for (let i: number = 0; i < vertices.length && budget.left >= 0; ++i) {
      const at: number = 3 * vertices[i]!;
      const place: ICrossingDepth = measure(
        [positions[at]!, positions[at + 1]!, positions[at + 2]!],
        vertices[i]!,
        farthest?.depth ?? -1,
      );
      if (farthest === null || place.depth > farthest.depth) farthest = place;
      if (farthest.depth > limit) break;
    }
    return farthest!;
  }
  /** Whether an edge is cut at a place that counts. A side counts with the cut that bounds it. */
  function counts(edge: number, shares: readonly number[]): boolean {
    if (law.counts === null) return true;
    return shares.some((share: number): boolean => {
      const own: number | null =
        labels === null ? null : labels[edges[2 * edge + (share <= 0.5 ? 0 : 1)]!]!;
      let held: number | null = null;
      if (heldLabels !== null) {
        --budget.left;
        held = readCrossingLabel(
          direction,
          holder.nearest(placeOnCrossingEdge(mover, edge, share))!,
        );
      }
      return swapped ? law.counts!(held, own) : law.counts!(own, held);
    });
  }

  const sides: ICrossingDepth[] = [];
  const slits: ICrossingDepth[] = [];
  const whole: Map<number, ICrossingDepth> = new Map();
  const done: Set<number> = new Set();
  for (const [edge, { shares, turns }] of crossed) {
    if (budget.left < 0) return null;
    if (!counts(edge, shares)) continue;
    const low: number = edges[2 * edge]!;
    const high: number = edges[2 * edge + 1]!;
    if (turns === 0) {
      for (let i: number = 0; i + 1 < shares.length; ++i) {
        const middle: number = (shares[i]! + shares[i + 1]!) / 2;
        slits.push(
          measure(placeOnCrossingEdge(mover, edge, middle), middle <= 0.5 ? low : high, -1),
        );
      }
      continue;
    }
    if (regionOf[low] === regionOf[high]) {
      const one: ICrossingDepth = reach([low], Infinity);
      const other: ICrossingDepth = reach([high], Infinity);
      slits.push(one.depth <= other.depth ? one : other);
      continue;
    }
    const pair: [number, number] = [regionOf[low]!, regionOf[high]!];
    pair.sort((a: number, b: number): number => regions[a]!.length - regions[b]!.length || a - b);
    const [few, many]: [number, number] = pair;
    const key: number = few * regions.length + many;
    if (done.has(key)) continue;
    done.add(key);
    const small: ICrossingDepth = whole.get(few) ?? reach(regions[few]!, Infinity);
    whole.set(few, small);
    const large: ICrossingDepth = whole.get(many) ?? reach(regions[many]!, small.depth);
    sides.push(small.depth <= large.depth ? small : large);
  }
  if (budget.left < 0) return null;
  const parted: boolean = sides.length !== 0;
  return {
    parted,
    sides: (parted ? sides : slits).sort(
      (a: ICrossingDepth, b: ICrossingDepth): number => b.depth - a.depth,
    ),
  };
}
