import { AutoMovieGeometryGravity as Gravity } from "@automovie/geometry";

import type { ICushionSink } from "./ICushionSink";

/**
 * Prepare how deep a body sinks into a mat that takes its weight and keeps it.
 *
 * The mat is a spring of the stated undamped frequency under the body with the
 * least damping that does not throw it back, which is critical. From the depth
 * `d` of static weight the offset then follows `(a + b t) exp(-w t)`, with
 * `a = -d` and `b = v - w d`, and turns at most once.
 *
 * The foam holds the body it has taken, and shears with the same spring and
 * damping that it sinks with. Level motion carries no weight, so it follows
 * `v t exp(-w t)`.
 *
 * @param frequency The mat's undamped frequency under the body, hertz, positive.
 * @param speed The body's sinking speed at touchdown, m/s, not negative.
 * @param gravity Acceleration of the weight it carries, m/s², not negative.
 */
export function prepareCushionSink(
  frequency: number,
  speed: number,
  gravity: number = Gravity.STANDARD,
): ICushionSink {
  const pulse: number = 2 * Math.PI * frequency;
  const rest: number = gravity / (pulse * pulse);
  const slope: number = speed - pulse * rest;
  // A slower body than this only creeps down to the static depth.
  const deepest: number = slope > 0
    ? rest + (slope / pulse) * Math.exp(-speed / slope)
    : rest;
  return {
    deepest,
    rest,
    at(second) {
      const decay: number = Math.exp(-pulse * second);
      const offset: number = slope * second - rest;
      return {
        depth: rest + offset * decay,
        speed: (slope - pulse * offset) * decay,
      };
    },
    drift(second) {
      const decay: number = Math.exp(-pulse * second);
      return { seconds: second * decay, share: (1 - pulse * second) * decay };
    },
  };
}
