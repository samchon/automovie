import { upperSum } from "../clearance/upperSum";
import type { ICrossedEdge } from "./ICrossedEdge";
import type { ICrossedSurfaces } from "./ICrossedSurfaces";
import type { ICrossingAnswer } from "./ICrossingAnswer";
import type { ICrossingBudget } from "./ICrossingBudget";
import type { ICrossingDirection } from "./ICrossingDirection";
import type { ICrossingLaw } from "./ICrossingLaw";
import type { ICrossingPart } from "./ICrossingPart";
import type { ICrossingRecord } from "./ICrossingRecord";
import type { ICrossingSlot } from "./ICrossingSlot";
import { boxCrossingPart } from "./boxCrossingPart";
import { doCrossingBoxesMeet } from "./doCrossingBoxesMeet";
import { findCrossedEdges } from "./findCrossedEdges";
import { listCrossingRegions } from "./listCrossingRegions";
import { measureInsideDepth } from "./measureInsideDepth";
import { noteCrossedSides } from "./noteCrossedSides";
import { poseCrossingPart } from "./poseCrossingPart";

/**
 * Judge how deep two surfaces lie in each other at their present places.
 *
 * What lies inside a closed one is measured from its surface, each in the other. Where one of
 * them is open and they cross, the smaller side of the cut is measured too, because a sheet may
 * pass through a body without a vertex or an edge inside it. An open surface that crosses nothing
 * only touches, because no crossing that the errors could make lies deeper than they are.
 *
 * @returns The answer, or null when the budget ends before it is known.
 */
export function readCrossingPair(
  a: ICrossingSlot,
  b: ICrossingSlot,
  law: ICrossingLaw,
  tolerance: number,
  budget: ICrossingBudget,
  firstLabels: ArrayLike<number> | null = a.labels,
  secondLabels: ArrayLike<number> | null = b.labels,
): ICrossingAnswer | null {
  if (openSurfacesApart(a, b)) return { type: "clear" };
  const first = poseCrossingPart(a);
  const second = poseCrossingPart(b);
  // Welding can remove the last triangle of a nonempty index list.
  if (first.indices.length === 0 || second.indices.length === 0)
    return { type: "clear" };
  const found: ICrossedSurfaces | null = findCrossedEdges(first, second, budget);
  if (found === null) return null;
  const { edges: crossed, line }: ICrossedSurfaces = found;
  const cut: boolean = crossed[0].size !== 0 || crossed[1].size !== 0;
  if (!cut && !first.closed && !second.closed) return { type: "clear" };
  const record: ICrossingRecord = {
    tolerance,
    error: upperSum(
      upperSum(first.error, second.error),
      upperSum(first.rounding, second.rounding),
    ),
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
  // Flood the reverse regions only if the first winding had enough budget.
  // An open holder needs regions only for an unresolved cut.
  const forward = second.closed ? direct(first, second, crossed[0], false) : null;
  if (forward !== null && !measureInsideDepth(forward)) return null;
  const reverse = first.closed ? direct(second, first, crossed[1], true) : null;
  if (reverse !== null && !measureInsideDepth(reverse)) return null;
  if (cut && record.worst === null && !(first.closed && second.closed)) {
    const directions: readonly ICrossingDirection[] = [
      forward ?? direct(first, second, crossed[0], false),
      reverse ?? direct(second, first, crossed[1], true),
    ];
    if (!noteCrossedSides(directions, record)) return null;
  }

  if (record.worst !== null) return { type: "beyond", ...record.worst, line };
  if (record.open) return { type: "open" };
  return record.admitted === null ? { type: "clear" } : { type: "admitted", ...record.admitted };
}

/**
 * Two open surfaces need a cut to give a depth. Before transforming a
 * rigid mesh, try to exclude every leaf pair using the local hierarchies.
 * A closed surface still needs winding even when no triangles meet.
 */
function openSurfacesApart(a: ICrossingSlot, b: ICrossingSlot): boolean {
  if (a.shape.stated.closed || b.shape.stated.closed || (a.posed && b.posed) ||
      a.local !== a.shape.stated.positions || b.local !== b.shape.stated.positions) return false;
  const first = a.shape.form().tree;
  const second = b.shape.form().tree;
  if (!first.order.length || !second.order.length) return true;
  // A box projects two extremes per axis. Fall back before projecting
  // more coordinates than placing the remaining vertices would cost.
  let left = (a.posed ? 0 : a.shape.usedVertices?.length ?? a.shape.vertices) +
    (b.posed ? 0 : b.shape.usedVertices?.length ?? b.shape.vertices);
  const levels: Float64Array[] = [];
  return apart(0, 0, a.box, b.box, 0);

  function apart(
    i: number, j: number, one: Float64Array, other: Float64Array, level: number,
  ): boolean {
    const leafA = first.leftChild[i]! < 0;
    const leafB = second.leftChild[j]! < 0;
    if (leafA && leafB) return false;
    const splitA = leafB || (!leafA && first.span[i]! >= second.span[j]!);
    const tree = splitA ? first : second;
    const node = splitA ? i : j;
    levels[level] ??= new Float64Array(6);
    const box = levels[level]!;
    for (let branch = 0; branch < 2; ++branch) {
      if (left < 2) return false;
      left -= 2;
      const child = branch === 0 ? tree.leftChild[node]! : tree.rightChild[node]!;
      boxCrossingPart(splitA ? a : b, tree.box, 6 * child, box);
      if (!doCrossingBoxesMeet(box, splitA ? other : one)) continue;
      if (!(splitA
        ? apart(child, j, box, other, level + 1)
        : apart(i, child, one, box, level + 1))) return false;
    }
    return true;
  }
}
