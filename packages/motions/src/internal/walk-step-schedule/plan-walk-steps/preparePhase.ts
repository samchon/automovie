/**
 * The stride's phase, a quarter at the first left heel strike.
 */
export function preparePhase(
  firstLeft: number,
  stride: number,
): (t: number) => number {
  return (t: number): number => (t - firstLeft) / stride + 0.25;
}
