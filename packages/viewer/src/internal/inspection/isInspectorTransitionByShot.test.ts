import type { IAutoMoviePlaybackLayer } from "@automovie/interface";

import { assert, describe, test } from "../../../../../test/src/support/unit";
import { createInspectorTransition } from "./createInspectorTransition";
import { disposeInspectorTransition } from "./disposeInspectorTransition";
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
    const transition = createInspectorTransition();
    try {
      assert.equal(isInspectorTransitionByShot(transition), false);
      transition.shown = layer;
      assert.equal(isInspectorTransitionByShot(transition), true);
      transition.shown = { ...layer, live: true };
      assert.equal(isInspectorTransitionByShot(transition), false);
    } finally {
      disposeInspectorTransition(transition);
    }
  });
});
