import type { IAutoMovieMotionHumanArmCarry } from "@automovie/interface";

/*
 * Companion constants of `trajectoryPrecisionStroke`.
 */
/**
 * The segments of each hand that close on a two-handed implement, the grasp's
 * contact between the two arms; the address judges its contact pose with the
 * same grasp (`PrecisionStrokeForms.address`).
 */
export const TRAJECTORY_PRECISION_STROKE_GRASP: NonNullable<
  IAutoMovieMotionHumanArmCarry.ICarry["grasp"]
> = ["hand", "lowerArm"];
