import { AutoMovieCoreHingedArmSwivel, AutoMovieCoreMotionSampling } from "@automovie/core";
import type { IAutoMovieMotionHumanPreparedCurve } from "@automovie/interface";

import { HUMAN_ARM_PLANNED_PEAK } from "../arm-pose-planning/HUMAN_ARM_PLANNED_PEAK";
import { HUMAN_ARM_TRAJECTORY_STEP } from "../arm-trajectory/HUMAN_ARM_TRAJECTORY_STEP";
import { HUMAN_ARM_COORDINATE_RATES } from "../arm-trajectory/timing/HUMAN_ARM_COORDINATE_RATES";
import { bendPickUpCurve } from "./bendPickUpCurve";
import { pickUpCurveSpeed } from "./pickUpCurveSpeed";

/** Restrict a stop-to-stop correction by the faster of its two flanks. */
export function preparePickUpExcursion(start: number, time: number, end: number) {
  const step: number = AutoMovieCoreHingedArmSwivel.STEP * Math.PI / 180;
  const rates = {
    swivel: step / HUMAN_ARM_TRAJECTORY_STEP,
    twist: HUMAN_ARM_COORDINATE_RATES[5]! * Math.PI / 180,
    position: HUMAN_ARM_PLANNED_PEAK,
  };
  const shorter: number = Math.min(time - start, time === end ? Infinity : end - time);
  const scale: number = shorter / AutoMovieCoreMotionSampling.prepareMinimumJerk().rate(0.5);
  const limits = {
    swivel: Math.min(Math.PI, rates.swivel * scale),
    twist: rates.twist * scale,
    position: rates.position * scale,
  };
  function prepare(
    channel: keyof typeof rates,
    curve: IAutoMovieMotionHumanPreparedCurve,
  ): (change: readonly number[]) => IAutoMovieMotionHumanPreparedCurve | undefined {
    // A moving goal can already travel faster than a daily reach. Preserve
    // its pace, but never let a new excursion increase that higher peak.
    let original: number | undefined;
    return (change: readonly number[]): IAutoMovieMotionHumanPreparedCurve | undefined => {
      if (Math.hypot(...change) > limits[channel]) return undefined;
      const bent: IAutoMovieMotionHumanPreparedCurve = bendPickUpCurve(curve, start, time, end, change);
      if (bent === curve) return curve;
      const speed: number = pickUpCurveSpeed(bent, start, end);
      if (speed <= rates[channel]) return bent;
      original ??= pickUpCurveSpeed(curve, start, end);
      return speed <= original ? bent : undefined;
    };
  }
  return { step, limits, prepare };
}
