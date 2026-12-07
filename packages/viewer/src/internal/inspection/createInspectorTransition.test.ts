import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { AutoMovieRenderTransitionDisplays } from "@automovie/render";

import { createInspectorTransition } from "./createInspectorTransition";

describe("createInspectorTransition", (): void => {
  test("holds no layer, shows nothing and composites nothing", (): void => {
    const transition = createInspectorTransition();
    assert.ok(transition.displays instanceof AutoMovieRenderTransitionDisplays);
    assert.equal(transition.composition, null);
    assert.equal(transition.shown, null);
    assert.equal(transition.compositor, null);
    assert.equal(transition.disposed, false);
  });

  test("gives each call its own display registry", (): void => {
    assert.notEqual(
      createInspectorTransition().displays,
      createInspectorTransition().displays,
    );
  });
});
