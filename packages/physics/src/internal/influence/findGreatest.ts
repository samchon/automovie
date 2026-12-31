/** Share of a length that each reading of the golden section keeps. */
const KEPT: number = (Math.sqrt(5) - 1) / 2;

/**
 * Find where a value that rises and then falls is greatest, by the golden section search.
 *
 * @param enough A value above it is as good as the greatest and ends the search.
 * @returns The second and the value there.
 */
export function findGreatest(
  value: (second: number) => number,
  from: number,
  to: number,
  enough: number,
): readonly [second: number, value: number] {
  let [low, high]: [number, number] = [from, to];
  let [first, other]: [number, number] = [
    high - KEPT * (high - low),
    low + KEPT * (high - low),
  ];
  let one: number = value(first);
  if (one > enough) return [first, one];
  let two: number = value(other);
  for (
    let count: number = 0;
    count < MOST &&
      one <= enough &&
      two <= enough &&
      low < first &&
      first < other &&
      other < high;
    ++count
  )
    if (one > two) {
      [high, other, two] = [other, first, one];
      first = high - KEPT * (high - low);
      one = value(first);
    } else {
      [low, first, one] = [first, other, two];
      other = low + KEPT * (high - low);
      two = value(other);
    }
  return one > two ? [first, one] : [other, two];
}

/** Most readings: golden-section reduction `phi^40 < 4.5e-9` of the bracket length. */
const MOST: number = 40;
