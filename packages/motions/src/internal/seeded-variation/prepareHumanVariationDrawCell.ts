import { HUMAN_VARIATION_DRAW_MARGIN } from "./HUMAN_VARIATION_DRAW_MARGIN";
import type { IHumanVariationDrawCell } from "./IHumanVariationDrawCell";

/*
 * The share of the way from a value to the nearer edge of its name's cell an
 * offset may reach (provisional, checked by
 * `test_motion_compose_variation_named`).
 */
/**
 * The cell rule: `MARGIN` of the distance from a value to the nearer edge of
 * the cell of the name nearest it.
 *
 * A cell's edge is the midpoint with the neighbouring name. The first and the
 * last name, which have one neighbour, take the same distance on their open
 * side.
 * Parameter names: The values of an axis's names, in the axis's unit.
 * Returns: The reader of the bound, in the axis's unit, from the value; 0 when
 * the value lies on or past an edge.
 */
export function prepareHumanVariationDrawCell(
  names: readonly number[],
): (value: number) => number {
  const sorted: number[] = [...names].sort((a: number, b: number) => a - b);
  const cells: readonly IHumanVariationDrawCell[] = sorted.map(
    (name: number, i: number): IHumanVariationDrawCell => {
      const below: number | undefined =
        i > 0 ? (name - sorted[i - 1]!) / 2 : undefined;
      const above: number | undefined =
        i < sorted.length - 1 ? (sorted[i + 1]! - name) / 2 : undefined;
      return {
        name,
        low: name - (below ?? above ?? 0),
        high: name + (above ?? below ?? 0),
      };
    },
  );
  return (value: number): number => {
    let nearest: IHumanVariationDrawCell = cells[0]!;
    for (const cell of cells)
      if (Math.abs(cell.name - value) < Math.abs(nearest.name - value))
        nearest = cell;
    return Math.max(
      0,
      HUMAN_VARIATION_DRAW_MARGIN *
        Math.min(value - nearest.low, nearest.high - value),
    );
  };
}
