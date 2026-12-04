import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type {
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanBody,
  IAutoMoviePose,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import {
  prepareStandPosture,
} from "../../../../../packages/motions/src/internal/locomotion/prepareStandPosture";
import { AutoMovieMotionHumanRefusal } from "../../../../../packages/motions/src/law/AutoMovieMotionHumanRefusal";
import { prepareApplyHumanLimbFit } from "../../../../../packages/motions/src/internal/limb-chain-placement/prepareApplyHumanLimbFit";
import { prepareFitHumanLimb } from "../../../../../packages/motions/src/internal/arm-pose-planning/prepareFitHumanLimb";
import { prepareResolveHumanPosture } from "../../../../../packages/motions/src/internal/body-kinematics/prepareResolveHumanPosture";
import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";

/**
 * A limb goal that misses a required field, or places the limb by a number that
 * is not finite, is refused at the limb fit's door with the limb and the field
 * named, instead of reaching the solver (where a NaN made the engine's rotation
 * recovery recurse until the stack overflowed).
 *
 * The stored average man stands at the origin; his right arm is fitted onto the
 * goal its resting wrist and elbow give, and onto copies of that goal with one
 * field broken, through both doors of the fit (`applyHumanLimbFit` and
 * `fitHumanLimb`).
 *
 * Scenarios:
 *
 * 1. The resting goal fits through both doors.
 * 2. A NaN point coordinate, an infinite rotation component, a NaN contact
 *    coordinate and a missing bend are each refused through both doors as
 *    `parameter` on `rightArm.point`, `rightArm.rotation`, `rightArm.contact`
 *    and `rightArm.bend`.
 */
export async function test_motions_posture_limb_goal_admit(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const pose: IAutoMoviePose = prepareResolveHumanPosture(body)(
    prepareStandPosture(body)({ x: 0, y: 0, z: 0 }, 0),
  ).pose;
  const bones = body.poseResolution.resolveMap(pose);
  const resting: IAutoMovieHumanLimbGoal = {
    point: bones[AutoMovieEngineBoneIndex.rightHand]!.worldPosition,
    bend: bones[AutoMovieEngineBoneIndex.rightLowerArm]!.worldPosition,
    rotation: bones[AutoMovieEngineBoneIndex.rightHand]!.worldRotation,
  };
  const doors: ((goal: IAutoMovieHumanLimbGoal) => unknown)[] = [
    (goal) => prepareApplyHumanLimbFit(body, "rightArm")(pose, goal, []),
    (goal) => prepareFitHumanLimb(body, "rightArm")(pose, goal, []),
  ];

  // 1. A finite goal fits.
  TestValidator.predicate(
    "the resting goal fits through both doors",
    doors.every((door) => door(resting) !== undefined),
  );

  // 2. Broken goals are refused, the field named.
  const broken: [string, IAutoMovieHumanLimbGoal][] = [
    ["point", { ...resting, point: { ...resting.point, x: Number.NaN } }],
    [
      "rotation",
      { ...resting, rotation: { ...resting.rotation!, w: Infinity } },
    ],
    ["contact", { ...resting, contact: { x: 0, y: Number.NaN, z: 0 } }],
    [
      "bend",
      { ...resting, bend: undefined } as unknown as IAutoMovieHumanLimbGoal,
    ],
  ];
  for (const [field, goal] of broken)
    for (const [d, door] of doors.entries()) {
      let axis: string | undefined;
      try {
        door(goal);
      } catch (error) {
        if (
          error instanceof AutoMovieMotionHumanRefusal &&
          error.kind === "parameter"
        )
          axis = error.axis;
        else throw error;
      }
      TestValidator.equals(
        `door ${d} refuses the broken ${field}`,
        axis,
        `rightArm.${field}`,
      );
    }
}
