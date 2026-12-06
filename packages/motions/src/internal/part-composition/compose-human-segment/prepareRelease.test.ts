import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { FADE } from "../../action-placement/human-segment-clock/FADE";
import type { IReleased } from "./IReleased";
import { prepareFadeOut } from "./prepareFadeOut";
import { prepareRelease } from "./prepareRelease";

test("prepareRelease", async (t) => {
  const fadeOut = prepareFadeOut();
  const ending: IReleased = { index: 1, entryTime: 1, end: 2, channels: ["leftArm"] };

  await t.test("keeps full weight until the last fade before its end", () => {
    const release = prepareRelease([ending], ending);
    assert.deepEqual(release.weight(2 - FADE, undefined), { weight: 1, retains: false });
    assert.deepEqual(release.weight(1.875, undefined), {
      weight: fadeOut(0.125, FADE),
      retains: false,
    });
  });

  await t.test("hands its channels on at full weight to the entry at its end", () => {
    const release = prepareRelease([ending], ending);
    assert.deepEqual(release.weight(1.875, 2), { weight: 1, retains: false });
  });

  await t.test("never fades where the next overlay of its chain claims all it claims", () => {
    const next: IReleased = { index: 2, entryTime: 2, end: 3, channels: ["leftArm", "head"] };
    const release = prepareRelease([ending, next], ending);
    assert.deepEqual(release.weight(1.875, undefined), { weight: 1, retains: false });
    assert.equal(release.retains("leftLowerArm"), true);
    assert.equal(release.retains("rightLowerArm"), false);
  });

  await t.test("fades while the next overlay keeps the joints it claims", () => {
    const both: IReleased = { index: 1, entryTime: 1, end: 2, channels: ["leftArm", "rightArm"] };
    const next: IReleased = { index: 2, entryTime: 2, end: 3, channels: ["leftArm"] };
    const release = prepareRelease([both, next], both);
    assert.deepEqual(release.weight(1.875, undefined), {
      weight: fadeOut(0.125, FADE),
      retains: true,
    });
    assert.equal(release.retains("leftHand"), true);
    assert.equal(release.retains("rightHand"), false);
  });

  await t.test("keeps no channel for an overlay that ends apart from the next or never plays", () => {
    const apart: IReleased = { index: 2, entryTime: 2.5, end: 3, channels: ["leftArm"] };
    const unplayed: IReleased = { index: 3, entryTime: 2, end: 2, channels: ["leftArm"] };
    const release = prepareRelease([ending, apart, unplayed], ending);
    assert.equal(release.retains("leftLowerArm"), false);
    assert.deepEqual(release.weight(1.875, undefined), {
      weight: fadeOut(0.125, FADE),
      retains: false,
    });
  });

  await t.test("starts a short overlay's inherited channel at full weight", () => {
    const short: IReleased = { index: 1, entryTime: 1, end: 1.125, channels: ["leftArm"] };
    const release = prepareRelease([short], short);
    assert.equal(release.handoff(1.0625, 0.5), fadeOut(0.0625, 0.125));
    assert.equal(release.handoff(1.0625, 1), 1);
    assert.equal(prepareRelease([ending], ending).handoff(1.875, 0.5), 0.5);
  });
});
