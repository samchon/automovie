import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMoviePlaybackLayer } from "@automovie/interface";

import { isInspectorTransitionByShot } from "./isInspectorTransitionByShot";

describe("isInspectorTransitionByShot", (): void => {
  const layer: IAutoMoviePlaybackLayer = {
    entry: 0,
    shot: "shot:a",
    time: 2.25,
    weight: 0.75,
    live: false,
  };

  test("is true only for a shown layer off the film clock", (): void => {
    assert.equal(isInspectorTransitionByShot({ shown: null }), false);
    assert.equal(isInspectorTransitionByShot({ shown: layer }), true);
    assert.equal(
      isInspectorTransitionByShot({ shown: { ...layer, live: true } }),
      false,
    );
  });
});
