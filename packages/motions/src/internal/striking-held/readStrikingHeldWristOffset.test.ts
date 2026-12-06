import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { readStrikingHeldWristOffset } from "./readStrikingHeldWristOffset";

test("sets the wrist back from the tool's tip along its axis", () => {
  const tool = { tip: { x: 0.1, y: 0.2, z: 0.9 }, axis: { x: 0, y: 0, z: 1 } } as Parameters<
    typeof readStrikingHeldWristOffset
  >[0];
  const wrist = readStrikingHeldWristOffset(tool, 0.6);
  assert.ok(Math.abs(wrist.x - 0.1) < 1e-12 && Math.abs(wrist.y - 0.2) < 1e-12 && Math.abs(wrist.z - 0.3) < 1e-12);
});
