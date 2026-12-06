import type { IAutoMovieInspectionDiagnostics } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit.ts";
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
