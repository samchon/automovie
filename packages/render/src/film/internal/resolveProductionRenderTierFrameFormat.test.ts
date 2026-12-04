import type { IAutoMovieProductionDesign } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { resolveProductionRenderTierFrameFormat } from "./resolveProductionRenderTierFrameFormat";

describe("render tier frame format", () => {
  type Format = IAutoMovieProductionDesign["frameFormat"];
  const source: Format = {
    width: 1920,
    height: 1080,
    fps: 24,
    frameRate: { numerator: 24, denominator: 1 },
    colorSpace: "srgb",
    crop: { left: 0, top: 0.1, right: 1, bottom: 0.9 },
  };

  test("copies a final format unchanged", () => {
    const final: Format = resolveProductionRenderTierFrameFormat(source, {
      kind: "final", resolutionScale: 1, frameStep: 1,
    });
    assert.deepEqual(final, source);
    assert.notStrictEqual(final, source);
  });

  test("scales proxy dimensions and rate while preserving color space and crop", () => {
    const expected: Format = {
      ...source, width: 960, height: 540, fps: 12,
      frameRate: { numerator: 12, denominator: 1 },
    };
    assert.deepEqual(
      resolveProductionRenderTierFrameFormat(source, { kind: "proxy", resolutionScale: 0.5, frameStep: 2 }),
      expected,
    );
  });

  test("floors very small proxy dimensions at two pixels", () => {
    const proxy: Format = resolveProductionRenderTierFrameFormat(source, {
      kind: "proxy", resolutionScale: 0.001, frameStep: 1,
    });
    assert.equal(proxy.width, 2);
    assert.equal(proxy.height, 2);
    assert.equal(proxy.fps, 24);
  });
});
