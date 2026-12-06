import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { walkCadencePeriod } from "./walkCadencePeriod";

/** Rounding of one subtraction of film seconds, seconds. */
const ROUNDING: number = 1e-12;

describe("walkCadencePeriod", () => {
  test("reads 60 / 120 = 0.5 s from a regular 120 BPM track", () => {
    assert.ok(Math.abs(walkCadencePeriod([1, 1.5, 2, 2.5]) - 0.5) <= ROUNDING);
  });

  test("reads a single interval as the period", () => {
    assert.equal(walkCadencePeriod([0, 0.75]), 0.75);
  });

  test("keeps the regular period past one late beat, where the mean is 0.667 s", () => {
    assert.equal(walkCadencePeriod([0, 0.5, 1, 2]), 0.5);
  });

  test("reads the median 0.6 s of unequal intervals 0.7, 0.4, 0.5, 0.6 and 0.9 s", () => {
    assert.ok(
      Math.abs(walkCadencePeriod([0, 0.7, 1.1, 1.6, 2.2, 3.1]) - 0.6) <= ROUNDING,
    );
  });

  test("uses the upper middle interval when the track has an even count", () => {
    // Sorting 1, 4, 2, 3 puts 3 seconds above the midpoint of the list.
    assert.equal(walkCadencePeriod([0, 1, 5, 7, 10]), 3);
    // Sorted 0.4 and 0.6: the upper middle is 0.6.
    assert.ok(Math.abs(walkCadencePeriod([0, 0.4, 1]) - 0.6) <= ROUNDING);
  });
});
