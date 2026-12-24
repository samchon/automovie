/**
 * Halve a time until a condition changes within two neighbouring numbers.
 *
 * @param from Second at which it does not hold.
 * @param to Second at which it holds.
 * @returns The first of the two numbers at which it holds.
 */
export function findCrossing(
  holds: (second: number) => boolean,
  from: number,
  to: number,
): number {
  let [low, high]: [number, number] = [from, to];
  for (;;) {
    const middle: number = (low + high) / 2;
    if (middle <= low || middle >= high) return high;
    if (holds(middle)) high = middle;
    else low = middle;
  }
}
