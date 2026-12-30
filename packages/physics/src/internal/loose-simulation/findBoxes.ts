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
  { order, nodes, nexts, firsts, counts, lasts }: IBoxTree,
  boxes: Float64Array,
  others: Float64Array,
  asked: number,
  from: number = 0,
): readonly number[] {
  const at: number = 6 * asked;
  const [x, y, z]: readonly number[] = [
    others[at]!,
    others[at + 1]!,
    others[at + 2]!,
  ];
  const [u, v, w]: readonly number[] = [
    others[at + 3]!,
    others[at + 4]!,
    others[at + 5]!,
  ];
  const found: number[] = [];
  if (x! > u! || y! > v! || z! > w!) return found;
  for (let node: number = 0; node < nexts.length;) {
    const own: number = 6 * node;
    if (
      lasts[node]! < from ||
      nodes[own]! > nodes[own + 3]! ||
      nodes[own]! > u! || nodes[own + 3]! < x! ||
      nodes[own + 1]! > v! || nodes[own + 4]! < y! ||
      nodes[own + 2]! > w! || nodes[own + 5]! < z!
    ) {
      node = nexts[node]!;
      continue;
    }
    // A branch holds no box of its own.
    const end: number = firsts[node]! + counts[node]!;
    for (let place: number = Math.max(0, firsts[node]!); place < end; ++place) {
      const box: number = order[place]!;
      const to: number = 6 * box;
      if (
        box >= from &&
        boxes[to]! <= boxes[to + 3]! &&
        boxes[to + 1]! <= boxes[to + 4]! &&
        boxes[to + 2]! <= boxes[to + 5]! &&
        boxes[to]! <= u! && boxes[to + 3]! >= x! &&
        boxes[to + 1]! <= v! && boxes[to + 4]! >= y! &&
        boxes[to + 2]! <= w! && boxes[to + 5]! >= z!
      )
        found.push(box);
    }
    ++node;
  }
  if (found.length > FEW) return found.sort((a, b) => a - b);
  for (let i: number = 1; i < found.length; ++i) {
    const box: number = found[i]!;
    let seat: number = i;
    for (; seat > 0 && found[seat -
      1]! > box; --seat)
      found[seat] = found[seat -
      1]!;
    found[seat] = box;
  }
  return found;
}

/** So many numbers are put in order by insertion, which needs no call for each pair. */
const FEW: number = 32;
