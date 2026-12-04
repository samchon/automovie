import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPreparedLimb,
  IAutoMovieMotionHumanPreparedTrack,
  IAutoMovieMotionHumanWalkFacing,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanChain,
  AutoMovieMotionHumanGait,
  AutoMovieMotionHumanPerformance,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { prepareReadPreparedVector } from "../../../../../packages/motions/src/internal/prepared-track-sampling/prepareReadPreparedVector";
import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";

/**
 * A backward walk keeps the swing ankle inside the leg's reach while the
 * departing sole anchor fades out. Sample the early swing after each toe-off.
 *
 * Scenarios:
 *
 * 1. A fixed yaw of zero keeps the stock backward walk within ankle reach.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The backward walk keeps its ankle within leg reach during early swing as its sole contact fades.
 * @evidence contracts/development/testing.md#behavioral-verification Plays a stock backward walk and compares its displayed ankle with the prepared limb track's world-space target after each toe-off.
 * @evidence contracts/development/testing.md#independent-expectations The 2 mm distance bound directly compares displayed ankle and goal at the tested instants and would fail if the departing foot retained an unreachable target.
 */
export async function test_motions_actions_walk_reverse_reach(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const performance: AutoMovieMotionHumanPerformance = prepareWalk(body, {
    type: "yaw",
    yaw: 0,
  });
  const readBones = performance.bones("w0");
  const { motion, offset } = performance.segments("w0")[0]!;
  const targets = {
    left: target("leftLeg"),
    right: target("rightLeg"),
  };
  function target(
    limb: "leftLeg" | "rightLeg",
  ): (t: number) => IAutoMovieVector3 {
    const track: IAutoMovieMotionHumanPreparedLimb | undefined =
      motion.tracks.find(
        (
          track: IAutoMovieMotionHumanPreparedTrack,
        ): track is IAutoMovieMotionHumanPreparedLimb =>
          track.type === "limb" && track.limb === limb,
      );
    TestValidator.predicate(
      `the backward walk publishes a world-space ${limb} ankle target`,
      track !== undefined && track.input === undefined && track.on === undefined,
    );
    return prepareReadPreparedVector(track!.position);
  }
  const toeOffs: readonly IAutoMovieMotionEvent[] = motion.events.filter(
    (event: IAutoMovieMotionEvent): boolean =>
      /^(left|right)ToeOff\d+$/.test(event.name),
  );
  TestValidator.predicate(
    "the backward walk publishes toe-offs",
    toeOffs.length !== 0,
  );
  for (const event of toeOffs) {
    const side = event.name.startsWith("left") ? "left" : "right";
    for (const delay of [0.025, 0.05, 0.075]) {
      const local: number = event.time + delay;
      const goal: IAutoMovieVector3 = targets[side](local);
      const ankle: IAutoMovieVector3 =
        readBones(offset + local)[AutoMovieEngineBoneIndex[`${side}Foot`]]!
          .worldPosition;
      const miss: number = AutoMovieEngineVector3.distance(goal, ankle);
      TestValidator.predicate(
        `${event.name} keeps the ankle within 2 mm at ${delay} s (miss ${miss} m)`,
        miss <= 0.002,
      );
    }
  }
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
        proficiency: { type: "level", level: "trained" },
      },
    ],
    composition: AutoMovieMotionHumanChain.subject("w0").play({
      name: "walk",
      template: AutoMovieMotionHumanGait.walk,
      params: {
        to: { x: 0, y: 0, z: -4 },
        via: [{ x: 0, y: 0, z: -1.5 }],
        facing,
        face: 0,
        stride: 0.9,
        armSwing: 1.5,
        elbows: 10,
      },
    }).node,
  });
}
