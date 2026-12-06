import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { humanShapeBlendBones } from "./humanShapeBlendBones";

test("lists every bone either posture turns, once, the first's first", () => {
  assert.deepEqual(
    humanShapeBlendBones(
      { leftLowerLeg: [10, 0, 0], spine: [5, 0, 0] },
      { spine: [0, 0, 0], rightUpperArm: [0, 20, 0] },
    ),
    ["leftLowerLeg", "spine", "rightUpperArm"],
  );
  assert.deepEqual(humanShapeBlendBones({}, {}), []);
});
