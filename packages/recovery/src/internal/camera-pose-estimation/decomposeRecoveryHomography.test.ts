import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  AutoMovieVector3Tuple,
} from "@automovie/interface";
import type { IAutoMovieRecoveryMapPose } from "../contracts";

import { createRecoveryMapPoses } from "../test/recovery/createRecoveryMapPoses";
import { decomposeRecoveryHomography } from "./decomposeRecoveryHomography";
import { fitRecoveryCameraTurn } from "./fitRecoveryCameraTurn";

describe("decomposeRecoveryHomography", (): void => {
  const truth: IAutoMovieRecoveryMapPose = createRecoveryMapPoses()[1]!;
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

  // The plane z = 8 + x / 2 - y / 3, as n.X = 1.
  const normal: AutoMovieVector3Tuple = [-1 / 16, 1 / 24, 1 / 8];
  const points: AutoMovieVector3Tuple[] = Array.from({ length: 12 }, (_: unknown, at: number): AutoMovieVector3Tuple => {
    const x: number = (((at * 7) % 23) - 11) / 6,
      y: number = (((at * 11) % 29) - 14) / 7;
    return [x, y, 8 + x / 2 - y / 3];
  });
  const map: number[] = truth.rotation.map((value: number, at: number): number => value + truth.translation[Math.floor(at / 3)]! * normal[at % 3]!);

  test("finds the true motion for either sign and any scale of the map", (): void => {
    for (const scale of [1, -1, 40]) {
      const found: IAutoMovieRecoveryMapPose[] = decomposeRecoveryHomography(
        map.map((value: number): number => scale * value),
        points.map(aim),
        points.map((point): AutoMovieVector3Tuple => aim(see(truth, point))),
        64,
      );
      assert.ok(found.length >= 1 && found.length <= 2);
      assert.ok(
        found.some((pose): boolean =>
          pose.rotation.every((value: number, i: number): boolean => Math.abs(value - truth.rotation[i]!) <= 1e-10) &&
          pose.translation.every((value: number, i: number): boolean => Math.abs(value - truth.translation[i]!) <= 1e-10),
        ),
        `scale ${scale}`,
      );
    }
  });

  test("leaves a rotation, which has no baseline, to the fit of a turn", (): void => {
    const first: AutoMovieVector3Tuple[] = points.map(aim),
      second: AutoMovieVector3Tuple[] = points.map((point): AutoMovieVector3Tuple => aim(see({ ...truth, translation: [0, 0, 0] }, point)));
    assert.deepEqual(decomposeRecoveryHomography(truth.rotation, first, second, 64), []);
    fitRecoveryCameraTurn(first, second, 64)!.forEach((value: number, i: number): void =>
      assert.ok(Math.abs(value - truth.rotation[i]!) <= 1e-12),
    );
  });
});
