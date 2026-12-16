import { AutoMovieCoreMotionSampling } from "@automovie/core";

import { HUMAN_ARM_COORDINATE_ACCELERATIONS } from "../arm-trajectory/timing/HUMAN_ARM_COORDINATE_ACCELERATIONS";
import { HUMAN_ARM_COORDINATE_RATES } from "../arm-trajectory/timing/HUMAN_ARM_COORDINATE_RATES";

/**
 * The least time of one coordinate's stroke, seconds: the arm planner's
 * coordinate moved from rest to rest on one minimum-jerk profile, the shape a
 * rest-to-rest arm movement takes (Flash and Hogan 1985, J Neurosci 5:1688),
 * dilated until it passes neither its rate (`HUMAN_ARM_COORDINATE_RATES`) nor
 * its acceleration (`HUMAN_ARM_COORDINATE_ACCELERATIONS`), as a trajectory is
 * scaled in time to its joints' limits (Hollerbach 1984, J Dyn Syst Meas
 * Control 106:102). The profile's rate peaks at its middle at 15/8 of the
 * mean, and its acceleration at 10/sqrt(3) of the change over the squared
 * time, so a change `d` takes at least `15 d / (8 v)` under a rate `v` and
 * `sqrt(10 d / (sqrt(3) a))` under an acceleration `a`.
 * Returns: The seconds a coordinate, by its index in the arm planner's
 * coordinates, takes to change by a number of its units.
 */
export function preparePickUpStroke(): (axis: number, change: number) => number {
  const { profile }: AutoMovieCoreMotionSampling.IMinimumJerk =
    AutoMovieCoreMotionSampling.prepareMinimumJerk();
  // The profile's peak rate, at its middle, and peak acceleration, at
  // 1/2 - sqrt(3)/6 of it, per unit change and unit time.
  const rate: number = profile(0.5).ds;
  const acceleration: number = profile(0.5 - Math.sqrt(3) / 6).dds;
  return (axis: number, change: number): number =>
    Math.max(
      (rate * Math.abs(change)) / HUMAN_ARM_COORDINATE_RATES[axis]!,
      Math.sqrt(
        (acceleration * Math.abs(change)) /
          HUMAN_ARM_COORDINATE_ACCELERATIONS[axis]!,
      ),
    );
}
