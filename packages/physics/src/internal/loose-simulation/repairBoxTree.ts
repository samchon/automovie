import type { IBoxTree } from "./IBoxTree";
import type { ILooseWorkspace } from "./ILooseWorkspace";
import { refitBoxTree } from "./refitBoxTree";
import { splitBoxRange } from "./splitBoxRange";

/**
 * Reorganize the subtrees of a fitted tree whose two children have come to cover almost the same room.
 *
 * Moved boxes keep their leaves, so a search stays exact but visits more nodes once neighbours part.
 * At the highest such branch, one grandchild of the first child is traded for one of the second where
 * that parts them, which moves no other box and sorts nothing (Kopta et al., Fast, Effective BVH
 * Updates for Animated Scenes, I3D 2012). Otherwise its own boxes are divided again, as a new build
 * would divide them. The numbers of leaves and of nodes stay, the rest of the tree is not touched,
 * and a search gives the same boxes in the same order.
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
    storage?.work.debit("operations", leaf ? 1 + to - from : 2 + 3 * (to - from));
    if (leaf) {
      let last = -1;
      for (let i = from; i < to; ++i) last = Math.max(last, order[i]!);
      lasts[node] = last;
      return;
    }
    const half: number = splitBoxRange(order, boxes, from, to, storage);
    divide(node + 1, from, half);
    divide(nexts[node + 1]!, half, to);
    lasts[node] = Math.max(lasts[node + 1]!, lasts[nexts[node + 1]!]!);
  }
  /** Area of the box around the boxes of two nodes. */
  function joined(one: number, other: number): number {
    const a: number = 6 * one;
    const b: number = 6 * other;
    const x: number = Math.max(nodes[a + 3]!, nodes[b + 3]!) - Math.min(nodes[a]!, nodes[b]!);
    const y: number = Math.max(nodes[a + 4]!, nodes[b + 4]!) - Math.min(nodes[a + 1]!, nodes[b + 1]!);
    const z: number = Math.max(nodes[a + 5]!, nodes[b + 5]!) - Math.min(nodes[a + 2]!, nodes[b + 2]!);
    return x * y + y * z + z * x;
  }
  /**
   * Trade one grandchild under the first child for one under the second, where that alone parts the
   * two children. The shape of a subtree depends on its number of boxes, so two of as many boxes trade
   * their ranges and their node boxes and every other array stays.
   */
  function rotate(node: number, from: number, to: number): boolean {
    const one: number = node + 1;
    const other: number = nexts[one]!;
    if (firsts[one]! >= 0 || firsts[other]! >= 0) return false;
    const half: number = Math.floor((from + to) / 2);
    const first: number = Math.floor((from + half) / 2);
    const second: number = Math.floor((half + to) / 2);
    // Each grandchild by its node and its range of boxes.
    const low: IRange = [one + 1, from, first];
    const high: IRange = [nexts[one + 1]!, first, half];
    const near: IRange = [other + 1, half, second];
    const far: IRange = [nexts[other + 1]!, second, to];
    let best: readonly [IRange, IRange] | undefined;
    let least: number = DEGRADED * area(node);
    // Each of the four trades gives one of the two other ways to pair the grandchildren.
    for (const [out, kept, into, left] of [
      [high, low, near, far],
      [high, low, far, near],
      [low, high, near, far],
      [low, high, far, near],
    ] as const) {
      if (out[2] - out[1] !== into[2] - into[1]) continue;
      const together: number = joined(kept[0], into[0]) + joined(out[0], left[0]);
      if (together < least) [best, least] = [[out, into], together];
    }
    storage?.work.debit("operations", 4);
    if (best === undefined) return false;
    const [out, into] = best;
    const size: number = nexts[out[0]]! - out[0];
    storage?.work.debit("operations", size + out[2] - out[1]);
    for (let i: number = 0; i < size; ++i) {
      const a: number = out[0] + i;
      const b: number = into[0] + i;
      for (let k: number = 0; k < 6; ++k)
        [nodes[6 * a + k], nodes[6 * b + k]] = [nodes[6 * b + k]!, nodes[6 * a + k]!];
      [lasts[a], lasts[b]] = [lasts[b]!, lasts[a]!];
      if (tree.accepted)
        [tree.accepted[a], tree.accepted[b]] = [tree.accepted[b]!, tree.accepted[a]!];
    }
    for (let i: number = 0; i < out[2] - out[1]; ++i)
      [order[out[1] + i], order[into[1] + i]] = [order[into[1] + i]!, order[out[1] + i]!];
    for (const child of [one, other]) {
      lasts[child] = Math.max(lasts[child + 1]!, lasts[nexts[child + 1]!]!);
      if (tree.accepted) tree.accepted[child] = 0;
    }
    refitBoxTree(tree, boxes, [one, other], storage?.work);
    return true;
  }
  function visit(node: number, from: number, to: number): void {
    if (firsts[node]! >= 0) return;
    const now: number = share(node);
    if (now > DEGRADED && now > (tree.accepted?.[node] ?? 0) + SLACK) {
      ++repaired;
      // A local trade is compared first. Where it parts the children, their own branches are read next.
      if (rotate(node, from, to)) {
        const half: number = Math.floor((from + to) / 2);
        visit(node + 1, from, half);
        visit(nexts[node + 1]!, half, to);
        return;
      }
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

/** The node of a subtree, the place of its first box in `order` and the place behind its last one. */
type IRange = readonly [node: number, from: number, to: number];

/** Areas of two children over that of their parent, above which a branch is divided again. */
const DEGRADED: number = 1.75;

/** Growth of that share after which a branch that stayed degraded is tried again. */
const SLACK: number = 0.125;
