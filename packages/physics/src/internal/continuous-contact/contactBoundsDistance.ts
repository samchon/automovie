import type { IAutoMovieResolveContactEvents } from "@automovie/interface";

/**
 * Euclidean separation between two axis-aligned boxes: zero when they overlap
 * or touch on every axis, and otherwise the exact shortest distance between
 * any point of `a` and any point of `b`.
 *
 * @param a First box.
 * @param b Second box.
 * @returns Separation in metres, nonnegative.
 */
export function contactBoundsDistance(
  a: IAutoMovieResolveContactEvents.IBounds,
  b: IAutoMovieResolveContactEvents.IBounds,
): number {
  const dx: number =
    a.min.x > b.max.x
      ? a.min.x - b.max.x
      : b.min.x > a.max.x
        ? b.min.x - a.max.x
        : 0;
  const dy: number =
    a.min.y > b.max.y
      ? a.min.y - b.max.y
      : b.min.y > a.max.y
        ? b.min.y - a.max.y
        : 0;
  const dz: number =
    a.min.z > b.max.z
      ? a.min.z - b.max.z
      : b.min.z > a.max.z
        ? b.min.z - a.max.z
        : 0;
  return dx === 0 && dy === 0 && dz === 0 ? 0 : Math.hypot(dx, dy, dz);
}
