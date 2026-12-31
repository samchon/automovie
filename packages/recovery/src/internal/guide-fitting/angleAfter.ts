import type { IDirection } from "./IDirection";

/** First direction strictly after the requested angle, wrapping at the seam. */
export function angleAfter(points: readonly IDirection[], angle: number): number {
  let lo: number = 0;
  let hi: number = points.length;
  while (lo < hi) {
    const mid: number = Math.floor((lo + hi) / 2);
    if (points[mid]!.angle <= angle) lo = mid + 1;
    else hi = mid;
  }
  return lo === points.length ? 0 : lo;
}
