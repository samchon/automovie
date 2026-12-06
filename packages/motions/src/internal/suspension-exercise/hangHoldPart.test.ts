import { hangHoldPart } from "./hangHoldPart";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

test("maps each effector and side to its support part", () => {
  for (const side of ["left", "right"] as const) {
    assert.equal(hangHoldPart({ type: "hand", side }), `${side}Hand`);
    assert.equal(hangHoldPart({ type: "foot", side }), `${side}Foot`);
    assert.equal(hangHoldPart({ type: "knee", side }), `${side}Knee`);
  }
});

test("seats the pelvis", () => {
  assert.equal(hangHoldPart({ type: "pelvis" }), "seat");
});
