import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanBody,
  IAutoMoviePose,
  IAutoMovieSeededChainFit,
  IAutoMovieVector3,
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
import { nclose } from "../../internal/nclose";

/**
 * A limb goal states what it promises when the limb cannot reach its point
 * (`IAutoMovieHumanLimbGoal.reach`): an exact goal past the limb's reach is
 * refused with its shortfall, and a goal that reaches toward its point is
 * fitted short of it.
 *
 * The stored average man stands at the origin. His right arm's reach is its two
 * segments, shoulder to elbow and elbow to wrist; a goal lies straight ahead of
 * the shoulder, either 0.1 m past that reach or 0.1 m within it, and is fitted
 * through both doors of the fit (`applyHumanLimbFit` and `fitHumanLimb`).
 *
 * Scenarios:
 *
 * 1. The exact goal 0.1 m past reach is refused as `reach` on `rightArm.point`,
 *    its value the shortfall, 100 mm (to 0.5 mm).
 * 2. The same point reaching `toward`, or with no `reach`, is fitted: the wrist
 *    stops within the arm's reach (1 mm), short of the point.
 * 3. An exact goal 0.1 m within reach is fitted, its wrist on the point (1 mm).
 */
export async function test_motions_posture_limb_goal_reach(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const pose: IAutoMoviePose = prepareResolveHumanPosture(body)(
    prepareStandPosture(body)({ x: 0, y: 0, z: 0 }, 0),
  ).pose;
  const bones = body.poseResolution.resolveMap(pose);
  const shoulder: IAutoMovieVector3 =
    bones[AutoMovieEngineBoneIndex.rightUpperArm]!.worldPosition;
  const length: number =
    AutoMovieEngineVector3.distance(
      shoulder,
      bones[AutoMovieEngineBoneIndex.rightLowerArm]!.worldPosition,
    ) +
    AutoMovieEngineVector3.distance(
      bones[AutoMovieEngineBoneIndex.rightLowerArm]!.worldPosition,
      bones[AutoMovieEngineBoneIndex.rightHand]!.worldPosition,
    );
  function ahead(distance: number): IAutoMovieVector3 {
    return { x: shoulder.x, y: shoulder.y, z: shoulder.z + distance };
  }
  function goal(
    distance: number,
    reach?: IAutoMovieHumanLimbGoal["reach"],
  ): IAutoMovieHumanLimbGoal {
    return {
      point: ahead(distance),
      bend: { x: shoulder.x - 0.3, y: shoulder.y - 0.3, z: shoulder.z },
      ...(reach === undefined ? {} : { reach }),
    };
  }
  const doors: ((g: IAutoMovieHumanLimbGoal) => IAutoMovieSeededChainFit)[] = [
    (g) => prepareApplyHumanLimbFit(body, "rightArm")(pose, g, []),
    (g) => prepareFitHumanLimb(body, "rightArm")(pose, g, []),
  ];
  function wrist(fit: IAutoMovieSeededChainFit): IAutoMovieVector3 {
    return body.poseResolution.resolveMap(fit.pose)[
      AutoMovieEngineBoneIndex.rightHand
    ]!.worldPosition;
  }

  // 1. Exact past reach: refused with its shortfall.
  for (const [d, door] of doors.entries()) {
    let refused: AutoMovieMotionHumanRefusal | undefined;
    try {
      door(goal(length + 0.1, "exact"));
    } catch (error) {
      if (!(error instanceof AutoMovieMotionHumanRefusal)) throw error;
      refused = error;
    }
    TestValidator.predicate(
      `door ${d} refuses the exact goal past reach with its shortfall`,
      refused !== undefined &&
        refused.kind === "reach" &&
        refused.axis === "rightArm.point" &&
        typeof refused.value === "number" &&
        nclose(refused.value, 100, 0.5),
    );
  }

  // 2. Toward, or unmarked: fitted short of the point.
  for (const reach of ["toward", undefined] as const)
    for (const [d, door] of doors.entries()) {
      const at: IAutoMovieVector3 = wrist(door(goal(length + 0.1, reach)));
      TestValidator.predicate(
        `door ${d} fits the ${reach ?? "unmarked"} goal within the arm's reach`,
        AutoMovieEngineVector3.distance(shoulder, at) <= length + 0.001,
      );
    }

  // 3. Exact within reach: on the point.
  for (const [d, door] of doors.entries())
    TestValidator.predicate(
      `door ${d} fits the exact goal within reach on its point`,
      AutoMovieEngineVector3.distance(
        wrist(door(goal(length - 0.1, "exact"))),
        ahead(length - 0.1),
      ) <= 0.001,
    );
}
