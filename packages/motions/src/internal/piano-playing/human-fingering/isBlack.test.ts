import { isBlack } from "./isBlack";

import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";

test("marks C#, D#, F#, G# and A# black in every octave", () => {
  const black: readonly number[] = [61, 63, 66, 68, 70, 1, 13, 106];
  const white: readonly number[] = [60, 62, 64, 65, 67, 69, 71, 0, 108];
  for (const pitch of black) assert.equal(isBlack(pitch), true, `${pitch}`);
  for (const pitch of white) assert.equal(isBlack(pitch), false, `${pitch}`);
});

test("reads a negative note number by its pitch class", () => {
  // -1 is B and -2 is A#, one octave below C 0.
  assert.equal(isBlack(-1), false);
  assert.equal(isBlack(-2), true);
});
