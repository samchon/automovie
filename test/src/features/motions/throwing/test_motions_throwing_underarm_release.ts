import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanThrowObject,
  IAutoMovieMotionHumanThrowObjectParams,
} from "@automovie/interface";
import { AutoMovieMotionHumanThrowCatch } from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { motionActionContext } from "../../internal/motionActionContext";

import throwObject = AutoMovieMotionHumanThrowCatch.throwObject;

/** How far the release may stand from the hip's height, metres. */
const BAND: number = 0.1;

/**
 * An underarm throw to a near, low bin releases at about hip height: the
 * sorting-recycling toss into a bin 1.2 m ahead whose mouth is below the hip.
 *
 * Scenarios:
 *
 * 1. For an average man and a small woman standing at the origin facing +Z, an
 *    underarm throw at a point 1.2 m ahead and 0.3 m up releases within 0.1 m
 *    of the body's hip height, above the target.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the bin's distance and height, the two bodies and the band around the hip.
 * @evidence contracts/development/testing.md#behavioral-verification Plans the shipped throw law and reads its own launch point.
 * @evidence contracts/development/testing.md#independent-expectations The hip height is each stored body's measure; the band is the hand's span around it that an underarm toss releases in (S3's G38), read independently of the law's release landmark.
 */
export async function test_motions_throwing_underarm_release(): Promise<void> {
  for (const id of ["m-average", "f-small"] as const) {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody(id);
    const context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanThrowObjectParams> =
      motionActionContext(body, {
        style: "underarm",
        target: { kind: "point", frame: "world", at: { x: 0, y: 0.3, z: 1.2 } },
      });
    const plan: IAutoMovieMotionHumanThrowObject.IPlan =
      throwObject.plan(context);
    const release: number = plan.launch.point.y;
    TestValidator.predicate(
      `${id}'s underarm release is at about hip height, above the bin`,
      Math.abs(release - body.measure.hipHeight) <= BAND && release > 0.3,
    );
  }
}
