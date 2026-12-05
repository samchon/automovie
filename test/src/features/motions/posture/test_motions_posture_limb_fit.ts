import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type {
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMoviePose,
  IAutoMovieResolvedBones,
  IAutoMovieSeededChainFit,
  IAutoMovieSwivelSeed,
  IAutoMovieVector3,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import type { IHumanLimbPlaced } from "../../../../../packages/motions/src/internal/limb-chain-placement/IHumanLimbPlaced";
import { humanLimbChain } from "../../../../../packages/motions/src/internal/limb-chain-placement/humanLimbChain";
import { mirrorHumanLimbGoal } from "../../../../../packages/motions/src/internal/bone-symmetry/mirrorHumanLimbGoal";
import { prepareFitHumanLimb } from "../../../../../packages/motions/src/internal/arm-pose-planning/prepareFitHumanLimb";
import { prepareHumanLimbAt } from "../../../../../packages/motions/src/internal/limb-chain-placement/prepareHumanLimbAt";
import { prepareReadHumanLimbSeed } from "../../../../../packages/motions/src/internal/body-kinematics/prepareReadHumanLimbSeed";
import { prepareResolveHumanPosture } from "../../../../../packages/motions/src/internal/body-kinematics/prepareResolveHumanPosture";
import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { vclose } from "../../internal/vclose";

/**
 * How near a fitted hand lies to its goal, metres: a millimetre, the goal
 * tolerance an arm's plan is solved to (`HUMAN_ARM_TRAJECTORY_TOLERANCE`).
 */
const REACH: number = 1e-3;

/** How far the hand is moved forward and up, metres: well within reach. */
const SHIFT: IAutoMovieVector3 = { x: 0, y: 0.15, z: 0.2 };

/**
 * `fitHumanLimb` places one limb on a goal with the two-bone solver: the end
 * joint at the goal's point, the elbow toward its bend hint; a limb posed at
 * the swivel and branch a fit chose (`seed`, `at`) lands on the same goal in
 * closed form; a goal's mirror image swaps the body's sides (`reflected`).
 *
 * On the average man standing with his arms down, the left hand's goal is its
 * own place moved 0.15 m up and 0.2 m forward.
 *
 * Scenarios:
 *
 * 1. Each limb's chain names its three bones.
 * 2. The fitted left hand lies on the goal within a millimetre, and its seed is
 *    the fitted arm's.
 * 3. The arm posed at that seed lands on the goal within a millimetre.
 * 4. The mirrored goal negates the point's and the bend's x.
 * 5. `resolveHumanPosture` with the goal in the posture fits the same hand.
 *
 * The body is built whole (`humanFixtureBody`): the fit reads the body's
 * prepared limb chains and limb reads, and the resolve its pose rig, topology,
 * ROM projection and settled bones, records only
 * `AutoMovieMotionHumanBody.create` derives from the stored rig and profile.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Defines two-bone limb fit, seed replay, mirrored goals and parity with full posture resolution.
 * @evidence contracts/development/testing.md#behavioral-verification Fits a prepared rig's left hand to a moved goal, replays the chosen seed and invokes the public posture path.
 * @evidence contracts/development/testing.md#independent-expectations An authored displacement of 0.15 m up and 0.2 m forward sets the exact goal. The hand must lie within 1 mm and reflection negates lateral point and bend.
 */
export async function test_motions_posture_limb_fit(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const standing: IAutoMovieMotionHumanPosture = {
    root: { x: 0, y: body.measure.hipHeight, z: 0 },
    yaw: 0,
    pitch: 0,
    roll: 0,
    joints: {},
    limbs: {},
  };
  const pose: IAutoMoviePose = prepareResolveHumanPosture(body)(standing).pose;
  function hand(of: IAutoMoviePose): IAutoMovieVector3 {
    return body.poseResolution.resolveMap(of)[
      AutoMovieEngineBoneIndex.leftHand
    ]!.worldPosition;
  }
  const bones: IAutoMovieResolvedBones = body.poseResolution.resolveMap(pose);
  const rest: IAutoMovieVector3 =
    bones[AutoMovieEngineBoneIndex.leftHand]!.worldPosition;
  const elbow: IAutoMovieVector3 =
    bones[AutoMovieEngineBoneIndex.leftLowerArm]!.worldPosition;
  const goal: IAutoMovieHumanLimbGoal = {
    point: {
      x: rest.x + SHIFT.x,
      y: rest.y + SHIFT.y,
      z: rest.z + SHIFT.z,
    },
    bend: { x: elbow.x + 0.1, y: elbow.y, z: elbow.z - 0.1 },
  };

  // 1. Chains.
  TestValidator.equals(
    "an arm's and a leg's chains",
    [humanLimbChain("leftArm"), humanLimbChain("rightLeg")],
    [
      { upper: "leftUpperArm", lower: "leftLowerArm", effector: "leftHand" },
      { upper: "rightUpperLeg", lower: "rightLowerLeg", effector: "rightFoot" },
    ],
  );

  // 2. The fit.
  const fitted: IAutoMovieSeededChainFit = prepareFitHumanLimb(body, "leftArm")(
    pose,
    goal,
    ["left", "right"],
  );
  const seed: IAutoMovieSwivelSeed | null = prepareReadHumanLimbSeed(
    body,
    "leftArm",
  )(fitted.pose);
  TestValidator.predicate(
    "the hand lies on its goal",
    vclose(hand(fitted.pose), goal.point, REACH) && seed !== null,
  );

  // 3. Posed at the seed.
  const posed: IHumanLimbPlaced | null = prepareHumanLimbAt(body, "leftArm")(
    pose,
    goal,
  )(goal.point, seed!.swivel, seed!.branch);
  TestValidator.predicate(
    "the arm posed at its seed lands on the goal",
    posed !== null && vclose(hand(posed.pose), goal.point, REACH),
  );

  // 4. The mirror image.
  const mirrored: IAutoMovieHumanLimbGoal = mirrorHumanLimbGoal(goal);
  TestValidator.predicate(
    "the mirror image negates x",
    vclose(
      mirrored.point,
      { x: -goal.point.x, y: goal.point.y, z: goal.point.z },
      1e-12,
    ) &&
      vclose(
        mirrored.bend,
        { x: -goal.bend.x, y: goal.bend.y, z: goal.bend.z },
        1e-12,
      ),
  );

  // 5. Through the posture.
  TestValidator.predicate(
    "the posture's resolve fits the same hand",
    vclose(
      hand(
        prepareResolveHumanPosture(body)({
          ...standing,
          limbs: { leftArm: goal },
        }).pose,
      ),
      goal.point,
      REACH,
    ),
  );
}
