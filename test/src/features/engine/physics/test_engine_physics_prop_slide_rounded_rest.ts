import type { AutoMovieEnginePhysicalProp } from "@automovie/engine";
import type {
  IAutoMovieMotionFrameSample,
  IAutoMovieVector3,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { PhysicalPropSlideFixture } from "../../internal/PhysicalPropSlideFixture";

const { admitted, near, slide } = PhysicalPropSlideFixture;

/**
 * A transverse slide may stop in the first representable film second.
 *
 * Scenarios:
 *
 * 1. A tiny across-slope launch at film second 1 has a positive physical
 *    stop duration below half a floating-point step of the film clock.
 *    The stop appears at 1 and subsequent samples hold within 1 nm of release.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Identifies the film-clock rounding boundary and the held post-stop position.
 * @evidence contracts/development/testing.md#behavioral-verification Prepares a transverse slide at film second 1 and reads its rest instant and a later sample.
 * @evidence contracts/development/testing.md#independent-expectations At twice the grade threshold the stop duration is two thirds of launch speed over downhill pull. Its film second rounds to 1, and speed times duration independently bounds travel below 1 nm.
 */
export function test_engine_physics_prop_slide_rounded_rest(): void {
  const zero: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  const plan: AutoMovieEnginePhysicalProp.ISlidePlan = admitted(
    slide({ x: 1, y: 1, z: 0 }, 2, { ...zero, z: 1e-17 }, 2, 1),
  );
  TestValidator.equals("rounded stop", plan.rest, 1);
  TestValidator.equals("rounded end", plan.end, 1);
  TestValidator.equals("rounded rest instant", plan.instants, [
    { time: 1, label: "rest" },
  ]);
  const held: IAutoMovieMotionFrameSample = plan.at(1.5);
  near("rounded rest position", held.transform.position, zero);
  near("rounded rest velocity", held.velocity, zero);
}
