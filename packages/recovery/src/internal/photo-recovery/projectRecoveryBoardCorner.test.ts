import { nclose } from "@automovie/config";
import type {
  AutoMovieVector2Tuple,
} from "@automovie/interface";
import type { IAutoMovieRecoveryMapPose } from "../contracts";
import assert from "node:assert/strict";
import { test } from "vitest";

import { stepRecoveryMapPose } from "../camera-calibration/stepRecoveryMapPose";
import type { IRecoveryPhotoBoardProjection } from "./IRecoveryPhotoBoardProjection";
import type { IRecoveryPhotoLens } from "./IRecoveryPhotoLens";
import { projectRecoveryBoardCorner } from "./projectRecoveryBoardCorner";
import { sampleRecoveryBoardCorner } from "./sampleRecoveryBoardCorner";

test("differentiates pose and all nine lens parameters at a skewed oblique site", (): void => {
  const point: AutoMovieVector2Tuple = [0.15, -0.2];
  const pose: IAutoMovieRecoveryMapPose = {
    rotation: [0.8, 0, 0.6, 0, 1, 0, -0.6, 0, 0.8],
    translation: [0.02, 0.01, 0.8],
  };
  const lens: IRecoveryPhotoLens = {
    matrix: [1050, 4, 660, 0, 1080, 475, 0, 0, 1],
    distortion: [-0.08, 0.02, 0.003, -0.004],
  };
  const projected: IRecoveryPhotoBoardProjection | null = projectRecoveryBoardCorner(sampleRecoveryBoardCorner(point, pose, lens)!, lens, true);
  assert.ok(projected);
  // Central differences balance O(h²) truncation against O(epsilon/h)
  // cancellation. Bound absolute derivative error with 64 times that
  // scale for 1080 px focal length and 0.71 m site depth.
  const h: number = Math.cbrt(Number.EPSILON);
  const tolerance: number = 64 * h * h * 1080 / 0.71;
  for (let column: number = 0; column < 15; column++) {
    function perturb(step: number): AutoMovieVector2Tuple {
      const matrix: number[] = [...lens.matrix];
      const distortion: number[] = [...lens.distortion!];
      const movement: number[] = new Array<number>(6).fill(0);
      if (column < 2) matrix[column * 4] = matrix[column * 4]! * Math.exp(step);
      else if (column < 5) {
        const index: number = [1, 2, 5][column - 2]!;
        matrix[index] = matrix[index]! + step;
      } else if (column < 9) distortion[column - 5] = distortion[column - 5]! + step;
      else movement[column - 9] = step;
      const trial: ReturnType<typeof sampleRecoveryBoardCorner> = sampleRecoveryBoardCorner(
        point, stepRecoveryMapPose(pose, movement), { matrix, distortion },
      );
      assert.ok(trial);
      return trial.sample.pixel;
    }
    const plus: AutoMovieVector2Tuple = perturb(h);
    const minus: AutoMovieVector2Tuple = perturb(-h);
    for (const axis of [0, 1] as const) {
      const derivative: number = column < 9 ? projected.lens[axis][column]! : projected.pose[axis][column - 9]!;
      assert.ok(nclose(derivative, (plus[axis] - minus[axis]) / (2 * h), tolerance), `column ${column}, axis ${axis}`);
    }
  }
});
