import type { AutoMovieHumanoidBone } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { catchSphereHandParts } from "./catchSphereHandParts";

test("selects only the modeled palm and digits of the catching side", () => {
  const colliderBones: readonly AutoMovieHumanoidBone[] = [
    "leftIndexProximal",
    "rightThumbDistal",
    "leftLowerArm",
    "leftHand",
    "rightHand",
    "leftLittleDistal",
  ];
  assert.deepEqual(catchSphereHandParts(colliderBones, "left"), [
    "leftIndexProximal",
    "leftHand",
    "leftLittleDistal",
  ]);
  assert.deepEqual(catchSphereHandParts(colliderBones, "right"), [
    "rightThumbDistal",
    "rightHand",
  ]);
  assert.deepEqual(catchSphereHandParts(["leftLowerArm"], "left"), []);
});
