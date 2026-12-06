/**
 * The plan second at a film second.
 */
export function prepareToPlan(
  step: number,
  clock: readonly number[],
): (film: number) => number {
  const last: number = clock.length - 1;
  return (film: number): number => {
    const entry: number = Math.min(last, Math.max(0, film / step));
    const i: number = Math.min(last - 1, Math.floor(entry));
    return clock[i]! + (clock[i + 1]! - clock[i]!) * (entry - i);
  };
}
