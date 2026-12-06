import { isBlack } from "./isBlack";
import { paired } from "./paired";

import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";

function score(f: number, g: number, sign: number, pitches: readonly number[]): number {
  return paired(f, g, 0, sign, pitches, pitches.map(isBlack));
}

test("refuses one finger on consecutive notes and an impractical span", () => {
  assert.equal(score(2, 2, 1, [60, 62]), Infinity);
  // 1-2 spans at most 10 semitones.
  assert.equal(score(1, 2, 1, [60, 71]), Infinity);
});

test("adds three-to-four and four-on-black (rules 8 and 9)", () => {
  // E-F on 3-4: inside every span, rule 8 alone.
  assert.equal(score(3, 4, 1, [64, 65]), 1);
  // E-F#: three on white, four on black adds rule 9.
  assert.equal(score(3, 4, 1, [64, 66]), 2);
  // F#-E on 4-3 keeps rule 9 in either order but not rule 8.
  assert.equal(score(4, 3, 1, [66, 64]), 1);
});

test("adds one for thumb passing between keys of one colour (rule 12)", () => {
  // 2 then 1 up a tone: 2-1 MaxRel -1, so 3 large-span points with the thumb,
  // plus the passing point.
  assert.equal(score(2, 1, 1, [60, 62]), 4);
});

test("mirrors the left hand onto the right by the interval's sign", () => {
  for (const [f, g] of [[1, 2], [2, 1], [3, 4], [1, 3]] as const)
    assert.equal(score(f, g, -1, [62, 60]), score(f, g, 1, [60, 62]), `${f}-${g}`);
});
