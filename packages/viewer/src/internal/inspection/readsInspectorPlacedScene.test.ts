import assert from "node:assert/strict";
import { test } from "vitest";
import type { IAutoMovieInspectionDiagnostics } from "@automovie/interface";

import { readsInspectorPlacedScene } from "./readsInspectorPlacedScene";

test("needs placed scene state when a before-draw or inspection port uses it", (): void => {
  assert.equal(readsInspectorPlacedScene({}), false);
  assert.equal(
    readsInspectorPlacedScene({ beforeDraw: (): void => {} }),
    true,
  );
  assert.equal(
    readsInspectorPlacedScene({
      inspectPlaced: (): IAutoMovieInspectionDiagnostics => ({
        scope: "s",
        time: { filmTime: 0 },
        findings: [],
        coverage: [],
      }),
    }),
    true,
  );
});
