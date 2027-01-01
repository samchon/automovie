import type { IBoxTree } from "./IBoxTree";
import type { ILooseWorkspace } from "./ILooseWorkspace";
import { refitBoxTree } from "./refitBoxTree";
import { splitBoxRange } from "./splitBoxRange";

/**
 * Build a tree over boxes, each half with as many of them as the other along the side on which their
 * middles spread most.
 *
 * It depends on the boxes alone, so the same ones give the same tree. A box without an end, such as
 * that of a ground, counts there as if its middle were 0.
 *
 * @param boxes Least and greatest corner of each, six numbers.
 */
export function buildBoxTree(boxes: Float64Array, storage?: ILooseWorkspace): IBoxTree {
  const count: number = boxes.length / 6;
  storage?.bytes(count * Int32Array.BYTES_PER_ELEMENT);
  storage?.work.debit("operations", count);
  const order: Int32Array = Int32Array.from({ length: count }, (_, box) => box);
  const [nexts, firsts, counts, lasts]: [number[], number[], number[], number[]] = [
    [],
    [],
    [],
    [],
  ];
  function split(from: number, to: number): void {
    const node: number = nexts.length;
    const leaf: boolean = to - from <= LEAF;
    // One scan at a leaf, or three axis scans and one child maximum.
    storage?.work.debit("operations", leaf ? 1 + to - from : 2 + 3 * (to - from));
    nexts.push(node + 1);
    firsts.push(leaf ? from : -1);
    counts.push(leaf ? to - from : 0);
    if (leaf) {
      let last = -1;
      for (let i = from; i < to; ++i) last = Math.max(last, order[i]!);
      lasts[node] = last;
      return;
    }
    const half: number = splitBoxRange(order, boxes, from, to, storage);
    split(from, half);
    split(half, to);
    lasts[node] = Math.max(lasts[node + 1]!, lasts[nexts[node + 1]!]!);
    nexts[node] = nexts.length;
  }
  if (count > 0) split(0, count);
  storage?.bytes(nexts.length * (6 * Float64Array.BYTES_PER_ELEMENT + 4 * Int32Array.BYTES_PER_ELEMENT));
  const tree: IBoxTree = {
    order,
    nodes: new Float64Array(6 * nexts.length),
    nexts: Int32Array.from(nexts),
    firsts: Int32Array.from(firsts),
    counts: Int32Array.from(counts),
    lasts: Int32Array.from(lasts),
  };
  refitBoxTree(tree, boxes, undefined, storage?.work);
  return tree;
}

/** Boxes that one leaf holds at most. */
const LEAF: number = 4;
