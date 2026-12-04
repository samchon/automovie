import { AutoMovieRenderTransitionDisplays } from "@automovie/render";

import { assert, describe, test } from "../../../../tooling/test-runner/src/support/unit";

describe("straight-alpha transition pixels", () => {
  test("blends RGB for two opaque pixels and preserves RGB against transparency", () => {
    assert.deepEqual(
      AutoMovieRenderTransitionDisplays.mixStraightAlpha([255, 0, 0, 255], [0, 0, 255, 255], 0.5),
      [128, 0, 128, 255],
    );
    assert.deepEqual(
      AutoMovieRenderTransitionDisplays.mixStraightAlpha([255, 255, 255, 255], [0, 0, 0, 0], 0.5),
      [255, 255, 255, 128],
    );
  });

  test("fades alpha while preserving the outgoing RGB without an incoming pixel", () => {
    assert.deepEqual(
      AutoMovieRenderTransitionDisplays.mixStraightAlpha([40, 80, 120, 200], null, 0.75),
      [40, 80, 120, 50],
    );
  });

  test("refuses a weight above one", () => {
    assert.throws(
      () => AutoMovieRenderTransitionDisplays.mixStraightAlpha([0, 0, 0, 255], null, 1.5),
      /outside 0 to 1/u,
    );
  });
});
