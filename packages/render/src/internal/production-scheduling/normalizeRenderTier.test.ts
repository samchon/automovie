import type { IAutoMovieProductionRenderTier } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { normalizeRenderTier } from "./normalizeRenderTier";

describe("normalizeRenderTier", (): void => {
  test("defaults to the final tier at scale 1 and step 1", (): void => {
    assert.deepEqual(normalizeRenderTier(undefined), { kind: "final", resolutionScale: 1, frameStep: 1 });
  });

  test("returns a copy of an admitted tier, never the caller's object", (): void => {
    for (const tier of [
      { kind: "final", resolutionScale: 1, frameStep: 1 },
      { kind: "proxy", resolutionScale: 0.5, frameStep: 1 },
      { kind: "proxy", resolutionScale: 1, frameStep: 16 },
      { kind: "proxy", resolutionScale: Number.MIN_VALUE, frameStep: 2 },
    ] satisfies IAutoMovieProductionRenderTier[]) {
      const normalized: IAutoMovieProductionRenderTier = normalizeRenderTier(tier);
      assert.deepEqual(normalized, tier);
      assert.notEqual(normalized, tier);
    }
  });

  test("refuses a scale outside (0, 1], a step outside the integers 1..16, a reduced final and an unreduced proxy", (): void => {
    for (const tier of [
      { kind: "proxy", resolutionScale: 0, frameStep: 2 },
      { kind: "proxy", resolutionScale: 1.01, frameStep: 2 },
      { kind: "proxy", resolutionScale: 0.5, frameStep: 0 },
      { kind: "proxy", resolutionScale: 0.5, frameStep: 17 },
      { kind: "proxy", resolutionScale: 0.5, frameStep: 1.5 },
      { kind: "final", resolutionScale: 0.5, frameStep: 1 },
      { kind: "final", resolutionScale: 1, frameStep: 2 },
      { kind: "proxy", resolutionScale: 1, frameStep: 1 },
    ] satisfies IAutoMovieProductionRenderTier[])
      assert.throws(
        () => normalizeRenderTier(tier),
        /Render tier must be exact final \(scale 1, step 1\) or a bounded cheaper proxy/,
        JSON.stringify(tier),
      );
  });
});
