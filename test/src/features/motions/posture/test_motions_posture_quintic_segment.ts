import { TestValidator } from "@nestia/e2e";

import type { IHumanQuinticSegmentBoundary } from "../../../../../packages/motions/src/internal/posture-curves/quintic/IHumanQuinticSegmentBoundary";
import type { IHumanQuinticSegmentSegment } from "../../../../../packages/motions/src/internal/posture-curves/quintic/IHumanQuinticSegmentSegment";
import type { IHumanQuinticSegmentState } from "../../../../../packages/motions/src/internal/posture-curves/quintic/IHumanQuinticSegmentState";
import { humanQuinticSegmentPrepare } from "../../../../../packages/motions/src/internal/posture-curves/quintic/humanQuinticSegmentPrepare";
import { prepareHumanQuinticSegmentPosition } from "../../../../../packages/motions/src/internal/posture-curves/quintic/prepareHumanQuinticSegmentPosition";
import { prepareHumanQuinticSegmentState } from "../../../../../packages/motions/src/internal/posture-curves/quintic/prepareHumanQuinticSegmentState";
import { nclose } from "../../internal/nclose";

/**
 * `HumanQuinticSegment` is the minimum-jerk quintic between two boundary states
 * (Flash and Hogan 1985): its position, velocity and acceleration take the
 * given values at both ends, and the rest-to-rest case is `Δ (10τ³ − 15τ⁴ +
 * 6τ⁵)` on τ = t / T.
 *
 * Scenarios:
 *
 * 1. Rest to rest from 0 to 1 over 2 s: at the middle the position is ½, the
 *    velocity `(30τ² − 60τ³ + 30τ⁴) / T` = 0.9375 and the acceleration 0; at
 *    the start the jerk is `60 / T³` = 7.5.
 * 2. Non-zero boundary states over 1.5 s: `state` returns each end's position,
 *    velocity and acceleration.
 * 3. A second before the start or after the end is held to that end.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Defines boundary position, velocity and acceleration, smooth rest-to-rest state and sampling outside the segment.
 * @evidence contracts/development/testing.md#behavioral-verification Reads a two-second rest-to-rest move and a second move with nonzero boundaries at endpoints and outside.
 * @evidence contracts/development/testing.md#independent-expectations The analytic midpoint is position 0.5, speed 0.9375 and acceleration zero, with initial jerk 7.5. Outside seconds retain the corresponding hand-specified boundary.
 */
export function test_motions_posture_quintic_segment(): void {
  // 1. Rest to rest.
  const rest: IHumanQuinticSegmentSegment = humanQuinticSegmentPrepare(
    { position: [0], velocity: [0], acceleration: [0] },
    { position: [1], velocity: [0], acceleration: [0] },
    2,
  );
  const middle: IHumanQuinticSegmentState =
    prepareHumanQuinticSegmentState(rest)(1);
  TestValidator.predicate(
    "the rest-to-rest middle state",
    nclose(middle.position[0]!, 0.5, ROUNDING) &&
      nclose(middle.velocity[0]!, 0.9375, ROUNDING) &&
      nclose(middle.acceleration[0]!, 0, ROUNDING) &&
      nclose(prepareHumanQuinticSegmentState(rest)(0).jerk[0]!, 7.5, ROUNDING),
  );

  // 2. Every boundary condition.
  const start: IHumanQuinticSegmentBoundary = {
    position: [1, -2],
    velocity: [2, 0.5],
    acceleration: [3, -1],
  };
  const end: IHumanQuinticSegmentBoundary = {
    position: [4, 0],
    velocity: [-1, 0],
    acceleration: [0.5, 2],
  };
  const bent: IHumanQuinticSegmentSegment = humanQuinticSegmentPrepare(
    start,
    end,
    1.5,
  );
  function matches(
    state: IHumanQuinticSegmentState,
    boundary: IHumanQuinticSegmentBoundary,
  ): boolean {
    return [0, 1].every(
      (c: number): boolean =>
        nclose(state.position[c]!, boundary.position[c]!, 1e-9) &&
        nclose(state.velocity[c]!, boundary.velocity[c]!, 1e-9) &&
        nclose(state.acceleration[c]!, boundary.acceleration[c]!, 1e-9),
    );
  }
  TestValidator.predicate(
    "both ends take their boundary states",
    matches(prepareHumanQuinticSegmentState(bent)(0), start) &&
      matches(prepareHumanQuinticSegmentState(bent)(1.5), end),
  );

  // 3. Held to the ends.
  TestValidator.predicate(
    "a second outside the segment is held to its end",
    nclose(prepareHumanQuinticSegmentPosition(bent)(-1)[0]!, 1, ROUNDING) &&
      nclose(prepareHumanQuinticSegmentPosition(bent)(9)[0]!, 4, 1e-9),
  );
}

/** Rounding of a quintic's Horner evaluation, coordinate units. */
const ROUNDING: number = 1e-12;
