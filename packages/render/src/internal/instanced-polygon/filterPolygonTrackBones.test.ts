import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { AutoMovieHumanoidBone } from "@automovie/interface";

import type { IPolygonTrackDetailThresholds } from "./IPolygonTrackDetailThresholds";
import { filterPolygonTrackBones } from "./filterPolygonTrackBones";

const ALL_BODY_BONES: readonly AutoMovieHumanoidBone[] = [
  "hips", "spine", "chest", "upperChest",
  "neck", "head", "leftEye", "rightEye", "jaw",
  "leftShoulder", "leftUpperArm", "leftLowerArm", "leftHand",
  "rightShoulder", "rightUpperArm", "rightLowerArm", "rightHand",
  "leftUpperLeg", "leftLowerLeg", "leftFoot",
  "rightUpperLeg", "rightLowerLeg", "rightFoot",
];

describe("filterPolygonTrackBones", (): void => {
  test("keeps body order when removing digits and decimates only distant playback", (): void => {
    const digits: AutoMovieHumanoidBone[] = [];
    for (const side of ["left", "right"] as const) {
      digits.push(`${side}Toes`, `${side}ThumbMetacarpal`, `${side}ThumbProximal`, `${side}ThumbDistal`);
      for (const finger of ["Index", "Middle", "Ring", "Little"] as const)
        for (const segment of ["Proximal", "Intermediate", "Distal"] as const)
          digits.push(`${side}${finger}${segment}`);
    }
    const bones: AutoMovieHumanoidBone[] = [...digits, ...ALL_BODY_BONES];
    const thresholds: IPolygonTrackDetailThresholds = { fullPixels: 80, bodyPixels: 40, distantRateDivisor: 5 };
    assert.deepEqual(filterPolygonTrackBones(bones, "distant"), { bones: ALL_BODY_BONES, rateDivisor: 2 });
    assert.deepEqual(filterPolygonTrackBones(bones, "body", thresholds), { bones: ALL_BODY_BONES, rateDivisor: 1 });
    assert.deepEqual(filterPolygonTrackBones(bones, "distant", thresholds), { bones: ALL_BODY_BONES, rateDivisor: 5 });
    assert.deepEqual(filterPolygonTrackBones(bones, "full", thresholds), { bones: [...digits, ...ALL_BODY_BONES], rateDivisor: 1 });
  });
});
