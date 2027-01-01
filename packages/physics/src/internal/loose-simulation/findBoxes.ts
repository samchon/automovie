import type { IAutoMovieWorkObserver } from "@automovie/interface";

import { lowerSum } from "../clearance/lowerSum";
import type { IBoxTree } from "./IBoxTree";

/**
 * Find the boxes of a tree that a box meets, in the order of their numbers. Boxes that touch meet.
 *
 * @param boxes What the tree is fitted to.
 * @param others Boxes of which one is asked for. They may be the same ones.
 * @param asked Its number among them.
 * @param from Least number that counts, so that among boxes of one list each pair is found once.
 * @param omitted Accumulate a lower distance to rejected boxes from the unpadded source.
 * @param found Optional scratch owned by a caller that consumes one result before its next query.
 */
export function findBoxes(
  { order, nodes, nexts, firsts, counts, lasts }: IBoxTree,
  boxes: Float64Array,
  others: Float64Array,
  asked: number,
  from: number = 0,
  work?: IAutoMovieWorkObserver,
  omitted?: { readonly source: Float64Array; gap: number },
  found: number[] = [],
): readonly number[] {
  const at: number = 6 * asked;
  const x = others[at]!, y = others[at + 1]!, z = others[at + 2]!;
  const u = others[at + 3]!, v = others[at + 4]!, w = others[at + 5]!;
  let size = 0;
  function rejected(bounds: Float64Array, offset: number): void {
    if (!omitted || bounds[offset]! > bounds[offset + 3]!) return;
    // Each node encloses even the padded destinations. A single
    // separating axis gives a lower bound for every omitted child.
    for (let axis = 0; axis < 3; ++axis) {
      const low = bounds[offset + axis]!;
      const high = bounds[offset + axis + 3]!;
      if (low > others[at + axis + 3]!) {
        omitted.gap = Math.min(omitted.gap, lowerSum(low, -omitted.source[at + axis + 3]!));
        return;
      }
      if (high < others[at + axis]!) {
        omitted.gap = Math.min(omitted.gap, lowerSum(omitted.source[at + axis]!, -high));
        return;
      }
    }
  }
  if (x > u || y > v || z > w) {
    found.length = 0;
    return found;
  }
  for (let node: number = 0; node < nexts.length;) {
    work?.debit("operations");
    const own: number = 6 * node;
    if (
      lasts[node]! < from ||
      nodes[own]! > nodes[own + 3]! ||
      nodes[own]! > u || nodes[own + 3]! < x ||
      nodes[own + 1]! > v || nodes[own + 4]! < y ||
      nodes[own + 2]! > w || nodes[own + 5]! < z
    ) {
      if (omitted && lasts[node]! >= from) rejected(nodes, own);
      node = nexts[node]!;
      continue;
    }
    // A branch holds no box of its own.
    const end: number = firsts[node]! + counts[node]!;
    if (counts[node]) work?.debit("operations", counts[node]);
    for (let place: number = Math.max(0, firsts[node]!); place < end; ++place) {
      const box: number = order[place]!;
      const to: number = 6 * box;
      if (
        box >= from &&
        boxes[to]! <= boxes[to + 3]! &&
        boxes[to + 1]! <= boxes[to + 4]! &&
        boxes[to + 2]! <= boxes[to + 5]! &&
        boxes[to]! <= u && boxes[to + 3]! >= x &&
        boxes[to + 1]! <= v && boxes[to + 4]! >= y &&
        boxes[to + 2]! <= w && boxes[to + 5]! >= z
      )
        found[size++] = box;
      else if (omitted && box >= from) rejected(boxes, to);
    }
    ++node;
  }
  if (found.length !== size) found.length = size;
  if (found.length > FEW) return found.sort((a, b) => {
    work?.debit("operations");
    return a - b;
  });
  for (let i: number = 1; i < found.length; ++i) {
    const box: number = found[i]!;
    let seat: number = i;
    for (; seat > 0; --seat) {
      work?.debit("operations");
      if (found[seat - 1]! <= box) break;
      found[seat] = found[seat - 1]!;
    }
    found[seat] = box;
  }
  return found;
}

/** So many numbers are put in order by insertion, which needs no call for each pair. */
const FEW: number = 32;
