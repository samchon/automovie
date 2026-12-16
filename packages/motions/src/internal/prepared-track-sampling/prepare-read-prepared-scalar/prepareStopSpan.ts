import { prepareBoundedLerp } from "./prepareBoundedLerp";

export function prepareStopSpan(
  start: number,
  end: number,
  from: number,
  to: number,
  share: (u: number) => number,
): (t: number) => number {
  // A terminal span translated onto a single film second owns its last
  // stop there and throughout the hold. Empty interior spans are skipped.
  if (start === end || Object.is(from, to)) return (): number => to;
  const duration: number = end - start;
  const middle: number = prepareBoundedLerp(from, to)(0.5);
  const opening: (u: number) => number = prepareBoundedLerp(from, middle);
  const closing: (u: number) => number = prepareBoundedLerp(to, middle);
  return (t: number): number => {
    if (t <= start) return from;
    if (t >= end) return to;
    // Read the same quintic from the nearer stop. Both halves meet at one
    // rounded midpoint and retain the small remaining travel near each stop.
    const elapsed: number = t - start;
    const remaining: number = end - t;
    const firstHalf: boolean = elapsed <= remaining;
    const interpolate: (u: number) => number = firstHalf ? opening : closing;
    const u: number = Math.min(
      0.5,
      (firstHalf ? elapsed : remaining) / duration,
    );
    return interpolate(2 * share(u));
  };
}
