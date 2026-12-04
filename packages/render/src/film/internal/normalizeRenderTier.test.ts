import type { IAutoMovieProductionRenderTier } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { normalizeRenderTier } from "./normalizeRenderTier";

describe("render tier normalization", () => {
  test("defaults to exact final and copies a valid proxy", () => {
    const final: IAutoMovieProductionRenderTier = { kind: "final", resolutionScale: 1, frameStep: 1 };
    assert.deepEqual(normalizeRenderTier(undefined), final);
    const proxy: IAutoMovieProductionRenderTier = { kind: "proxy", resolutionScale: 0.5, frameStep: 2 };
    const normalized: IAutoMovieProductionRenderTier = normalizeRenderTier(proxy);
    assert.deepEqual(normalized, proxy);
    assert.notStrictEqual(normalized, proxy);
  });

  test("refuses a reduced final, an unreduced proxy and proxies outside the limits", () => {
    type Tier = IAutoMovieProductionRenderTier;
    const cases: readonly [Tier["kind"], number, number][] = [
      ["final", 0.5, 1], ["final", 1, 2], ["proxy", 1, 1],
      ["proxy", 1.5, 1], ["proxy", 0, 1], ["proxy", 0.5, 17],
    ];
    for (const [kind, resolutionScale, frameStep] of cases)
      assert.throws(
        () => normalizeRenderTier({ kind, resolutionScale, frameStep }),
        /Render tier must be exact final .* or a bounded cheaper proxy/u,
      );
  });
});
