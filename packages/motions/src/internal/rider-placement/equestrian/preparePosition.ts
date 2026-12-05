import { AutoMovieEngineGravity } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";
import { HUMAN_UNSEAT_FLIGHT_TAKE } from "./HUMAN_UNSEAT_FLIGHT_TAKE";

/**
 * The projectile with a push built over `TAKE`, at `t` seconds.
 */
export function preparePosition(
  origin: IAutoMovieVector3,
  velocity: IAutoMovieVector3,
  push: IAutoMovieVector3,
): (t: number) => IAutoMovieVector3 {
  const g: number = AutoMovieEngineGravity.STANDARD;
  return (t: number): IAutoMovieVector3 => {
    const built: number = Math.min(t, HUMAN_UNSEAT_FLIGHT_TAKE);
    const after: number = Math.max(0, t - HUMAN_UNSEAT_FLIGHT_TAKE);
    // The push's displacement: t^2 / (2 TAKE) while it builds, then its full velocity.
    const pushed: number =
      (built * built) / (2 * HUMAN_UNSEAT_FLIGHT_TAKE) + after;
    return {
      x: origin.x + velocity.x * t + push.x * pushed,
      y: origin.y + velocity.y * t + push.y * pushed - 0.5 * g * t * t,
      z: origin.z + velocity.z * t + push.z * pushed,
    };
  };
}
