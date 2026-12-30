import { upperSum } from "../clearance/upperSum";
import type { ICrossedEdge } from "./ICrossedEdge";
import type { ICrossedSurfaces } from "./ICrossedSurfaces";
import type { ICrossingAnswer } from "./ICrossingAnswer";
import type { ICrossingBudget } from "./ICrossingBudget";
import type { ICrossingDepth } from "./ICrossingDepth";
import type { ICrossingDirection } from "./ICrossingDirection";
import type { ICrossingLaw } from "./ICrossingLaw";
import type { ICrossingPart } from "./ICrossingPart";
import type { ICrossingRecord } from "./ICrossingRecord";
import { findCrossedEdges } from "./findCrossedEdges";
import { listCrossingRegions } from "./listCrossingRegions";
import { measureCrossedSides } from "./measureCrossedSides";
import { measureInsideDepth } from "./measureInsideDepth";
import { noteCrossingDepth } from "./noteCrossingDepth";

/**
 * Judge how deep two surfaces lie in each other at their present places.
 *
 * What lies inside a closed one is measured from its surface, each in the other. Where one of
 * them is open and they cross, the smaller side of the cut is measured too, because a sheet may
 * pass through a body without a vertex or an edge inside it. Of the two surfaces the one that
 * the cut parts tells more than one it only slits, then a closed one more than an open one, then
 * the one that reaches less far.
 *
 * @returns The answer, or null when the budget ends before it is known.
 */
export function readCrossingPair(
  first: ICrossingPart,
  second: ICrossingPart,
  law: ICrossingLaw,
  tolerance: number,
  budget: ICrossingBudget,
  firstLabels: ArrayLike<number> | null = first.labels,
  secondLabels: ArrayLike<number> | null = second.labels,
): ICrossingAnswer | null {
  // Welding can remove the last triangle of a nonempty index list.
  if (first.indices.length === 0 || second.indices.length === 0)
    return { type: "clear" };
  const found: ICrossedSurfaces | null = findCrossedEdges(first, second, budget);
  if (found === null) return null;
  const { edges: crossed, line }: ICrossedSurfaces = found;
  const record: ICrossingRecord = {
    tolerance,
    errorA: first.error,
    errorB: second.error,
    error: upperSum(first.error, second.error),
    worst: null,
    admitted: null,
    open: false,
  };
  function direct(
    mover: ICrossingPart,
    holder: ICrossingPart,
    edges: ReadonlyMap<number, ICrossedEdge>,
    swapped: boolean,
  ): ICrossingDirection {
    const regions: ICrossingDirection["regions"] = listCrossingRegions(mover, edges);
    return {
      mover,
      holder,
      labels: swapped ? secondLabels : firstLabels,
      heldLabels: swapped ? firstLabels : secondLabels,
      swapped,
      crossed: edges,
      regions,
      law,
      record,
      budget,
    };
  }
  const directions: readonly ICrossingDirection[] = [
    direct(first, second, crossed[0], false),
    direct(second, first, crossed[1], true),
  ];
  for (const direction of directions)
    if (direction.holder.closed && !measureInsideDepth(direction)) return null;

  if (
    record.worst === null &&
    !(first.closed && second.closed) &&
    crossed[0].size + crossed[1].size !== 0
  ) {
    const known: { closed: boolean; parted: boolean; sides: readonly ICrossingDepth[] }[] = [];
    for (const direction of directions) {
      const measured = measureCrossedSides(direction);
      if (measured === null) return null;
      if (measured.sides.length !== 0) known.push({ closed: direction.mover.closed, ...measured });
    }
    known.sort(
      (a, b): number =>
        Number(b.parted) - Number(a.parted) ||
        Number(b.closed) - Number(a.closed) ||
        a.sides[0]!.depth - b.sides[0]!.depth,
    );
    for (const side of known[0]?.sides ?? []) noteCrossingDepth(record, side);
  }

  if (record.worst !== null) return { type: "beyond", ...record.worst, line };
  if (record.open) return { type: "open" };
  return record.admitted === null ? { type: "clear" } : { type: "admitted", ...record.admitted };
}
