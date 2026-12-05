/** Keep the tool at its entry phase outside the working window. */
export function prepareToolWorkPhase(
  ready: number,
  recover: number,
  period: number,
  entry: number,
): (t: number) => number {
  return (t: number): number =>
    ready <= t && t < recover ? ((t - ready) / period + entry) % 1 : entry;
}
