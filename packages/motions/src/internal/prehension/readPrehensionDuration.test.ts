import { motionActionContext } from "../../../../../test/src/support/motions/motionActionContext";
import { assert, describe, test } from "../../../../../test/src/support/unit";
import { readPrehensionDuration } from "./readPrehensionDuration";

describe("readPrehensionDuration", () => {
  test("replays deterministically by seed and increases Fitts movement time for longer reach or narrower target width", () => {
    const elite = motionActionContext.skill(1, "prehension-seed");
    const stream = () => motionActionContext.random("prehension-seed", "ann", "pickUp", 1)("time");

    const nearWide: number = readPrehensionDuration(elite, stream(), 0.15, 0.08);
    const replay: number = readPrehensionDuration(elite, stream(), 0.15, 0.08);
    const farWide: number = readPrehensionDuration(elite, stream(), 0.55, 0.08);
    const farNarrow: number = readPrehensionDuration(elite, stream(), 0.55, 0.01);

    assert.ok(nearWide > 0);
    assert.equal(nearWide, replay);
    assert.ok(farWide > nearWide);
    assert.ok(farNarrow > farWide);
  });
});
