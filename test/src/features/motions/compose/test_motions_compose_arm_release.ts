import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import {
  prepareHumanArmChainContinued,
} from "../../../../../packages/motions/src/internal/arm-trajectory/prepareHumanArmChainContinued";
import { preparePoseBones } from "../../../../../packages/motions/src/internal/body-kinematics/preparePoseBones";
import { prepareResolveHumanPosture } from "../../../../../packages/motions/src/internal/body-kinematics/prepareResolveHumanPosture";
import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { nclose } from "../../internal/nclose";

/**
 * A prepared arm hands its joint pose back to the authored arm on release.
 *
 * Scenarios:
 * 1. The held wrist goal is removed and retains the distinct bent elbow.
 * 2. Immediately before release the joints approach the unforced endpoint.
 * 3. Digits interpolate to the unforced hand on the same two-knot clock.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the bent held elbow, the authored arm at release and the finger values at the held, interior and final samples.
 * @evidence contracts/development/testing.md#behavioral-verification Samples a prepared arm joint trajectory across its release and checks the wrist-goal field, elbow flexion and index flexion.
 * @evidence contracts/development/testing.md#independent-expectations The authored release supplies 25 degrees of elbow flexion. The finger endpoints of 10 and 30 degrees give 20 at the symmetric midpoint, while the held elbow exceeds 60 degrees.
 */
export async function test_motions_compose_arm_release(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const held: IAutoMovieMotionHumanPosture = {
    root: { x: 0, y: 0, z: 0 },
    yaw: 0,
    pitch: 0,
    roll: 0,
    joints: { leftLowerArm: [80, 0, 0], leftIndexProximal: [10, 0, 0] },
    limbs: {},
  };
  const placed = preparePoseBones(body, ["leftLowerArm", "leftHand"])(
    prepareResolveHumanPosture(body)(held).pose,
  );
  const active: IAutoMovieMotionHumanPosture = {
    ...held,
    limbs: {
      leftArm: {
        point: placed[AutoMovieEngineBoneIndex.leftHand]!.worldPosition,
        bend: placed[AutoMovieEngineBoneIndex.leftLowerArm]!.worldPosition,
      },
    },
  };
  const native: IAutoMovieMotionHumanPosture = {
    ...held,
    joints: { leftLowerArm: [25, 0, 0], leftIndexProximal: [30, 0, 0] },
  };

  // One interval shorter than the trajectory's regular step contains just these
  // two instants. The declared clinical elbow is a hinge, so its blend is
  // linear, as are the stored finger angles.
  const release: number = 1 / 64;
  const read: ReturnType<typeof prepareHumanArmChainContinued> =
    prepareHumanArmChainContinued(
      body,
      release,
      (t: number): IAutoMovieMotionHumanPosture => (t < release
        ? active
        : native),
      ["left"],
      "angles",
    );
  const first: IAutoMovieMotionHumanPosture = read(0, active);
  const middle: IAutoMovieMotionHumanPosture = read(release / 2, active);
  const before: IAutoMovieMotionHumanPosture = read(
    release * (1 - 1e-6),
    active,
  );
  const last: IAutoMovieMotionHumanPosture = read(release, native);
  TestValidator.predicate(
    "the held arm uses the bent elbow and consumes its wrist goal",
    first.limbs.leftArm === undefined && first.joints.leftLowerArm![0] > 60,
  );
  TestValidator.predicate(
    "the last interval approaches the authored 25 degree release elbow",
    before.limbs.leftArm === undefined &&
      nclose(before.joints.leftLowerArm![0], 25, 0.001) &&
      nclose(last.joints.leftLowerArm![0], 25, 1e-9),
  );
  TestValidator.predicate(
    "the prepared fingers move from 10 degrees to 30 degrees via 20 degrees",
    nclose(first.joints.leftIndexProximal![0], 10, 1e-9) &&
      nclose(middle.joints.leftIndexProximal![0], 20, 1e-9) &&
      nclose(last.joints.leftIndexProximal![0], 30, 1e-9),
  );
}
