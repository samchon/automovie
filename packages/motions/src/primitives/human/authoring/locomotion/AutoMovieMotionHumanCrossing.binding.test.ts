import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieMotionHumanWeapon } from "../hand/AutoMovieMotionHumanWeapon";
import { AutoMovieMotionHumanCrossing } from "./AutoMovieMotionHumanCrossing";

test("the opposite foot takes weight before the free foot lands beyond the top", () => {
  for (const hand of ["left", "right"] as const) {
    const { operation, clock } = AutoMovieMotionHumanCrossing.prepareVault({
      kind: "vault",
      over: { prop: "bench", point: "surface" }, hand,
      palmDepth: 1 / 4, footDepth: 3 / 4, spread: 1 / 2, clearance: 1,
      landing: { trunk: { pitch: 0 } },
    });
    const step = hand === "left" ? "right" : "left";
    const contacts = operation.props.contacts ?? [];
    assert.deepEqual(contacts.slice(2).map(({ effector, start, end }) =>
      [effector, start, end]), [
      [{ type: "hand", side: hand }, "palmBearing", "end"],
      [{ type: "foot", side: step }, "stepBearing", "throughLanded"],
      [{ type: "foot", side: hand }, "throughLanded", undefined],
      [{ type: "foot", side: step }, "end", undefined],
    ]);
    const [, , palm, shoe, landing] = contacts;
    for (const [target, share] of [[palm?.target, 1 / 4], [shoe?.target, 3 / 4]] as const) {
      assert.ok(target !== undefined && "type" in target && target.type === "proportional" && target.of.type === "surfacePatch");
      assert.deepEqual(target.of.placement, { type: "depth", from: { type: "root" }, share });
    }
    assert.ok(landing?.target !== undefined && "type" in landing.target && landing.target.type === "proportional");
    assert.deepEqual(landing.target.z?.shares, { footLength: 1 });
    assert.deepEqual(landing.target.x?.from, { type: "site", site: hand === "left" ? "soleLeft" : "soleRight" });
    for (const { length } of clock.phases) {
      assert.ok(typeof length === "object" && length.type === "operation");
      assert.equal(length.operation, operation);
    }
  }
});

test("a defence reads and intercepts the same attack without assigning anticipation", () => {
  const against = { performer: "opponent", action: "jab" };
  for (const movement of [0.15, 0.25]) {
    const { phases } = AutoMovieMotionHumanWeapon.defend({
      against, movement, hold: 0.3, recovery: 0.4,
    });
    assert.deepEqual(phases[0]?.length, { type: "reaction", against, movement });
    assert.equal(phases[1]?.length, movement);
    assert.deepEqual(phases[2]?.length, { type: "until", against });
    assert.deepEqual(phases.slice(3).map(({ name, length }) => [name, length]), [
      ["contact", 0.3], ["release", 0.4],
    ]);
  }
});
