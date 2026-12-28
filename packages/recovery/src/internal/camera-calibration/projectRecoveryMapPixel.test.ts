import type {
  AutoMovieVector2Tuple,
  AutoMovieVector3Tuple,
} from "@automovie/interface";
import type { IAutoMovieRecoveryMapPose } from "../contracts";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { projectRecoveryMapPixel } from "./projectRecoveryMapPixel";
import { projectRecoveryMapPoint } from "./projectRecoveryMapPoint";

describe("projectRecoveryMapPixel", (): void => {
  const intrinsic: readonly number[] = [820, 1.5, 640, 0, 815, 360, 0, 0, 1];
  const pose: IAutoMovieRecoveryMapPose = {
    rotation: [0.8, 0, 0.6, 0, 1, 0, -0.6, 0, 0.8],
    translation: [0.25, -0.5, 4],
  };

  test("matches projectRecoveryMapPoint pixels bit-for-bit and rejects nonpositive depth", (): void => {
    const out: AutoMovieVector2Tuple = [0, 0];
    const points: readonly AutoMovieVector3Tuple[] = [
      [0, 0, 2],
      [-1.5, 0.75, 5],
      [2.25, -1.25, 8],
      [0, 0, -10],
    ];
    for (const point of points) {
      const full = projectRecoveryMapPoint(pose, point, intrinsic);
      const ok: boolean = projectRecoveryMapPixel(pose, point, intrinsic, out);
      if (full === null) {
        assert.equal(ok, false);
      } else {
        assert.equal(ok, true);
        assert.equal(out[0], full.pixel[0]);
        assert.equal(out[1], full.pixel[1]);
      }
    }
  });
});
