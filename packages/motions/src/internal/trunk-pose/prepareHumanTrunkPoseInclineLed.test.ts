import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { nclose } from "../../../../../tooling/test-runner/src/support/numeric/nclose";
import { HUMAN_TRUNK_POSE_RHYTHM } from "../compose/HUMAN_TRUNK_POSE_RHYTHM";
import { prepareHumanTrunkPoseIncline } from "./prepareHumanTrunkPoseIncline";
import { prepareHumanTrunkPoseInclineLed } from "./prepareHumanTrunkPoseInclineLed";

const led = prepareHumanTrunkPoseInclineLed();
const flexion = (joints: Record<string, readonly [number, number, number] | undefined>): number =>
  (joints.spine?.[0] ?? 0) + (joints.chest?.[0] ?? 0);

test("leads with the pelvis's rhythm share scaled by its ratio, and gives the spine the rest by its own", () => {
  const result = led({}, 50, 0.5, 1, 90);
  const pelvis: number = HUMAN_TRUNK_POSE_RHYTHM.pelvis * 50 * 0.5;
  assert.ok(nclose(result.pitch, pelvis, 1e-12));
  assert.ok(nclose(flexion(result.joints), 50 - HUMAN_TRUNK_POSE_RHYTHM.pelvis * 50, 1e-9));
});

test("passes what the pelvis limit cuts on to the spine", () => {
  const result = led({}, 50, 1, 1, 10);
  assert.equal(result.pitch, 10);
  assert.ok(nclose(flexion(result.joints), 40, 1e-9));
});

test("extends through the plain incline, scaled by the spine ratio", () => {
  assert.deepEqual(led({}, -20, 1, 0.5, 90), prepareHumanTrunkPoseIncline()({}, -10, 90));
});
