import type { IAutoMovieVector3 } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { ISupportContactPlaced } from "./ISupportContactPlaced";
import { observedPoint } from "./observedPoint";

describe("observedPoint", () => {
  // The placed contact only passes through to the placer.
  const contact = {} as ISupportContactPlaced;

  test("copies the placed point into a plain point", () => {
    const placed = { x: 1, y: 2, z: 3, extra: true } as IAutoMovieVector3;
    const point = observedPoint((given) => {
      assert.equal(given, contact);
      return placed;
    }, contact);
    assert.deepEqual(point, { x: 1, y: 2, z: 3 });
    assert.notEqual(point, placed);
  });

  test("observes no point where the contact is not placed", () => {
    assert.equal(observedPoint(() => null, contact), null);
  });
});
