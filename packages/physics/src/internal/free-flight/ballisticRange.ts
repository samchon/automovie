import type { AutoMoviePhysicsBallistic } from "../../services/AutoMoviePhysicsBallistic";
import { ballisticLanding } from "./ballisticLanding";

/** Increasing initial height or upward speed can only delay the descending crossing. */
export function ballisticRange(
  minY: number,
  maxY: number,
  minSpeed: number,
  maxSpeed: number,
  floor: number,
  gravity: number,
): AutoMoviePhysicsBallistic.IRange {
  const min: number = ballisticLanding(minY, minSpeed, floor, gravity);
  const max: number = minY === maxY && minSpeed === maxSpeed
    ? min
    : ballisticLanding(maxY, maxSpeed, floor, gravity);
  return { min, max };
}
