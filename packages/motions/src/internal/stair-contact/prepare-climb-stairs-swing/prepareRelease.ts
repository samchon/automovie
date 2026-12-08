/**
 * How far a swing's travel is released at a ratio of its arc, given the ratio
 * at which the path has lifted it; whole for a path that never lifts.
 */
export function prepareRelease(
  lifted: number,
  ease: (u: number) => number,
): (travelled: number) => number {
  if (lifted >= 1) return (): number => 1;
  const span: number = Math.max(1e-9, Math.min(lifted, 1 - lifted));
  return (travelled: number): number =>
    ease(Math.min(1, Math.max(0, (travelled - lifted) / span)));
}
