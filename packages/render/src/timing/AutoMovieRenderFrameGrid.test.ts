import { AutoMovieRenderFrameGrid } from "@automovie/render";

import { assert, describe, test } from "../../../../tooling/test-runner/src/support/unit";

describe("frame grid", () => {
  test("includes the endpoint of both whole and partial frames", () => {
    assert.equal(AutoMovieRenderFrameGrid.last(2, 24), 48);
    assert.equal(AutoMovieRenderFrameGrid.last(0.1, 24), 3);
  });

  test("samples the nominal frame time and clamps past the end", () => {
    assert.equal(AutoMovieRenderFrameGrid.time(1, 0.1, 24), 1 / 24);
    assert.equal(AutoMovieRenderFrameGrid.time(5, 0.1, 24), 0.1);
  });

  test("selects the nearest regular frame until the endpoint is reached", () => {
    const cases: readonly [number, number][] = [
      [0.05, 1],
      [0.09, 2],
      [0.1, 3],
      [5, 3],
    ];
    for (const [seconds, frame] of cases)
      assert.equal(AutoMovieRenderFrameGrid.nearest(seconds, 0.1, 24, 3), frame);
  });
});
