/*
 * Progress over a window given by its two seconds, and the readers a clock
 * prepares for a fixed window.
 */

/**
 * Uniform progress with the clock's original short-window step.
 */
export function prepareMotionIntervalLinear(
  start: number,
  end: number,
): (t: number) => number {
  const length: number = end - start;
  if (length < 1e-12) return (t: number): number => (t >= end ? 1 : 0);
  return (t: number): number =>
    Math.min(1, Math.max(0, (t - start) / length));
}
