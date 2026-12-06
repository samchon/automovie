/**
 * The pelvis's height over a step.
 */
export function prepareHeight(
  from: number,
  rise: number,
  lift: (t: number) => number,
): (t: number) => number {
  return (t: number): number => from + rise * lift(t);
}
