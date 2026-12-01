import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanWalkFacing,
  IAutoMovieResolvedBone,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanChain,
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
          .run({ to: { x: 0, y: 0, z: 3 } })
          .walk({ to: end, ...(facing === undefined ? {} : { facing }) }).node,
      });

    // 4. A frame where a bone moves far is read again in eighths: a jump
    // stays as large in an eighth, while a running foot's swing shrinks.
    const fastest: number = maxSpeed(
      performance,
      0,
      performance.duration,
      1 / 30,
    );
    TestValidator.predicate(
      `facing ${label}: no bone moves faster than 15 m/s (${fastest.toFixed(2)} m/s)`,
      fastest <= 15,
    );
    // 1-3.
    const hips: IAutoMovieResolvedBone = performance
      .bones("d", performance.duration)
      .get("hips")!;
    const forward: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      hips.worldRotation,
      { x: 0, y: 0, z: 1 },
    );
    const yaw: number = (Math.atan2(forward.x, forward.z) * 180) / Math.PI;
    const off: number = Math.abs(((yaw - heading + 540) % 360) - 180);
    TestValidator.predicate(
      `facing ${label}: the hips end at ${yaw.toFixed(1)} degrees, expected ${heading.toFixed(1)}`,
      off <= 10,
    );
  }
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
): number {
  let fastest: number = 0;
  let previous: ReadonlyMap<string, IAutoMovieResolvedBone> = performance.bones(
    "d",
    from,
  );
  for (let t: number = from + step; t <= to; t += step) {
    const bones: ReadonlyMap<string, IAutoMovieResolvedBone> =
      performance.bones("d", t);
    const moved: number = farthest(previous, bones);
    fastest = Math.max(
      fastest,
      moved > 0.15 && step > 1 / 240
        ? maxSpeed(performance, t - step, t, step / 8)
        : moved / step,
    );
    previous = bones;
  }
  return fastest;
}

/** The farthest any bone moved between two readings, metres. */
function farthest(
  a: ReadonlyMap<string, IAutoMovieResolvedBone>,
  b: ReadonlyMap<string, IAutoMovieResolvedBone>,
): number {
  let most: number = 0;
  for (const [name, bone] of b) {
    const before: IAutoMovieVector3 = a.get(name)!.worldPosition;
    most = Math.max(
      most,
      Math.hypot(
        bone.worldPosition.x - before.x,
        bone.worldPosition.y - before.y,
        bone.worldPosition.z - before.z,
      ),
    );
  }
  return most;
}
