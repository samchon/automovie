import type { IBoxTree } from "./IBoxTree";
import type { ILooseWorkspace } from "./ILooseWorkspace";
import { refitBoxTree } from "./refitBoxTree";
import { splitBoxRange } from "./splitBoxRange";

/**
 * Reorganize the subtrees of a fitted tree whose two children have come to cover almost the same room.
 *
 * Moved boxes keep their leaves, so a search stays exact but visits more nodes once neighbours part.
 * The highest such branch gets its own boxes divided again, as a new build would divide them. The
 * numbers of leaves and of nodes stay, the rest of the tree is not touched, and a search gives the
 * same boxes in the same order.
 *
 * A branch is taken to be degraded when the surface areas of its children add up to more than
 * {@link DEGRADED} times its own. Where a new division cannot separate them either, what it reaches is
 * kept, and the branch is tried again only when it grows past that by {@link SLACK}. This decides work
 * alone and no answer of a search.
 *
 * @param tree Already fitted to `boxes`. It is written.
 * @returns How many subtrees were reorganized.
 */
export function repairBoxTree(
  tree: IBoxTree,
  boxes: Float64Array,
  storage?: ILooseWorkspace,
): number {
  const { order, nodes, nexts, firsts, lasts } = tree;
  let repaired: number = 0;

  function area(node: number): number {
    const own: number = 6 * node;
    const x: number = nodes[own + 3]! - nodes[own]!;
    const y: number = nodes[own + 4]! - nodes[own + 1]!;
    const z: number = nodes[own + 5]! - nodes[own + 2]!;
    return x * y + y * z + z * x;
  }
  // A branch of no area or without an end has no share to compare.
  function share(node: number): number {
    const whole: number = area(node);
    if (!(whole > 0 && whole < Infinity)) return 0;
    return (area(node + 1) + area(nexts[node + 1]!)) / whole;
  }
  function divide(node: number, from: number, to: number): void {
    const leaf: boolean = firsts[node]! >= 0;
    storage?.work.debit("operations", 1 + (to - from) * (leaf ? 1 : 4));
    lasts[node] = order.subarray(from, to).reduce((last, box) => Math.max(last, box), -1);
    if (leaf) return;
    const half: number = splitBoxRange(order, boxes, from, to, storage);
    divide(node + 1, from, half);
    divide(nexts[node + 1]!, half, to);
  }
  function visit(node: number, from: number, to: number): void {
    if (firsts[node]! >= 0) return;
    const now: number = share(node);
    if (now > DEGRADED && now > (tree.accepted?.[node] ?? 0) + SLACK) {
      ++repaired;
      divide(node, from, to);
      const changed: number[] = Array.from({ length: nexts[node]! - node }, (_, i) => node + i);
      refitBoxTree(tree, boxes, changed, storage?.work);
      if (tree.accepted === undefined) {
        storage?.bytes(nexts.length * Float64Array.BYTES_PER_ELEMENT);
        tree.accepted = new Float64Array(nexts.length);
      }
      for (const below of changed)
        if (firsts[below]! < 0) tree.accepted[below] = share(below);
      return;
    }
    const half: number = Math.floor((from + to) / 2);
    visit(node + 1, from, half);
    visit(nexts[node + 1]!, half, to);
  }

  if (nexts.length > 0) visit(0, 0, order.length);
  return repaired;
}

/** Areas of two children over that of their parent, above which a branch is divided again. */
const DEGRADED: number = 1.75;

/** Growth of that share after which a branch that stayed degraded is tried again. */
const SLACK: number = 0.125;
