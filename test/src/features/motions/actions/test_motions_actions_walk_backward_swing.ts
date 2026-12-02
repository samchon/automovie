import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineQuaternion,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanChain,
  AutoMovieMotionHumanGait,
  AutoMovieMotionHumanPerformance,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";

/**
 * A backward walk's swinging thigh flexes no further than it did as its foot
 * left the floor, the knee lifting the foot behind the hip: backward walking
 * plays forward walking in reverse at the hip and the knee.
 *
 * Scenarios:
 *
 * 1. Over the middle half of every swing of a stock backward walk, each thigh's
 *    flexion in the pelvis's frame stays within its flexion at the swing's
 *    toe-off.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names backward swing, toe-off, and pelvis-relative thigh flexion.
 * @evidence contracts/development/testing.md#behavioral-verification Plays a fixed-facing backward gait and reads displayed thighs at toe-off and throughout each swing.
 * @evidence contracts/development/testing.md#independent-expectations The measured toe-off flexion bounds the middle of each swing. The 1.5 degree allowance covers the rig-specific difference between its leg plane and pelvis plane.
 */
export async function test_motions_actions_walk_backward_swing(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const performance: AutoMovieMotionHumanPerformance =
    new AutoMovieMotionHumanPerformance({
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
          to: { x: 0, y: 0, z: -3 },
          facing: { type: "yaw", yaw: 0 },
        },
      }).node,
    });

  // The thigh's forward angle in the pelvis's frame, degrees: the hip's
  // flexion in its sagittal plane, the canonical rig resting unrotated.
  const readBones = performance.bones("w0");
  function flexion(side: AutoMovieHumanSide, seconds: number): number {
    const bones = readBones(seconds);
    const hip: IAutoMovieVector3 =
      bones[AutoMovieEngineBoneIndex[`${side}UpperLeg`]]!.worldPosition;
    const knee: IAutoMovieVector3 =
      bones[AutoMovieEngineBoneIndex[`${side}LowerLeg`]]!.worldPosition;
    const thigh: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      AutoMovieEngineQuaternion.inverse(
        bones[AutoMovieEngineBoneIndex["hips"]]!.worldRotation,
      ),
      { x: knee.x - hip.x, y: knee.y - hip.y, z: knee.z - hip.z },
    );
    return (Math.atan2(thigh.z, Math.hypot(thigh.x, thigh.y)) * 180) / Math.PI;
  }

  const segment = performance.segments("w0")[0]!;
  const at = (name: string): number | undefined => {
    const event = segment.motion.events.find((e) => e.name === name);
    return event === undefined
      ? undefined
      : segment.offset + event.time;
  };
  let swings: number = 0;
  for (const event of segment.motion.events) {
    const match: RegExpMatchArray | null = event.name.match(
      /^(left|right)ToeOff(\d+)$/,
    );
    if (match === null) continue;
    const side: AutoMovieHumanSide = match[1] as AutoMovieHumanSide;
    const off: number = at(event.name)!;
    const on: number | undefined = at(`${side}HeelStrike${match[2]}`);
    if (on === undefined || on <= off) continue;
    ++swings;
    const left: number = flexion(side, off);
    let most: number = -Infinity;
    for (let u: number = 0.25; u <= 0.75 + 1e-9; u += 0.05)
      most = Math.max(most, flexion(side, off + u * (on - off)));
    TestValidator.predicate(
      `${event.name}: the swing's thigh flexes ${most.toFixed(
        1,
      )} degrees, within the ${left.toFixed(1)} it left the floor at`,
      most <= left + TOLERANCE,
    );
  }
  TestValidator.predicate(`the walk swings (${swings})`, swings >= 2);
}

/*
 * Degrees the thigh's flexion may read past its toe-off value: the swing holds
 * the thigh on its bound in the leg's own plane, while the knee leaving the
 * floor is turned out a little, which reads the same thigh up to 1.4 degrees
 * less forward; without the bound the swing reads 5 to 17 degrees past it.
 */
const TOLERANCE: number = 1.5;
