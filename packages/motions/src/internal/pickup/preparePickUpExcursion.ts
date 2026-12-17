import {
  AutoMovieCoreHingedArmSwivel,
  AutoMovieCoreMotionSampling,
} from "@automovie/core";
import type { IAutoMovieMotionHumanPreparedCurve } from "@automovie/interface";

import { HUMAN_ARM_PLANNED_PEAK } from "../arm-pose-planning/HUMAN_ARM_PLANNED_PEAK";
import { HUMAN_ARM_COORDINATE_RATES } from "../arm-trajectory/timing/HUMAN_ARM_COORDINATE_RATES";
import { peak } from "../trace-timing/human-trace-keyed/peak";
import { pickUpCurveSpeed } from "./pickUpCurveSpeed";
import { preparePickUpBend } from "./preparePickUpBend";

/**
 * Bound a stop-to-stop correction with a prescribed offset at the obstruction.
 *
 * The maximum correction can fall on a neighbouring key when the original
 * motion needs room to brake. Divide by the minimum-jerk weight at the
 * obstruction to preserve the fitted offset. Bound the full excursion.
 */
export function preparePickUpExcursion(
  start: number,
  time: number,
  end: number,
  summit: number = time,
  solve: typeof peak = peak,
) {
  const step: number = AutoMovieCoreHingedArmSwivel.STEP * Math.PI / 180;
  const rates = {
    twist: HUMAN_ARM_COORDINATE_RATES[5]! * Math.PI / 180,
    position: HUMAN_ARM_PLANNED_PEAK,
  };
  const shorter: number = Math.min(
    summit - start,
    summit === end ? Infinity : end - summit,
  );
  const jerk: ReturnType<typeof AutoMovieCoreMotionSampling.prepareMinimumJerk> =
    AutoMovieCoreMotionSampling.prepareMinimumJerk();
  const weight: number = time === summit
    ? 1
    : jerk.share(
        time < summit
          ? (time - start) / (summit - start)
          : (end - time) / (end - summit),
      );
  const swivel: number = Math.PI * weight;
  // A correction can brake an existing motion. Its speed is bounded by
  // the sum of the original and admissible peaks, by the triangle
  // inequality. Integrating from the nearer fixed endpoint bounds the
  // fitted offset even when a neighbouring summit carries the pulse.
  function travel(
    channel: keyof typeof rates,
    curve: IAutoMovieMotionHumanPreparedCurve,
  ): number {
    const speed: number = pickUpCurveSpeed(curve, start, end, 0, solve);
    const span: number = Math.min(
      time - start,
      time === end ? Infinity : end - time,
    );
    return span * (speed + Math.max(speed, rates[channel]));
  }
  function prepare(
    channel: keyof typeof rates | "swivel",
    curve: IAutoMovieMotionHumanPreparedCurve,
    bend: ReturnType<typeof preparePickUpBend> =
      preparePickUpBend(curve, start, summit, end, false),
  ) {
    // A moving goal can already travel faster than a daily reach. Preserve
    // its pace, but never let a new excursion increase that higher peak.
    let original: number | undefined;
    return (
      change: readonly number[],
      observe?: (
        excess: (probe: IAutoMovieMotionHumanPreparedCurve) => number,
      ) => void,
    ): IAutoMovieMotionHumanPreparedCurve | undefined => {
      if (channel === "swivel" && Math.hypot(...change) > swivel)
        return undefined;
      const bent: IAutoMovieMotionHumanPreparedCurve = bend(
        weight === 1
          ? change
          : change.map((value: number): number => value / weight),
      );
      // Swivel is a search parameter. Check the resulting joints in playback.
      if (bent === curve || channel === "swivel") return bent;
      const floor: number = Math.max(rates[channel], original ?? 0);
      const speed: number = pickUpCurveSpeed(bent, start, end, floor, solve);
      if (speed <= floor) return bent;
      original ??= pickUpCurveSpeed(curve, start, end, 0, solve);
      if (speed <= original) return bent;
      const bound: number = Math.max(rates[channel], original);
      observe?.((probe: IAutoMovieMotionHumanPreparedCurve): number =>
        Math.max(0, pickUpCurveSpeed(probe, start, end, bound, solve) - bound) * shorter);
      return undefined;
    };
  }
  return { step, swivel, travel, prepare };
}
