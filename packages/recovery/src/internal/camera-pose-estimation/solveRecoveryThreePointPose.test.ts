import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  AutoMovieVector3Tuple,
} from "@automovie/interface";
import type { IAutoMovieRecoveryMapPose } from "../contracts";

import { createRecoveryMapPoses } from "../test/recovery/createRecoveryMapPoses";
import { solveRecoveryThreePointPose } from "./solveRecoveryThreePointPose";

describe("solveRecoveryThreePointPose", (): void => {
  const truth: IAutoMovieRecoveryMapPose = createRecoveryMapPoses()[2]!;

  /** The camera coordinates of a world point. */
  function see({ rotation, translation }: IAutoMovieRecoveryMapPose, point: Readonly<AutoMovieVector3Tuple>): AutoMovieVector3Tuple {
    return [0, 1, 2].map(
      (row: number): number =>
        rotation[3 * row]! * point[0] + rotation[3 * row + 1]! * point[1] + rotation[3 * row + 2]! * point[2] + translation[row]!,
    ) as AutoMovieVector3Tuple;
  }
  function aim(point: Readonly<AutoMovieVector3Tuple>): AutoMovieVector3Tuple {
    const length: number = Math.hypot(...point);
    return [point[0] / length, point[1] / length, point[2] / length];
  }

  test("returns the true pose among poses that all see the points", (): void => {
    for (let k: number = 0; k < 50; k++) {
      const points: AutoMovieVector3Tuple[] = [0, 1, 2].map((i: number): AutoMovieVector3Tuple => [
        (((7 * k + 11 * i * i) % 23) - 11) / 6,
        (((13 * k + 5 * i) % 29) - 14) / 8,
        8 + ((3 * k + 7 * i * i * i) % 17) / 5,
      ]);
      const rays: AutoMovieVector3Tuple[] = points.map((point): AutoMovieVector3Tuple => aim(see(truth, point)));
      const poses: IAutoMovieRecoveryMapPose[] = solveRecoveryThreePointPose(rays, points);
      assert.ok(poses.length >= 1 && poses.length <= 4, String(k));
      assert.ok(
        poses.some((pose): boolean =>
          pose.rotation.every((value: number, i: number): boolean => Math.abs(value - truth.rotation[i]!) <= 1e-9) &&
          pose.translation.every((value: number, i: number): boolean => Math.abs(value - truth.translation[i]!) <= 1e-8),
        ),
        `true pose of draw ${k}`,
      );
      for (const pose of poses)
        points.forEach((point, i: number): void =>
          aim(see(pose, point)).forEach((value: number, axis: number): void =>
            assert.ok(Math.abs(value - rays[i]![axis]!) <= 1e-9, `ray of draw ${k}`),
          ),
        );
    }
  });

  test("finds no pose for points on one line", (): void => {
    const line: AutoMovieVector3Tuple[] = [[0, 0, 9], [1, 0, 9], [2, 0, 9]];
    assert.deepEqual(solveRecoveryThreePointPose(line.map(aim), line), []);
  });
});
