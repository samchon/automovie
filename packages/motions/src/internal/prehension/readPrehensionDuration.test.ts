import { motionActionContext } from "../../../../../test/src/support/motions/motionActionContext";
import { assert, describe, test } from "../../../../../test/src/support/unit";
import { readPrehensionDuration } from "./readPrehensionDuration";

describe("readPrehensionDuration", () => {
  test("replays deterministically by seed and scales reach-to-grasp time with travel distance and McIntosh grip width", () => {
    const elite = motionActionContext.skill(1, "prehension-seed");
    const stream = () => motionActionContext.random("prehension-seed", "ann", "pickUp", 1)("time");

    // Identical stream draw isolates the underlying McIntosh et al. (2018) duration law.
    const nearTouch: number = readPrehensionDuration(elite, stream(), 0.2, 0);
    const replay: number = readPrehensionDuration(elite, stream(), 0.2, 0);
    const farTouch: number = readPrehensionDuration(elite, stream(), 0.6, 0);
    const farWideGrip: number = readPrehensionDuration(elite, stream(), 0.6, 0.1);

    assert.ok(nearTouch > 0);
    assert.equal(nearTouch, replay);
    assert.ok(farTouch > nearTouch);
    // Wider grasp aperture adds +0.65 s/m * width before multiplicative skill jitter.
    assert.ok(farWideGrip > farTouch);
  });
});
