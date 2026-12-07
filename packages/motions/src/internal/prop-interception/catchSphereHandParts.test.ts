import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { AutoMovieHumanoidBone } from "@automovie/interface";

import { catchSphereHandParts } from "./catchSphereHandParts";

/** Collider bones of both arms, interleaved. */
const BONES: readonly AutoMovieHumanoidBone[] = [
  "leftLowerArm",
  "rightHand",
  "leftHand",
  "leftThumbProximal",
  "rightIndexProximal",
  "leftLittleDistal",
  "chest",
];

describe("catchSphereHandParts", () => {
  test("keeps the side's palm and digits in their given order", () => {
    assert.deepEqual(catchSphereHandParts(BONES, "left"), [
      "leftHand",
      "leftThumbProximal",
      "leftLittleDistal",
    ]);
    assert.deepEqual(catchSphereHandParts(BONES, "right"), [
      "rightHand",
      "rightIndexProximal",
    ]);
  });
});
