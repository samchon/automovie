import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineQuaternion,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanWalkFacing,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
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
 * A defender who runs in and then walks sideways keeps a continuous pose
 * whichever way the walk faces: toward a subject, at a fixed heading, or along
 * the way (issue #4276, where such a walk threw in the limb solver).
 *
 * Fixture: the average adult runs 3 m along +Z from the origin, then walks 4 m
 * along +X to (4, 0, 3). The subject stands at (0, 0, 11).
 *
 * Scenarios:
 *
 * 1. Facing toward the subject, the hips at the walk's end face the subject from
 *    (4, 0, 3): `atan2(0 - 4, 11 - 3)`, -26.6 degrees about +Y, within 10
 *    degrees.
 * 2. Facing a fixed heading of 0 degrees, the hips end facing +Z, within 10
 *    degrees.
 * 3. With no facing, the hips end facing along the way, +X, 90 degrees, within 10
 *    degrees.
 * 4. In each, no bone moves faster than 15 m/s between samples, read at 30 fps and
 *    in eighths of any frame where a bone moves more than 0.15 m, so no sample
 *    jumps (a running foot's swing peaks near 9 m/s).
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the run-to-walk regression and the toward, fixed-yaw and path-facing cases, with sampled world-bone speed and final heading checks.
 * @evidence contracts/development/testing.md#behavioral-verification Places public `AutoMovieMotionHumanGait.run` and `walk` templates in a single performer chain. Reads displayed world `bones` in film seconds over each take and reads the hips separately at `performance.end`. Segment lookup labels the fastest sampled interval's ending second in the failure message.
 * @evidence contracts/development/testing.md#independent-expectations The specified target and endpoint give `atan2(-4, 8)` for the toward yaw. The authored fixed yaw is 0 degrees, and the +X travel direction gives 90 degrees. The final hips' rotated +Z axis must match within 10 wrapped degrees. World-bone displacement divided by elapsed seconds must stay within the test's 15 m/s limit in the sampled intervals. A 1/30 s interval with displacement above 0.15 m is checked in eighths at 1/240 s.
 */
export async function test_motions_actions_walk_facing_sideways(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const end: IAutoMovieVector3 = { x: 4, y: 0, z: 3 };
  const subject: IAutoMovieVector3 = { x: 0, y: 0, z: 11 };
  const cases: [
    string,
    IAutoMovieMotionHumanWalkFacing.IFacing | undefined,
    number,
  ][] = [
    [
      "toward the subject",
      { type: "toward", toward: subject },
      (Math.atan2(subject.x - end.x, subject.z - end.z) * 180) / Math.PI,
    ],
    ["a fixed heading", { type: "yaw", yaw: 0 }, 0],
    ["along the way", undefined, 90],
  ];
  for (const [label, facing, heading] of cases) {
    const performance: AutoMovieMotionHumanPerformance =
      new AutoMovieMotionHumanPerformance({
        seed: "defender",
        performers: [
          {
            subject: "d",
            body,
            at: { x: 0, y: 0, z: 0 },
            yaw: 0,
            proficiency: { type: "level", level: "trained" },
          },
        ],
        composition: AutoMovieMotionHumanChain.subject("d")
          .play({
            name: "run",
            template: AutoMovieMotionHumanGait.run,
            params: { to: { x: 0, y: 0, z: 3 } },
          })
          .play({
            name: "walk",
            template: AutoMovieMotionHumanGait.walk,
            params: { to: end, ...(facing === undefined ? {} : { facing }) },
          }).node,
      });

    // 4. A frame where a bone moves far is read again in eighths: a jump
    // stays as large in an eighth, while a running foot's swing shrinks.
    const fastest: ISpeed = maxSpeed(performance, 0, performance.end, 1 / 30);
    const action = performance.segments("d").find(
      (segment) => segment.entryTime <= fastest.time && fastest.time < segment.end,
    );
    TestValidator.predicate(
      `facing ${label}: no bone moves faster than 15 m/s (${fastest.speed.toFixed(
        2,
      )} m/s at ${fastest.time.toFixed(6)} s, ${action?.name ?? "end"}, ${fastest.bone ?? "unknown"})`,
      fastest.speed <= 15,
    );
    // 1-3.
    const hips: IAutoMovieResolvedBone = performance.bones("d")(
      performance.end,
    )[AutoMovieEngineBoneIndex.hips]!;
    const forward: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      hips.worldRotation,
      { x: 0, y: 0, z: 1 },
    );
    const yaw: number = (Math.atan2(forward.x, forward.z) * 180) / Math.PI;
    const off: number = Math.abs(((yaw - heading + 540) % 360) - 180);
    TestValidator.predicate(
      `facing ${label}: the hips end at ${yaw.toFixed(
        1,
      )} degrees, expected ${heading.toFixed(1)}`,
      off <= 10,
    );
  }
}

interface ISpeed {
  speed: number;
  time: number;
  bone: IAutoMovieResolvedBone["bone"] | undefined;
}

/**
 * The greatest speed of any bone over consecutive samples `step` apart, in
 * metres per second; a step whose bones move more than 0.15 m is resampled in
 * eighths, so a fast swing reads its own speed and a jump reads as a jump.
 */
function maxSpeed(
  performance: AutoMovieMotionHumanPerformance,
  from: number,
  to: number,
  step: number,
): ISpeed {
  let fastest: ISpeed = { speed: 0, time: from, bone: undefined };
  const readBones = performance.bones("d");
  let previous = readBones(from);
  for (let t: number = from + step; t <= to; t += step) {
    const bones: IAutoMovieResolvedBones = readBones(t);
    const moved = farthest(previous, bones);
    const sample: ISpeed =
      moved.distance > 0.15 && step > 1 / 240
        ? maxSpeed(performance, t - step, t, step / 8)
        : { speed: moved.distance / step, time: t, bone: moved.bone };
    if (sample.speed > fastest.speed) fastest = sample;
    previous = bones;
  }
  return fastest;
}

/** The farthest any bone moved between two readings, metres. */
function farthest(
  a: IAutoMovieResolvedBones,
  b: IAutoMovieResolvedBones,
): { distance: number; bone: IAutoMovieResolvedBone["bone"] | undefined } {
  let distance: number = 0;
  let name: IAutoMovieResolvedBone["bone"] | undefined;
  for (const [index, bone] of b.entries()) {
    if (bone === undefined) continue;
    const before: IAutoMovieVector3 = a[index]!.worldPosition;
    const moved: number = Math.hypot(
      bone.worldPosition.x - before.x,
      bone.worldPosition.y - before.y,
      bone.worldPosition.z - before.z,
    );
    if (moved > distance) {
      distance = moved;
      name = bone.bone;
    }
  }
  return { distance, bone: name };
}
