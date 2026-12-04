import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanFoot,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrimitive,
  IAutoMovieMotionHumanRise,
  IAutoMovieVector3,
} from "@automovie/interface";
import { AutoMovieMotionHumanFoot } from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { prepareHumanRiseFoot } from "../../../../../packages/motions/src/internal/floor-support/recovery/prepareHumanRiseFoot";
import { prepareHumanRiseLegs } from "../../../../../packages/motions/src/internal/floor-support/recovery/prepareHumanRiseLegs";
import { prepareHumanRiseLift } from "../../../../../packages/motions/src/internal/floor-support/recovery/prepareHumanRiseLift";
import { prepareHumanFootPoint } from "../../../../../packages/motions/src/internal/dance-choreography/prepareHumanFootPoint";
import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { nclose } from "../../internal/nclose";
import { vclose } from "../../internal/vclose";

/**
 * A rise holds the toes' joints fixed, raises the root and plants both legs.
 *
 * Scenarios: the average man standing flat, his feet 0.2 m apart and facing +Z,
 * the right one turned out 10 degrees.
 *
 * 1. At a 35-degree heel raise, both toe joints remain fixed and the ankles
 *    rise. The feet pitch down 35 degrees and keep their headings.
 * 2. The root rises by the mean of the two ankles' travel.
 * 3. The right leg row on [1, 2] seconds writes its toe angle and planted
 *    ankle at both boundaries and replays the middle after those reads.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the pivots, heading, lift and leg-row boundaries.
 * @evidence contracts/development/testing.md#behavioral-verification Prepares the rise foot, lift and rows with stored foot sockets and checks their placements and writes.
 * @evidence contracts/development/testing.md#independent-expectations Rotation about the toe joint fixes it and preserves heading. The lift is the arithmetic mean of independently sampled ankle displacements. A 20-degree-per-second rise starting at 1 s has toe angles of 0, 10 and 20 degrees at the sampled seconds.
 */
export async function test_motions_compose_human_rise(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const headingRotation = AutoMovieEngineQuaternion.prepareAxisAngle({
    x: 0,
    y: 1,
    z: 0,
  });
  const stance: IAutoMovieMotionHumanRise.Stance = {
    left: { ankle: { x: 0.1, y: 0.08, z: 0 }, rotation: headingRotation(0) },
    right: { ankle: { x: -0.1, y: 0.08, z: 0 }, rotation: headingRotation(-10) },
  };
  const left = prepareHumanRiseFoot(body, "left", stance.left);
  const right = prepareHumanRiseFoot(body, "right", stance.right);
  const raisedLeft: IAutoMovieMotionHumanFoot.IPlacement = left(35);
  const raisedRight: IAutoMovieMotionHumanFoot.IPlacement = right(35);
  for (const [side, raised, heading] of [
    ["left", raisedLeft, 0],
    ["right", raisedRight, -10],
  ] as const) {
    const socket = prepareHumanFootPoint(body, side, "mtp")();
    const attitude = AutoMovieMotionHumanFoot.attitude(raised.rotation);
    TestValidator.predicate(
      `${side} foot turned about its toes' joint`,
      vclose(socket(raised), socket(stance[side]), ROUNDING) &&
        nclose(attitude.pitch, -35, 1e-6) &&
        nclose(attitude.heading, heading, 1e-6) &&
        raised.ankle.y > stance[side].ankle.y,
    );
  }

  const lift: IAutoMovieVector3 = prepareHumanRiseLift(body, stance)(35);
  TestValidator.predicate(
    "the mean of the ankles' travel",
    vclose(
      lift,
      AutoMovieEngineVector3.scale(
        AutoMovieEngineVector3.add(
          AutoMovieEngineVector3.subtract(raisedLeft.ankle, stance.left.ankle),
          AutoMovieEngineVector3.subtract(raisedRight.ankle, stance.right.ankle),
        ),
        0.5,
      ),
      ROUNDING,
    ) && lift.y > 0.03,
  );

  const row: IAutoMovieMotionHumanPrimitive = prepareHumanRiseLegs({
    body,
    stance,
    start: 1,
    end: 2,
    degrees: (t: number): number => 20 * (t - 1),
  })[1]!;
  const posture: IAutoMovieMotionHumanPosture = {
    root: { x: 0, y: body.measure.hipHeight, z: 0 },
    yaw: 0,
    pitch: 0,
    roll: 0,
    joints: {},
    limbs: {},
  };
  TestValidator.predicate(
    "the right row claims its leg over the rise interval",
    row.channels.join() === "rightLeg" && row.start === 1 && row.end === 2,
  );
  const middle: IAutoMovieVector3 = right(10).ankle;
  for (const [t, degrees, point] of [
    [1.5, 10, middle],
    [2, 20, right(20).ankle],
    [1, 0, stance.right.ankle],
    [1.5, 10, middle],
  ] as const) {
    const written: IAutoMovieMotionHumanPosture = row.write(posture, t);
    TestValidator.predicate(
      `the right row's toes and planted goal at ${t} s`,
      nclose(written.joints.rightToes![0], degrees, ROUNDING) &&
        written.limbs.rightLeg!.planted === true &&
        vclose(written.limbs.rightLeg!.point, point, ROUNDING),
    );
  }
}

/** Rounding of a pivot, metres or degrees. */
const ROUNDING: number = 1e-9;
