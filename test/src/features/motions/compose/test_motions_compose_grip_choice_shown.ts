import { AutoMovieArchetypeCyclingHelmet } from "@automovie/archetypes";
import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanGrasp,
  IAutoMovieMotionHumanHand,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanBend,
  AutoMovieMotionHumanObject,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { motionHumanGripChoice } from "../../../../../packages/motions/src/internal/grasp/motionHumanGripChoice";
import { prepareHumanGraspHand } from "../../../../../packages/motions/src/internal/grasp-target/prepareHumanGraspHand";
import {
  prepareHumanGraspTarget,
} from "../../../../../packages/motions/src/internal/grasp/prepareHumanGraspTarget";
import { preparePoseBones } from "../../../../../packages/motions/src/internal/body-kinematics/preparePoseBones";
import { prepareResolveHumanPosture } from "../../../../../packages/motions/src/internal/body-kinematics/prepareResolveHumanPosture";
import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { motionActionContext } from "../../internal/motionActionContext";

/**
 * A grasp the arm holds only nearly is taken by the hand the arm shows for it.
 *
 * Scenarios:
 *
 * 1. A cycling helmet whose one grasp, its left wall, asks a left hand an
 *    attitude some two degrees past the wrist's range is taken by the hand
 *    the arm shows, within the film's site bounds of the asked one, and the arm
 *    fitted to it shows it to a hundredth of a degree.
 * 2. Farther out and turned half as far, the wrist holds the asked grasp, which
 *    is taken as declared.
 */
export async function test_motions_compose_grip_choice_shown(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  for (const [x, yaw, holds] of [
    [0.45, -30, false],
    [0.6, -15, true],
  ] as const) {
    const context: IAutoMovieMotionHumanActionContext = motionActionContext(
      body,
      {},
      {
        props: [
          AutoMovieMotionHumanObject.prop(
            "helmet",
            AutoMovieArchetypeCyclingHelmet.create({ id: "helmet" }),
            { at: { x, y: 0.9, z: 0.0458 }, yaw },
          ),
        ],
      },
    );
    const target: IAutoMovieMotionHumanGrasp.ITarget = prepareHumanGraspTarget(context, "helmet", "hold")(
      context.offset,
    );
    const asked: IAutoMovieMotionHumanHand.IWrist = prepareHumanGraspHand(body, "left")(
      target,
      0,
    );
    const taken: IAutoMovieMotionHumanHand.IWrist = motionHumanGripChoice(
      context,
      { prop: "helmet", site: "hold", side: "left", time: 0 },
    ).wrist;
    const turned: number = degrees(asked.rotation, taken.rotation);
    TestValidator.predicate(
      `at ${x} m the grasp is ${holds ? "the asked one" : "the hand the arm shows"} (${turned} degrees)`,
      holds
        ? turned <= 1e-6
        : turned > 1 && turned <= AutoMovieEngineFilmTolerance.SITE_ATTITUDE,
    );
    TestValidator.predicate(
      "the grasp stays on the site",
      AutoMovieEngineVector3.distance(asked.point, taken.point) <=
        AutoMovieEngineFilmTolerance.SITE,
    );
    const bones = preparePoseBones(body, ["leftHand"])(prepareResolveHumanPosture(body)( {
        ...context.entry.posture,
        limbs: {
          ...context.entry.posture.limbs,
          leftArm: {
            point: taken.point,
            rotation: taken.rotation,
            bend: AutoMovieMotionHumanBend.prepareHang(body, "left")(context.entry.posture),
            planted: true,
          },
        },
      }).pose,
    );
    const off: number = degrees(
      bones[AutoMovieEngineBoneIndex.leftHand]!.worldRotation,
      taken.rotation,
    );
    TestValidator.predicate(
      `the arm shows the taken grasp (${off} degrees off)`,
      off <= 0.01,
    );
  }
}

function degrees(
  a: Parameters<typeof AutoMovieEngineQuaternion.angle>[0],
  b: Parameters<typeof AutoMovieEngineQuaternion.angle>[1],
): number {
  return (AutoMovieEngineQuaternion.angle(a, b) * 180) / Math.PI;
}
