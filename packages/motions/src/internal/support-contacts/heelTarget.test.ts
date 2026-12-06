import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IFoot } from "./IFoot";
import { heelTarget } from "./heelTarget";

test("aims the foot's socket at the heel raised by the rise, on all three axes", () => {
  const foot = { socket: { bone: "leftFoot", point: { x: 0, y: -0.07, z: -0.05 } } } as unknown as IFoot;
  assert.deepEqual(heelTarget(foot, { x: 0.1, y: 0.02, z: 0.3 }, 0.05), {
    bone: "leftFoot",
    point: foot.socket.point,
    goal: { x: 0.1, y: 0.07, z: 0.3 },
    axes: ["x", "y", "z"],
  });
});
