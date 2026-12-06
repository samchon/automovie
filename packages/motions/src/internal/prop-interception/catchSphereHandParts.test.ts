import type { AutoMovieHumanoidBone } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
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
