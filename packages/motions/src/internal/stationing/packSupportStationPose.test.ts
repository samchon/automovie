import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieMotionHumanPosture,
  IAutoMoviePose,
} from "@automovie/interface";

import { packSupportStationPose } from "./packSupportStationPose";

describe("packSupportStationPose", () => {
  test("packs root, trunk angles, and each bone's angles in skeleton order, defaulting omitted bones to zero", () => {
    const posture: IAutoMovieMotionHumanPosture = {
      root: { x: 1, y: 2, z: 3 },
      yaw: 10,
      pitch: 20,
      roll: 30,
      joints: {},
      limbs: {},
    };
    const pose: IAutoMoviePose = {
      skeleton: "human",
      root: null,
      // Intentionally out of skeleton order and missing "chest".
      joints: [
        { bone: "head", flexion: 7, abduction: 8, twist: 9 },
        { bone: "spine", flexion: 4, abduction: 5, twist: 6 },
      ],
    };
    assert.deepEqual(packSupportStationPose(["spine", "chest", "head"], posture, pose), [
      1, 2, 3,
      10, 20, 30,
      4, 5, 6,
      0, 0, 0,
      7, 8, 9,
    ]);
  });
});
