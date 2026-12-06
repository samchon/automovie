import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { preparePrepareMountHangDrive } from "./preparePrepareMountHangDrive";

/** The minimum-jerk share, 10u^3 - 15u^4 + 6u^5 (Flash and Hogan 1985). */
function share(u: number): number {
  return u * u * u * (10 - 15 * u + 6 * u * u);
}

describe("preparePrepareMountHangDrive", () => {
  test("places its window on the action's share and names its articulation", () => {
    const drive = preparePrepareMountHangDrive("horse", "leftStirrupSwing", [1, 3], 4, [0, 20]);
    assert.equal(drive.prop, "horse");
    assert.equal(drive.articulation, "leftStirrupSwing");
    assert.equal(drive.start, 0.25);
    assert.equal(drive.end, 0.75);
  });

  test("moves between the travels on the minimum-jerk share and holds at both ends", () => {
    const drive = preparePrepareMountHangDrive("horse", "swing", [1, 3], 4, [5, 25]);
    assert.equal(drive.travel(0), 5);
    assert.equal(drive.travel(1), 5);
    assert.ok(Math.abs(drive.travel(1.5) - (5 + 20 * share(0.25))) <= 1e-12);
    assert.ok(Math.abs(drive.travel(2) - 15) <= 1e-12);
    assert.equal(drive.travel(3), 25);
    assert.equal(drive.travel(3.5), 25);
  });

  test("steps to the end travel over an empty or reversed window", () => {
    const empty = preparePrepareMountHangDrive("horse", "swing", [2, 2], 4, [5, 25]);
    assert.equal(empty.travel(0), 25);
    assert.equal(empty.end, 0.5);
    const reversed = preparePrepareMountHangDrive("horse", "swing", [3, 1], 4, [5, 25]);
    assert.equal(reversed.end, 0.75);
    assert.equal(reversed.travel(2), 25);
  });
});
