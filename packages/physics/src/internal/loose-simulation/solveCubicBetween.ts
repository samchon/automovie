/**
 * Find where a cubic passes 0 between two places on whose way it only rises or only falls.
 *
 * Newton steps, each of which squares the error of the one before. One that leaves the bracket, or that is not half as
 * long as the one before, is replaced by the middle, as beside a place where the cubic turns.
 *
 * @param cubic Its coefficients, the lowest power first. Its values at both places differ in sign or vanish at an end.
 * @param within Length of the last step. What is left behind it is about the square of that share of the bend.
 * @reference Press, Teukolsky, Vetterling and Flannery, Numerical Recipes, 3rd edition, 9.4: Newton steps kept in a bracket.
 */
export function solveCubicBetween(
  [rest, rise, square, cube]: readonly [number, number, number, number],
  low: number,
  high: number,
  within: number,
): number {
  const valueAt = (x: number): number => rest + x * (rise + x * (square + x * cube));
  const lowValue: number = valueAt(low);
  if (lowValue === 0) return low;
  const highValue: number = valueAt(high);
  if (highValue === 0) return high;
  const above: boolean = lowValue > 0;
  let [from, to]: [number, number] = [low, high];
  let before: number = to - from;
  if (before <= within) return (from + to) / 2;
  let place: number = (from + to) / 2;
  for (let round: number = 0; round < MAX_ROUNDS; ++round) {
    const value: number = valueAt(place);
    if (value === 0) return place;
    if (value > 0 === above) from = place;
    else to = place;
    if (to - from <= within) return (from + to) / 2;
    const rate: number = rise + place * (2 * square + place * 3 * cube);
    const aimed: number = rate === 0 ? Infinity : place - value / rate;
    const next: number = aimed >= from && aimed <= to && Math.abs(aimed - place) <= before / 2
      ? aimed
      : (from + to) / 2;
    before = Math.abs(next - place);
    place = next;
    if (before <= within) return place;
  }
  return (from + to) / 2;
}

/** Maximum safeguarded Newton / bisection rounds (`2^-64 < Number.EPSILON`). */
const MAX_ROUNDS: number = 64;
