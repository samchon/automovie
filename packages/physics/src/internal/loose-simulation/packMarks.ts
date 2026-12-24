import type { ILooseState } from "./ILooseState";

/**
 * Write the marks, anchors and overlaps of some points and pieces against all solids: how many there are, then
 * six numbers for each, which are its slot, its mark, its anchor and what it overlapped.
 *
 * Most points touch nothing, so only what differs from nothing is written. Even the sign of a 0 counts, because
 * who goes on has to find the same bits.
 *
 * @param items Numbers of the points, and of the pieces behind all points.
 * @param solids Count of all solids.
 */
export function packMarks(
  { marks, anchors, sunk }: Pick<ILooseState, "marks" | "anchors" | "sunk">,
  items: readonly number[],
  solids: number,
): readonly number[] {
  const out: number[] = [0];
  for (const item of items)
    for (let slot: number = item * solids; slot < (item + 1) * solids; ++slot) {
      const own: readonly number[] = [
        marks[slot],
        anchors[3 * slot],
        anchors[3 * slot + 1],
        anchors[3 * slot + 2],
        sunk[slot],
      ];
      if (own.every((value) => Object.is(value, 0))) continue;
      out.push(slot, ...own);
      ++out[0];
    }
  return out;
}
