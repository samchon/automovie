import type { AutoMovieHumanoidBone } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";

import { catchSphereHandPart } from "./catchSphereHandPart";

describe("catchSphereHandPart", () => {
  test("keeps the catching side's hand and every digit bone", () => {
    for (const bone of [
      "leftHand",
      "leftThumbProximal",
      "leftIndexDistal",
      "leftMiddleIntermediate",
      "leftRingProximal",
      "leftLittleDistal",
    ] as const satisfies readonly AutoMovieHumanoidBone[])
      assert.equal(catchSphereHandPart(bone, "left"), true, bone);
  });

  test("drops the other side and the arm above the wrist", () => {
    for (const bone of ["rightHand", "rightIndexDistal", "leftLowerArm", "leftUpperArm", "leftShoulder"] as const satisfies readonly AutoMovieHumanoidBone[])
      assert.equal(catchSphereHandPart(bone, "left"), false, bone);
  });
});
