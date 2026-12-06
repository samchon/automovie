import { onBlack } from "./onBlack";

import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";

test("charges the thumb on black one point plus two per white neighbour (rule 10)", () => {
  assert.equal(onBlack(1, 1, [false, true, false]), 5);
  assert.equal(onBlack(1, 0, [true, false]), 3);
  assert.equal(onBlack(1, 1, [true, true, true]), 1);
  assert.equal(onBlack(1, 0, [true]), 1);
});

test("charges the fifth finger on black two per white neighbour (rule 11)", () => {
  assert.equal(onBlack(5, 1, [false, true, false]), 4);
  assert.equal(onBlack(5, 1, [true, true, true]), 0);
});

test("charges nothing for a white key or a middle finger", () => {
  assert.equal(onBlack(1, 1, [true, false, true]), 0);
  for (const finger of [2, 3, 4])
    assert.equal(onBlack(finger, 1, [false, true, false]), 0);
});
