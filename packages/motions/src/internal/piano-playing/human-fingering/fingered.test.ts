import { fingered } from "./fingered";

import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";

test("fingers an empty fragment at no cost", () => {
  assert.deepEqual(fingered("right", []), { fingers: [], cost: 0 });
});

test("puts a single note on the cheapest, smallest finger", () => {
  // A white key costs nothing on 1-3; the thumb on a lone black key costs 1.
  assert.deepEqual(fingered("right", [60]), { fingers: [1], cost: 0 });
  assert.deepEqual(fingered("right", [61]), { fingers: [2], cost: 0 });
});

test("takes the least-cost pair and keeps the smaller fingers on a tie", () => {
  // C-D: 1-2 and 2-3 both cost nothing; 1-3 costs one small-span point.
  assert.deepEqual(fingered("right", [60, 62]), { fingers: [1, 2], cost: 0 });
});

test("fingers the left hand as the mirrored right hand", () => {
  assert.deepEqual(fingered("left", [62, 60]), fingered("right", [60, 62]));
});

test("refuses a leap no finger pair can span", () => {
  // MaxPrac peaks at 15 semitones, between the thumb and the fifth finger.
  assert.equal(fingered("right", [60, 80]), null);
  assert.notEqual(fingered("right", [60, 75]), null);
});
