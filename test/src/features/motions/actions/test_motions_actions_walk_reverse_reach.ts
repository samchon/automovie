import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanWalkFacing,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanChain,
  AutoMovieMotionHumanPerformance,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { walkFacing } from "../../../../../packages/motions/src/compose/locomotion/walkFacing";
import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";

/**
 * A backward walk keeps the swing ankle inside the leg's reach while the
 * departing sole anchor fades out. Sample the early swing after each toe-off.
 *
 * Scenarios:
 *
 * 1. A fixed yaw of zero keeps the stock backward walk within ankle reach.
 * 2. Retained facing records resolve their single choice and preserve a toward
 *    point and its turn. An explicit tag retains its selected fields.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The backward walk keeps its ankle within leg reach during early swing as its sole contact fades.
 * @evidence contracts/development/testing.md#behavioral-verification Plays a stock backward walk and samples the ankle after each declared toe-off, comparing it with the active limb goal.
 * @evidence contracts/development/testing.md#independent-expectations The 2 mm distance bound directly compares displayed ankle and goal at the tested instants and would fail if the departing foot retained an unreachable target.
 */
export async function test_motions_actions_walk_reverse_reach(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const performance: AutoMovieMotionHumanPerformance = prepareWalk(body, {
    type: "yaw",
    yaw: 0,
  });
  const segment = performance.segments("w0")[0]!;
  for (const event of segment.plan.events) {
    if (!event.name.includes("ToeOff")) continue;
    const side = event.name.startsWith("left") ? "left" : "right";
    const off = segment.start + event.share * segment.plan.duration;
    for (const delay of [0.025, 0.05, 0.075]) {
      const seconds = off + delay;
      const goal = performance.posture("w0", seconds).limbs[`${side}Leg`]!;
      const ankle = performance
        .bones("w0", seconds)
        .get(`${side}Foot`)!.worldPosition;
      const miss = AutoMovieEngineVector3.distance(goal.point, ankle);
      TestValidator.predicate(
        `${event.name} keeps the ankle within 2 mm at ${delay} s (miss ${miss} m)`,
        miss <= 0.002,
      );
    }
  }

  const toward: IAutoMovieVector3 = { x: 0, y: 0, z: 3 };
  const legacyPoint: IAutoMovieMotionHumanWalkFacing.Selection | undefined =
    walkFacing.admit({ toward, turn: 15 });
  const legacyYaw: IAutoMovieMotionHumanWalkFacing.Selection | undefined =
    walkFacing.admit({ yaw: 0 });
  const taggedPoint: IAutoMovieMotionHumanWalkFacing.IToward = {
    type: "toward",
    toward,
    turn: 15,
  };
  TestValidator.predicate(
    "admission retains one explicit heading or point",
    legacyYaw?.type === "yaw" &&
      legacyYaw.yaw === 0 &&
      legacyPoint?.type === "toward" &&
      legacyPoint.toward === toward &&
      legacyPoint.turn === 15 &&
      walkFacing.admit(taggedPoint) === taggedPoint,
  );
}

function prepareWalk(
  body: IAutoMovieMotionHumanBody,
  facing: IAutoMovieMotionHumanWalkFacing.IFacing,
): AutoMovieMotionHumanPerformance {
  return new AutoMovieMotionHumanPerformance({
    seed: "walk",
    performers: [
      {
        subject: "w0",
        body,
        at: { x: 0, y: 0, z: 0 },
        yaw: 0,
        proficiency: { level: "trained" },
      },
    ],
    composition: AutoMovieMotionHumanChain.subject("w0").walk({
      to: { x: 0, y: 0, z: -4 },
      via: [{ x: 0, y: 0, z: -1.5 }],
      facing,
      face: 0,
      stride: 0.9,
      armSwing: 1.5,
      elbows: 10,
    }).node,
  });
}
