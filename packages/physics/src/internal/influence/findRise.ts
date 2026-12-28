import { findCrossing } from "./findCrossing";
import { findTurn } from "./findTurn";

/**
 * Find the first second at which a value rises above 0.
 *
 * A value that is above 0 at the begin has to come down first. One that rises and falls
 * between two neighbouring marks is found too. Each mark is read once.
 *
 * @param marks Rising seconds, so close that the value turns at most once between two.
 */
export function findRise(
  value: (second: number) => number,
  marks: readonly number[],
  width?: number,
): number | null {
  if (marks.length === 0) return null;
  const readAt = (second: number): readonly [second: number, value: number] => [
    second,
    value(second),
  ];
  let from: readonly [second: number, value: number] = readAt(marks[0]!);
  for (let i: number = 1; i < marks.length; ++i) {
    const to: readonly [second: number, value: number] = readAt(marks[i]!);
    if (from[1] <= 0 && to[1] > 0) return findCrossing(value, from, to, width)[1];
    if (from[1] > 0 === to[1] > 0) {
      const turn: ReturnType<typeof findTurn> = findTurn(value, from, to);
      if (turn !== null)
        return (from[1] > 0 ? findCrossing(value, turn, to, width) : findCrossing(value, from, turn, width))[1];
    }
    from = to;
  }
  return null;
}
