import { AutoMovieGeometryMath } from "@automovie/geometry";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { compareDeliveryTimestamps } from "./compareDeliveryTimestamps";

describe("compareDeliveryTimestamps", (): void => {
  test("finds equal instants on different clocks equal", (): void => {
    assert.equal(
      compareDeliveryTimestamps(
        { ticks: 1, timeBase: [1, 2] },
        { ticks: 2, timeBase: [1, 4] },
      ),
      0,
    );
  });

  test("orders a 1001/30000 s frame after a 1/30 s frame", (): void => {
    assert.equal(
      compareDeliveryTimestamps(
        { ticks: 1, timeBase: [1001, 30_000] },
        { ticks: 1, timeBase: [1, 30] },
      ),
      1,
    );
    assert.equal(
      compareDeliveryTimestamps(
        { ticks: 1, timeBase: [1, 30] },
        { ticks: 1, timeBase: [1001, 30_000] },
      ),
      -1,
    );
  });

  test("tells apart instants two ticks apart beyond double precision", (): void => {
    assert.equal(
      compareDeliveryTimestamps(
        { ticks: AutoMovieGeometryMath.pow(2, 53), timeBase: [1, 3] },
        { ticks: AutoMovieGeometryMath.pow(2, 53) + 2, timeBase: [1, 3] },
      ),
      -1,
    );
  });
});
