import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";

import { coversCell } from "./coversCell";

test("holds a window inside a curve's single cell, ends included", () => {
  assert.equal(coversCell([0, 2], { start: 0.5, end: 1.5 }), true);
  assert.equal(coversCell([0, 2], { start: 0, end: 2 }), true);
});

test("rejects a window past the cell and a curve of more than one cell", () => {
  assert.equal(coversCell([0, 2], { start: -0.1, end: 1 }), false);
  assert.equal(coversCell([0, 2], { start: 1, end: 2.1 }), false);
  assert.equal(coversCell([0, 1, 2], { start: 0.5, end: 0.75 }), false);
  assert.equal(coversCell([0], { start: 0, end: 0 }), false);
});
