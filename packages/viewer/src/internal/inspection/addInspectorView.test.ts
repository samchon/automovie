import assert from "node:assert/strict";
import { test } from "vitest";

import type { IAutoMovieViewerInspectorScene } from "../../inspector/IAutoMovieViewerInspectorScene";
import { addInspectorView } from "./addInspectorView";

test("adds the first view that is not drawn yet, never a camera by coordinates", (): void => {
  const options: readonly IAutoMovieViewerInspectorScene.IViewOption[] = [
    { kind: "film" },
    { kind: "scene", name: "track" },
    { kind: "viewpoint", name: "front" },
    { kind: "fixed" },
  ];
  const fit = { orthographic: false, follow: false, focus: null };
  assert.equal(addInspectorView(options, ["front"], fit), "film");
  assert.equal(addInspectorView(options, ["film"], fit), "track");
  assert.equal(addInspectorView(options, ["film", "track"], fit), "front");
  assert.equal(addInspectorView(options, ["film", "track", "front"], fit), null);
});
