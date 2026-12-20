import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieMotionHumanWeapon } from "../hand/AutoMovieMotionHumanWeapon";
import { AutoMovieMotionHumanCrossing } from "./AutoMovieMotionHumanCrossing";

test("the opposite foot takes weight before the free foot lands beyond the top", () => {
  for (const hand of ["left", "right"] as const) {
    const { operation, clock } = AutoMovieMotionHumanCrossing.prepareVault({
      over: { prop: "bench", point: "surface" }, hand,
      palmDepth: 0.3, footDepth: 0.8, spread: 0.4, clearance: 1.4,
      landing: { trunk: { pitch: 0 } },
    });
    const step = hand === "left" ? "right" : "left";
    assert.deepEqual(operation.props.contacts.slice(2).map(({ effector, start, end }) =>
      [effector, start, end]), [
      [{ type: "hand", side: hand }, "palmBearing", "end"],
      [{ type: "foot", side: step }, "stepBearing", "throughLanded"],
      [{ type: "foot", side: hand }, "throughLanded", undefined],
      [{ type: "foot", side: step }, "end", undefined],
    ]);
    for (const { length } of clock.phases) {
      assert.ok(typeof length === "object" && length.type === "operation");
      assert.equal(length.operation, operation);
    }
  }
});

test("a defence reads and intercepts the same attack without assigning anticipation", () => {
  const against = { performer: "opponent", action: "jab" };
  const { phases } = AutoMovieMotionHumanWeapon.defend({
    against, movement: 0.2, recovery: 0.4,
  });
  assert.deepEqual(phases[0]?.length, { type: "reaction", against, movement: 0.2 });
  assert.deepEqual(phases[2]?.length, { type: "until", against });
});
