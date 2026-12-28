import type { IImpactSystem } from "./IImpactSystem";
import { STILL } from "./STILL";

/**
 * Find a held row that the pushes together leave at another speed than its own.
 *
 * This happens only where a body answers a touch and not the join, or the other way
 * round. A row that no side answers is not held and is not read.
 *
 * @param whole All rows, the held ones last, with the speeds before the touches.
 * @param goals Speed that each held row shall have.
 * @param amounts Push along each row.
 * @returns The number of the held row, or -1.
 */
export function findLoosenedJoin(
  { rows, inverse, speeds, scales }: IImpactSystem,
  goals: Float64Array,
  amounts: Float64Array,
): number {
  const free: number = rows.length - goals.length;
  return goals.findIndex((goal, held) => {
    const row: number = free + held;
    if (rows[row]!.every(({ answers, moved }) => !(answers ?? moved !== null))) return false;
    let speed: number = speeds[row] - goal;
    let scale: number = Math.max(scales[row], Math.abs(goal));
    for (const [other, amount] of amounts.entries()) {
      const term: number = inverse[row * rows.length + other] * amount;
      speed += term;
      scale = Math.max(scale, Math.abs(term));
    }
    return Math.abs(speed) > STILL * scale;
  });
}
