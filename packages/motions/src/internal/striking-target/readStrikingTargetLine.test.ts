import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { readStrikingTargetLine } from "./readStrikingTargetLine";

test("points along the ground from the root to the target, ignoring height", () => {
  const line = readStrikingTargetLine({ x: 1, y: 0.9, z: 1 }, { x: 4, y: 1.7, z: 5 }, 0);
  assert.ok(Math.abs(line.x - 0.6) < 1e-12 && line.y === 0 && Math.abs(line.z - 0.8) < 1e-12);
});

test("falls back to the yaw's heading for a target straight above the root", () => {
  const line = readStrikingTargetLine({ x: 1, y: 0, z: 1 }, { x: 1, y: 2, z: 1 }, 90);
  assert.ok(Math.abs(line.x - 1) < 1e-12 && Math.abs(line.z) < 1e-12);
});
