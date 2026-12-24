import { findCrossing } from "./findCrossing";
import { findTurn } from "./findTurn";

/**
 * Find the first second at which a value rises above 0.
 *
 * A value that is above 0 at the begin has to come down first. One that rises and falls
 * between two neighbouring marks is found too.
 *
 * @param marks Rising seconds, so close that the value turns at most once between two.
 */
export function findRise(
  value: (second: number) => number,
  marks: readonly number[],
): number | null {
  const holds = (second: number): boolean => value(second) > 0;
  for (const [index, to] of marks.entries()) {
    if (index === 0) continue;
    const from: number = marks[index - 1];
    const [before, after]: [boolean, boolean] = [holds(from), holds(to)];
    if (!before && after) return findCrossing(holds, from, to);
    if (before !== after) continue;
    const turn: number | null = findTurn(value, from, to);
    if (turn !== null)
      return before ? findCrossing(holds, turn, to) : findCrossing(holds, from, turn);
  }
  return null;
}
