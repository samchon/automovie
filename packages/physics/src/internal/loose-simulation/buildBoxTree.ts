import { AutoMovieGeometrySpatialSearchOperations } from "@automovie/geometry";

import type { IBoxTree } from "./IBoxTree";
import { refitBoxTree } from "./refitBoxTree";

/**
 * Build a tree over boxes, each half with as many of them as the other along the side on which their
 * middles spread most.
 *
 * It depends on the boxes alone, so the same ones give the same tree. A box without an end, such as
 * that of a ground, counts there as if its middle were 0.
 *
 * @param boxes Least and greatest corner of each, six numbers.
 */
export function buildBoxTree(boxes: Float64Array): IBoxTree {
  const count: number = boxes.length / 6;
  const order: Int32Array = Int32Array.from({ length: count }, (_, box) => box);
  const [nexts, firsts, counts, lasts]: [number[], number[], number[], number[]] = [
    [],
    [],
    [],
    [],
  ];
  function middleOf(box: number, axis: number): number {
    const low = boxes[6 * box + axis];
    const high = boxes[6 * box + 3 + axis];
    if (low > high || low === -Infinity || high === Infinity) return 0;
    // Halve before addition when like signs could overflow.
    return low < 0 && high > 0 ? (low + high) / 2 : low + (high - low) / 2;
  }
  function split(from: number, to: number): void {
    const node: number = nexts.length;
    const leaf: boolean = to - from <= LEAF;
    nexts.push(node + 1);
    firsts.push(leaf ? from : -1);
    counts.push(leaf ? to - from : 0);
    lasts.push(
      order.subarray(from, to).reduce((last, box) => Math.max(last, box), -1),
    );
    if (leaf) return;
    let [longest, widest]: [number, number] = [0, -1];
    for (let axis: number = 0; axis < 3; ++axis) {
      let [least, most]: [number, number] = [Infinity, -Infinity];
      for (let place: number = from; place < to; ++place) {
        const middle: number = middleOf(order[place], axis);
        least = Math.min(least, middle);
        most = Math.max(most, middle);
      }
      if (most - least > widest) [longest, widest] = [axis, most - least];
    }
    const half: number = Math.floor((from + to) / 2);
    AutoMovieGeometrySpatialSearchOperations.partitionMeshOrdinals(order, half, from, to - 1, (
      a,
      b,
    ) =>
      middleOf(a, longest) - middleOf(b, longest) || a - b);
    split(from, half);
    split(half, to);
    nexts[node] = nexts.length;
  }
  if (count > 0) split(0, count);
  const tree: IBoxTree = {
    order,
    nodes: new Float64Array(6 * nexts.length),
    nexts: Int32Array.from(nexts),
    firsts: Int32Array.from(firsts),
    counts: Int32Array.from(counts),
    lasts: Int32Array.from(lasts),
  };
  refitBoxTree(tree, boxes);
  return tree;
}

/** Boxes that one leaf holds at most. */
const LEAF: number = 4;
