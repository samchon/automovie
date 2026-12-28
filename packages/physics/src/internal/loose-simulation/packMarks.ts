import type { ILooseMark } from "./ILooseMark";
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
  if (marks.size === 0 || items.length === 0 || solids <= 0) return out;
  if (marks.size * 2 < items.length * solids) {
    // Sparse path: bucket live marks by item instead of scanning all `items.length * solids` slots.
    const byItem: Map<number, { readonly slot: number; readonly own: ILooseMark }[]> = new Map();
    for (const [slot, own] of marks) {
      const item: number = Math.floor(slot / solids);
      let list = byItem.get(item);
      if (!list) {
        list = [];
        byItem.set(item, list);
      }
      list.push({ slot, own });
    }
    for (let i: number = 0; i < items.length; ++i) {
      const list = byItem.get(items[i]!);
      if (!list) continue;
      if (list.length > 1) list.sort((a, b) => a.slot - b.slot);
      for (let j: number = 0; j < list.length; ++j) {
        const { slot, own } = list[j]!;
        out.push(slot, own.mark, own.anchor[0]!, own.anchor[1]!, own.anchor[2]!, own.sunk);
        ++out[0]!;
      }
    }
    return out;
  }
  for (const item of items)
    for (let slot: number = item * solids; slot < (item + 1) * solids; ++slot) {
      const own = marks.get(slot);
      if (!own) continue;
      out.push(slot, own.mark, own.anchor[0]!, own.anchor[1]!, own.anchor[2]!, own.sunk);
      ++out[0]!;
    }
  return out;
}
