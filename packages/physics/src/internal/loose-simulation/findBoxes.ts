import type { IBoxTree } from "./IBoxTree";

/**
 * Find the boxes of a tree that a box meets, in the order of their numbers. Boxes that touch meet.
 *
 * @param boxes What the tree is fitted to.
 * @param others Boxes of which one is asked for. They may be the same ones.
 * @param asked Its number among them.
 * @param from Least number that counts, so that among boxes of one list each pair is found once.
 */
export function findBoxes(
  { order, nodes, nexts, firsts, counts }: IBoxTree,
  boxes: Float64Array,
  others: Float64Array,
  asked: number,
  from: number = 0,
): readonly number[] {
  const at: number = 6 * asked;
  function meets(all: Float64Array, box: number): boolean {
    const own: number = 6 * box;
    return all[own] <= others[at +
      3] && all[own +
      3] >= others[at] && all[own +
      1] <= others[at +
      4] && all[own +
      4] >= others[at +
      1]
      && all[own + 2] <= others[at + 5] && all[own + 5] >= others[at + 2];
  }
  const found: number[] = [];
  for (let node: number = 0; node < nexts.length;) {
    if (!meets(nodes, node)) {
      node = nexts[node];
      continue;
    }
    for (
      let place: number = firsts[node];
      place >= 0 && place < firsts[node] + counts[node];
      ++place
    )
      if (order[place] >= from && meets(boxes, order[place]))
        found.push(order[place]);
    ++node;
  }
  return found.sort((a, b) => a - b);
}
