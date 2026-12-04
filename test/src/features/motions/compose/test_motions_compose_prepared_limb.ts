import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type {
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPreparedLimb,
  IAutoMovieMotionHumanWork,
  IAutoMoviePose,
  IAutoMovieQuaternion,
  IAutoMovieSeededChainFit,
  IAutoMovieVector3,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { prepareHumanLimbTrack } from "../../../../../packages/motions/src/internal/prepared-tracks/prepareHumanLimbTrack";
import { AutoMovieMotionHumanRefusal } from "../../../../../packages/motions/src/law/AutoMovieMotionHumanRefusal";
import { prepareFitHumanLimb } from "../../../../../packages/motions/src/internal/arm-pose-planning/prepareFitHumanLimb";
import { preparePoseBones } from "../../../../../packages/motions/src/internal/body-kinematics/preparePoseBones";
import { prepareResolveHumanPosture } from "../../../../../packages/motions/src/internal/body-kinematics/prepareResolveHumanPosture";
import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { nclose } from "../../internal/nclose";

/**
 * `prepareHumanLimbTrack` fits each key once and holds the hand's goals and
 * the fits' swivels and twists as curves.
 *
 * Scenarios, the average man's left hand from rest to two goals:
 *
 * 1. Two keys make two fits, reported once each.
 * 2. The place curve starts at the first goal and its first segment ends at
 *    the second.
 * 3. The swivel curve starts at the first key's own fit's swivel, radians.
 * 4. A goal in an input whose frame the key lacks is refused on
 *    `keys[0].frame`.
 * 5. An exact goal past the arm's reach is refused as `reach` on its key.
 *
 * @evidence contracts/development/testing.md#behavioral-verification Prepares a limb track on a stored body and reads its curves and refusals.
 * @evidence contracts/development/testing.md#independent-expectations The swivel is compared with a direct fit of the same key; places are the literal goals.
 */
export async function test_motions_compose_prepared_limb(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const pose: IAutoMoviePose = prepareResolveHumanPosture(body)({
    root: { x: 0, y: body.measure.hipHeight, z: 0 },
    yaw: 0,
    pitch: 0,
    roll: 0,
    joints: {},
    limbs: {},
  }).pose;
  const bones = preparePoseBones(body, ["leftHand", "leftLowerArm"])(pose);
  const rest: IAutoMovieVector3 = bones[AutoMovieEngineBoneIndex.leftHand]!.worldPosition;
  const rotation: IAutoMovieQuaternion = bones[AutoMovieEngineBoneIndex.leftHand]!.worldRotation;
  const elbow: IAutoMovieVector3 = bones[AutoMovieEngineBoneIndex.leftLowerArm]!.worldPosition;
  function goal(
    lift: number,
    reach: number,
  ): IAutoMovieHumanLimbGoal & { rotation: IAutoMovieQuaternion } {
    return {
      point: { x: rest.x, y: rest.y + lift, z: rest.z + reach },
      bend: { x: elbow.x + 0.1, y: elbow.y, z: elbow.z - 0.1 },
      rotation,
    };
  }
  const works: IAutoMovieMotionHumanWork[] = [];
  const track: IAutoMovieMotionHumanPreparedLimb = prepareHumanLimbTrack({
    body,
    limb: "leftArm",
    start: 0,
    end: 1,
    command: "test",
    work: (work: IAutoMovieMotionHumanWork): void => {
      works.push(work);
    },
    keys: [
      { type: "stop", time: 0, goal: goal(0.15, 0.2), pose },
      { type: "stop", time: 1, goal: goal(0.25, 0.3), pose },
    ],
  });

  // 1. Two fits.
  TestValidator.equals("fits", works.length, 2);

  // 2. The place.
  const c: readonly number[] = track.position.coefficients;
  TestValidator.predicate(
    "starts at the first goal",
    nclose(c[0]!, rest.x, 1e-12) &&
      nclose(c[6]!, rest.y + 0.15, 1e-12) &&
      nclose(c[12]!, rest.z + 0.2, 1e-12),
  );
  TestValidator.predicate(
    "ends at the second goal",
    nclose(
      c.slice(6, 12).reduce((sum: number, v: number): number => sum + v, 0),
      rest.y + 0.25,
      1e-9,
    ),
  );

  // 3. The first key's swivel.
  const direct: IAutoMovieSeededChainFit = prepareFitHumanLimb(body, "leftArm")(
    pose,
    goal(0.15, 0.2),
    [],
  );
  TestValidator.predicate(
    "swivel",
    nclose(
      track.swivel.coefficients[0]!,
      (direct.seed!.swivel * Math.PI) / 180,
      1e-9,
    ),
  );

  // 4. A missing frame.
  TestValidator.equals(
    "frame",
    refusal((): IAutoMovieMotionHumanPreparedLimb =>
      prepareHumanLimbTrack({
        body,
        limb: "leftArm",
        start: 0,
        end: 1,
        command: "test",
        input: "cup",
        keys: [{ type: "stop", time: 0, goal: goal(0.15, 0.2), pose }],
      }),
    ),
    "parameter keys[0].frame",
  );

  // 5. Past the reach.
  TestValidator.equals(
    "reach",
    refusal((): IAutoMovieMotionHumanPreparedLimb =>
      prepareHumanLimbTrack({
        body,
        limb: "leftArm",
        start: 0,
        end: 1,
        command: "test",
        keys: [
          { type: "stop", time: 0, goal: goal(0.15, 0.2), pose },
          {
            type: "stop",
            time: 1,
            goal: { ...goal(0, 3), reach: "exact" },
            pose,
          },
        ],
      }),
    ).startsWith("reach keys[1]."),
    true,
  );
}

function refusal(run: () => unknown): string {
  try {
    run();
  } catch (error) {
    if (error instanceof AutoMovieMotionHumanRefusal)
      return `${error.kind} ${error.axis}`;
    throw error;
  }
  return "none";
}
