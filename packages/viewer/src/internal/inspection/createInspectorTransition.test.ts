import { AutoMovieRenderTransitionDisplays } from "@automovie/render";

import { assert, describe, test } from "../../../../../test/src/support/unit";
import type { IInspectorTransition } from "./IInspectorTransition";
import { createInspectorTransition } from "./createInspectorTransition";
import { disposeInspectorTransition } from "./disposeInspectorTransition";

describe("createInspectorTransition", (): void => {
  test("starts with its own displays, composing and showing nothing", (): void => {
    const first: IInspectorTransition = createInspectorTransition();
    const second: IInspectorTransition = createInspectorTransition();
    try {
      assert.ok(first.displays instanceof AutoMovieRenderTransitionDisplays);
      assert.notEqual(first.displays, second.displays);
      assert.equal(first.displays.overlay.children.length, 0);
      assert.equal(first.composition, null);
      assert.equal(first.shown, null);
      assert.equal(first.compositor, null);
      assert.equal(first.disposed, false);
    } finally {
      disposeInspectorTransition(first);
      disposeInspectorTransition(second);
    }
  });
});
