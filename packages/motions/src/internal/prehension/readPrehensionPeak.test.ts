import type { IAutoMovieRandom } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { readPrehensionPeak } from "./readPrehensionPeak";

/** A stream whose first float is the given share, the others failing. */
function drawing(share: number): IAutoMovieRandom {
  const fail = (): never => {
    throw new Error("only float(0) is drawn");
  };
  return {
    float: (index: number): number => (index === 0 ? share : fail()),
    uint32: fail,
    stream: fail,
  } as unknown as IAutoMovieRandom;
}

describe("readPrehensionPeak", () => {
  test("places the aperture peak in Jeannerod's 60 to 70 % band", () => {
    assert.equal(readPrehensionPeak(drawing(0)), 0.6);
    assert.ok(Math.abs(readPrehensionPeak(drawing(0.5)) - 0.65) < 1e-15);
    // The band is linear in the draw: a 0.9 draw lands at 69 %.
    assert.ok(Math.abs(readPrehensionPeak(drawing(0.9)) - 0.69) < 1e-15);
  });
});
