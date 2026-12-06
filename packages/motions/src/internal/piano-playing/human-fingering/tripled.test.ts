import { tripled } from "./tripled";

import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";

test("adds three-four-five for three distinct outer fingers (rule 7)", () => {
  // 3-5 spans E to G within MaxComf 5: no position change.
  assert.equal(tripled(3, 4, 5, 0, 1, [64, 65, 67]), 1);
});

test("counts a half position change and its size (rules 4 and 5)", () => {
  // 1 to 1 spans no comfortable interval: half change 1, size 4 - 0.
  assert.equal(tripled(1, 2, 1, 0, 1, [60, 62, 64]), 5);
});

test("counts a full change when the thumb pivots past the practical span", () => {
  // 2 to 2 over a thumb on the middle note, a rising octave and a tone:
  // full change 2, size 12 - 0.
  assert.equal(tripled(2, 1, 2, 0, 1, [60, 62, 72]), 14);
});

test("counts a half change of zero size for new fingers on a repeated note", () => {
  assert.equal(tripled(1, 2, 3, 0, 1, [60, 62, 60]), 1);
  assert.equal(tripled(1, 2, 1, 0, 1, [60, 62, 60]), 0);
});
