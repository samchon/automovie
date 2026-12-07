/**
 * A heading turned from another toward a target by no more than a bound: a
 * footfall of a walk facing off its entry turns from the entry by at most as
 * many step turns as it is footfalls in.
 *
 * @param from The heading turned from, degrees.
 * @returns The heading, degrees, by the heading asked, degrees, unwrapped near
 * `from`, and the largest turn, degrees.
 */
export function prepareWalkHeadingCapped(
  from: number,
): (target: number, most: number) => number {
  return (target: number, most: number): number => {
    const turn: number = target - from;
    return from + Math.sign(turn) * Math.min(Math.abs(turn), most);
  };
}
