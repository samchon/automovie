/** Share of a length that each reading of the golden section keeps. */
const KEPT: number = (Math.sqrt(5) - 1) / 2;

/**
 * Find where a value that rises and then falls is greatest, by the golden section search.
 *
 * @param enough A value above it is as good as the greatest and ends the search.
 */
export function findGreatest(
  value: (second: number) => number,
  from: number,
  to: number,
  enough: number,
): number {
  let [low, high]: [number, number] = [from, to];
  let [first, other]: [number, number] = [
    high - KEPT * (high - low),
    low + KEPT * (high - low),
  ];
  let [one, two]: [number, number] = [value(first), value(other)];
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
  return one > two ? first : other;
}

/** Most readings: they leave less than a millionth of the length. */
const MOST: number = 30;
