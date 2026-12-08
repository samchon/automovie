import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * The particle nearest a hand's socket. A double-ended model cord keeps both
 * attachments when a hand holds it.
 */
export function nearest(
  positions: Float64Array,
  socket: IAutoMovieVector3,
  first: number,
): number {
  const end: number = positions.length / 3 - first;
  let found: number = first;
  let best: number = Infinity;
  for (let p: number = first; p < end; ++p) {
    const d: number = Math.hypot(
      positions[p * 3]! - socket.x,
      positions[p * 3 + 1]! - socket.y,
      positions[p * 3 + 2]! - socket.z,
    );
    if (d < best) {
      best = d;
      found = p;
    }
  }
  return found;
}
