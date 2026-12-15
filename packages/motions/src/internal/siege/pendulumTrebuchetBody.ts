import type { IAutoMovieMotionProfile } from "@automovie/interface";

import type { AutoMovieMotionSiege } from "../../templates/siege/AutoMovieMotionSiege";
import { TREBUCHET_ARM_REST } from "./TREBUCHET_ARM_REST";

/**
 * Derive the physical pendulum body parameters of a trebuchet throwing arm
 * about its axle: uniform beam plus short-end counterweight and long-end stone.
 *
 * @param mechanics Trebuchet lengths and masses in SI units.
 * @returns The physical pendulum body for `AutoMovieCoreMotionProfile`.
 */
export function pendulumTrebuchetBody(
  mechanics: AutoMovieMotionSiege.ITrebuchetMechanics,
): IAutoMovieMotionProfile.IBody {
  const long: number = mechanics.armLength;
  const short: number = mechanics.shortArm;
  const beam: number = mechanics.armMass;
  const counter: number = mechanics.counterweight;
  const stone: number = mechanics.projectile;
  const mass: number = beam + counter + stone;
  const middle: number = (long - short) / 2;
  const moment: number =
    (beam * (long ** 3 + short ** 3)) / (3 * (long + short)) +
    counter * short * short +
    stone * long * long;
  const centre: number =
    (beam * middle - counter * short + stone * long) / mass;
  return {
    moment,
    mass,
    arm: Math.abs(centre),
    rest: centre < 0 ? TREBUCHET_ARM_REST : -TREBUCHET_ARM_REST,
  };
}
