import {
  AutoMovieGeometryBinary64Operations as Binary,
  AutoMovieGeometryGravity as Gravity,
} from "@automovie/geometry";
import type { IAutoMovieBallisticSolution, IAutoMovieVector3 } from "@automovie/interface";

import { freeFallTime } from "./freeFallTime";

/**
 * Invert one level impact between a descending release and a rising arrival.
 * All heights refer to the sphere centre. Time is seconds to impact.
 * The sphere starts without spin. A lateral flight requires its contact pair.
 *
 * Drake a09e1934 examples/bouncing_ball/bouncing_ball.h:106-130 and
 * test/bouncing_ball_test.cc:159-220. Invert the impact velocity on each
 * side as in automovie 2765abcd prepareHumanCustodyRebound.
 */
export function solveReboundFlight(
  from: IAutoMovieVector3,
  to: IAutoMovieVector3,
  level: number,
  duration: number,
  restitution: number,
  contact?: { friction: number; gyration: number },
): IAutoMovieBallisticSolution | null {
  const a = from.y - level, b = to.y - level;
  const x = to.x - from.x, z = to.z - from.z;
  const gap = Math.hypot(x, z);
  if (!(a > 0 && b > 0 && duration > 0 && restitution > 0 && restitution <= 1 &&
      [a, b, duration, gap].every(Number.isFinite))) return null;
  const g = Gravity.STANDARD;
  let lo = Math.max(0, duration - freeFallTime(b));
  let hi = Math.min(duration, freeFallTime(a));
  // With t before impact and u after it, e(a/t + gt/2) decreases
  // and b/u + gu/2 increases on this bracket. Clear both denominators
  // to compare even the endpoints with zero elapsed time.
  function sign(t: number) {
    const u = duration - t;
    return Binary.binary64SumProductsSign([
      [restitution, a, u], [restitution, g / 2, t, t, u], [-b, t], [-g / 2, u, u, t],
    ]);
  }
  if (lo > hi || sign(lo) === -1 || sign(hi) === 1) return null;
  // SciPy e29dcb6 scipy/optimize/Zeros/bisect.c:29-42,
  // scipy/optimize/tests/test_zeros.py:168-192. Stop at adjacent times.
  while (lo < hi) {
    const mid = lo + (hi - lo) / 2;
    if (mid === lo || mid === hi) break;
    const s = sign(mid);
    if (s === 0) {
      hi = mid;
      lo = mid;
      break;
    }
    if (s === 1) lo = mid;
    else hi = mid;
  }
  const time = hi === duration ? lo : hi;
  if (!(time > 0 && time < duration)) return null;
  const y = g / 2 * time - a / time;
  if (!Number.isFinite(y)) return null;
  if (!gap) return { time, velocity: { x: 0, y, z: 0 } };
  if (!contact || !(contact.friction >= 0 && Number.isFinite(contact.friction) &&
      contact.gyration > 0 && contact.gyration <= 2 / 3)) return null;
  // pooltool b0d23067 pooltool/physics/resolve/sphere_half_space_collision.py:26-61,
  // tests/physics/resolve/ball_table/test_frictional_inelastic.py:29-61.
  // Invert the lesser of the sliding impulse and the impulse to roll.
  const rest = duration - time;
  const slip = contact.friction * (1 + restitution) * (g * time - y);
  const roll = gap / (time + rest / (1 + contact.gyration));
  const speed = Math.min(roll, (gap + slip * rest) / duration);
  if (!(speed > 0 && Number.isFinite(speed))) return null;
  return { time, velocity: { x: x / gap * speed, y, z: z / gap * speed } };
}
