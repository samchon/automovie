import {
  AutoMovieGeometryGravity as Gravity,
  AutoMovieGeometryMath as Math3,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieBallisticSolution,
  IAutoMovieMotionPropLaunch,
  IAutoMovieProjectile,
  IAutoMovieVector3,
} from "@automovie/interface";

import { correctDragLaunch } from "./correctDragLaunch";
import { flightTimeAtSpeed } from "./flightTimeAtSpeed";
import { launchToReach } from "./launchToReach";

/**
 * The flight that passes a point, fixed by its duration, speed or elevation.
 *
 * At a fixed elevation the rise before gravity is the range times the tangent.
 * An elevation with a drawn point passes that point where it can, and the
 * nominal one otherwise. With `drag` the launch in still air starts from the
 * one without.
 *
 * @returns The seconds to the point and the launch velocity in the world, or
 *   null where no such flight exists.
 */
export function solveAimedFlight(
  origin: IAutoMovieVector3,
  aim: NonNullable<IAutoMovieMotionPropLaunch["aim"]>,
  drag?: Pick<IAutoMovieProjectile.IDrag, "coefficient" | "area" | "mass">,
): IAutoMovieBallisticSolution | null {
  function pass(point: IAutoMovieVector3): IAutoMovieBallisticSolution | null {
    const delta: IAutoMovieVector3 = V.subtract(point, origin);
    let duration: number | null;
    if ("duration" in aim) duration = aim.duration;
    else if (aim.type === "angle") {
      const range: number = Math.hypot(delta.x, delta.z);
      if (range <= 0 || Math.abs(aim.elevation) >= 90) return null;
      const rise: number = range * Math.tan(aim.elevation * (Math.PI / 180));
      if (rise <= delta.y) return null;
      duration = Math.sqrt((2 * (rise - delta.y)) / Gravity.STANDARD);
    } else duration =
      aim.speed > 0 ? flightTimeAtSpeed(delta, aim.speed, aim.arc ?? "low") : null;
    if (duration === null || duration <= 0 || Math3.overflowsBinary64(duration))
      return null;
    const velocity: IAutoMovieVector3 = launchToReach(delta, duration);
    if (Math3.overflowsBinary64(V.length(velocity))) return null;
    return drag && drag.coefficient > 0 && drag.area > 0
      ? correctDragLaunch(delta, aim, velocity, duration, drag)
      : { time: duration, velocity };
  }
  const drawn: IAutoMovieBallisticSolution | null = "type" in aim && aim.type === "angle" && aim.scattered
    ? pass(aim.scattered)
    : null;
  return drawn ?? pass(aim.point);
}
