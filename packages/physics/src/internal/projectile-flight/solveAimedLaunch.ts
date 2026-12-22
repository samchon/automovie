import {
  AutoMovieGeometryGravity as Gravity,
  AutoMovieGeometryMath as Math3,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type { IAutoMovieMotionPropLaunch, IAutoMovieVector3 } from "@automovie/interface";

import { flightTimeAtSpeed } from "./flightTimeAtSpeed";
import { launchToReach } from "./launchToReach";

/**
 * The drag-free launch velocity that passes a point, fixed by the flight's
 * duration, its speed or its elevation.
 *
 * At a fixed elevation the rise before gravity is the range times the tangent.
 *
 * @returns Metres per second in the world, or null where no such launch exists.
 */
export function solveAimedLaunch(
  origin: IAutoMovieVector3,
  aim: NonNullable<IAutoMovieMotionPropLaunch["aim"]>,
): IAutoMovieVector3 | null {
  const delta: IAutoMovieVector3 = V.subtract(aim.point, origin);
  let duration: number | null;
  if ("duration" in aim) duration = aim.duration;
  else if (aim.type === "angle") {
    const range: number = Math.hypot(delta.x, delta.z);
    if (range <= 0 || Math.abs(aim.elevation) >= 90 || aim.scattered) return null;
    const rise: number = range * Math.tan(aim.elevation * (Math.PI / 180));
    if (rise <= delta.y) return null;
    duration = Math.sqrt((2 * (rise - delta.y)) / Gravity.STANDARD);
  } else duration = aim.speed > 0 ? flightTimeAtSpeed(delta, aim.speed, aim.arc ?? "low") : null;
  if (duration === null || duration <= 0 || Math3.overflowsBinary64(duration)) return null;
  const velocity: IAutoMovieVector3 = launchToReach(delta, duration);
  return Math3.overflowsBinary64(V.length(velocity)) ? null : velocity;
}
