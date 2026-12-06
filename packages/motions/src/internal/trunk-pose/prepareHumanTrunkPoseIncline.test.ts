import { nclose } from "../../../../../tooling/test-runner/src/support/numeric/nclose";
import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareHumanTrunkPoseIncline } from "./prepareHumanTrunkPoseIncline";

const incline = prepareHumanTrunkPoseIncline();

test("gives the pelvis its rhythm share and splits the rest lumbar to thoracic 28 to 8", () => {
  // Esola et al. (1996): pelvis 0.64; lumbar 0.28 and thorax 0.08 of the rest.
  const result = incline({ chest: [1, 2, 3] }, 50);
  assert.ok(nclose(result.pitch, 32, 1e-12));
  assert.ok(nclose(result.joints.spine![0], (18 * 28) / 36, 1e-12));
  assert.ok(nclose(result.joints.chest![0], 1 + (18 * 8) / 36, 1e-12));
  assert.deepEqual(result.joints.chest!.slice(1), [2, 3]);
});

test("moves the pelvis's excess past its limit into the spine", () => {
  const result = incline({}, 50, 10);
  assert.equal(result.pitch, 10);
  assert.ok(nclose(result.joints.spine![0] + result.joints.chest![0], 40, 1e-12));
});

test("returns a backward or zero inclination as the pitch with the joints untouched", () => {
  const joints = { spine: [1, 0, 0] as const };
  for (const inclination of [0, -15]) {
    const result = incline(joints, inclination);
    assert.equal(result.pitch, inclination);
    assert.equal(result.joints, joints);
  }
});
