import { assert, describe, test } from "../../../../../../test/src/support/unit";
import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";
import { beatDuration } from "./beatDuration";

describe("beatDuration", () => {
  test("divides the beat count by the cadence", () => {
    assert.deepEqual([beatDuration(4, 2), beatDuration(3, 4)], [2, 0.75]);
  });

  test("refuses a count that is not a positive integer", () => {
    for (const beats of [0, 1.5])
      assert.throws(() => beatDuration(beats, 2), refuses("count"));
  });

  test("refuses a cadence that yields no positive duration", () => {
    for (const cadence of [0, -2])
      assert.throws(() => beatDuration(4, cadence), refuses("cadence"));
  });
});

/** Match a refusal of the given input axis. */
function refuses(axis: string): (error: unknown) => boolean {
  return (error: unknown): boolean =>
    error instanceof AutoMovieMotionHumanRefusal && error.axis === axis;
}
