import type { ILooseState } from "./ILooseState";

/**
 * Write the marks, anchors and overlaps of some points and pieces against all solids: how many there are, then
 * six numbers for each, which are its slot, its mark, its anchor and what it overlapped.
 *
 * @param items Numbers of the points, and of the pieces behind all points.
 * @param solids Count of all solids.
 */
export function packMarks(
  { marks }: Pick<ILooseState, "marks">,
  items: readonly number[],
  solids: number,
): readonly number[] {
  const out: number[] = [0];
  if (marks.size === 0) return out;
  for (const item of items)
    for (let slot: number = item * solids; slot < (item + 1) * solids; ++slot) {
      const own = marks.get(slot);
      if (!own) continue;
      out.push(slot, own.mark, ...own.anchor, own.sunk);
      ++out[0]!;
    }
  return out;
}
