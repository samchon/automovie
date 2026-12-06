import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareFindPreparedJoint } from "./prepareFindPreparedJoint";

test("finds the bone's own joint in a pose", () => {
  const knee = { bone: "leftLowerLeg", flexion: 40, abduction: null, twist: 2 } as const;
  assert.equal(
    prepareFindPreparedJoint("leftLowerLeg")({
      skeleton: "humanoid",
      root: null,
      joints: [{ bone: "rightLowerLeg", flexion: 10, abduction: null, twist: 0 }, knee],
    }),
    knee,
  );
});

test("reads a bone the pose omits at rest", () => {
  assert.deepEqual(
    prepareFindPreparedJoint("leftLowerLeg")({ skeleton: "humanoid", root: null, joints: [] }),
    { bone: "leftLowerLeg", flexion: 0, abduction: 0, twist: 0 },
  );
});
