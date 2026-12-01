import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type {
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanReach,
  IAutoMovieVector3,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { motionHumanReachTrajectory } from "../../../../../packages/motions/src/compose/internal/motionHumanReachTrajectory";
import { AutoMovieMotionHumanRefusal } from "../../../../../packages/motions/src/law/AutoMovieMotionHumanRefusal";
import { poseBones } from "../../../../../packages/motions/src/posture/internal/poseBones";
import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { motionActionContext } from "../../internal/motionActionContext";

/**
 * An arm goal's elbow follows its rule.
 *
 * On a trained m-average performer standing facing +Z, the right palm sent
 * to a world point 0.45 m ahead of the right shoulder at its height, laid
 * flat as a frame:
 *
 * 1. With no elbow, and with `strain`, the goal leaves the elbow to its least
 *    strain (`elbow: "strain"`).
 * 2. With `level`, the elbow is placed (`elbow: "placed"`) at the shoulder's
 *    height: a wrist at shoulder height leaves the elbow a circle about the
 *    level shoulder-to-wrist line, which crosses the shoulder's height.
 * 3. With `forearmLevel`, the elbow is placed at the wrist's height, which
 *    here is the shoulder's too.
 * 4. A leg's knee given a rule is refused with `parameter` on `knee`.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The scenarios name each rule and the knee's refusal.
 * @evidence contracts/development/testing.md#behavioral-verification Reads the limb goals the reach trajectory builds for each rule.
 * @evidence contracts/development/testing.md#independent-expectations The level places are fixed by the circle's geometry for a wrist at the shoulder's height.
 */
export async function test_motions_authoring_reach_elbow(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const context: IAutoMovieMotionHumanActionContext = motionActionContext(body, {});
  const shoulder: IAutoMovieVector3 = poseBones(body, context.entry.pose).get(
    "rightUpperArm",
  )!.worldPosition;
  function goal(
    bend?: IAutoMovieMotionHumanReach.Elbow,
  ): IAutoMovieHumanLimbGoal {
    return motionHumanReachTrajectory.arm(context, {
      side: "right",
      goal: {
        effector: { type: "hand", side: "right", surface: "wrist" },
        target: {
          type: "world",
          transform: {
            position: { x: shoulder.x, y: shoulder.y, z: shoulder.z + 0.45 },
            rotation: AutoMovieEngineQuaternion.identity(),
          },
        },
        align: "frame",
      },
      shape: "relaxed",
      opening: 0,
      contact: 0,
      back: 0,
      uses: [],
      variations: [],
      ...(bend === undefined ? {} : { bend }),
    })(context.entry.posture, 0);
  }
  TestValidator.predicate(
    "no elbow and strain leave the elbow to its least strain",
    goal().elbow === "strain" && goal({ type: "strain" }).elbow === "strain",
  );
  const level: IAutoMovieHumanLimbGoal = goal({ type: "level" });
  TestValidator.predicate(
    "level places the elbow at the shoulder's height",
    level.elbow === "placed" && Math.abs(level.bend.y - shoulder.y) < 1e-3,
  );
  const forearm: IAutoMovieHumanLimbGoal = goal({ type: "forearmLevel" });
  TestValidator.predicate(
    "forearmLevel places the elbow at the wrist's height",
    forearm.elbow === "placed" &&
      Math.abs(forearm.bend.y - forearm.point.y) < 1e-3,
  );
  let refused: boolean = false;
  try {
    motionHumanReachTrajectory.leg(context, {
      side: "right",
      goal: {
        effector: { type: "foot", side: "right" },
        target: {
          type: "world",
          transform: {
            position: { x: shoulder.x, y: 0.3, z: 0.4 },
            rotation: AutoMovieEngineQuaternion.identity(),
          },
        },
      },
      shape: "relaxed",
      opening: 0,
      contact: 0,
      back: 0,
      uses: [],
      variations: [],
      bend: { type: "level" },
    });
  } catch (error) {
    refused =
      error instanceof AutoMovieMotionHumanRefusal &&
      error.kind === "parameter" &&
      error.axis === "knee";
  }
  TestValidator.predicate("a knee given a rule is refused", refused);
}
