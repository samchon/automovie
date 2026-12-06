import type { IAutoMovieProductionDesign } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { resolveProductionRenderTierFrameFormat } from "./resolveProductionRenderTierFrameFormat";

const SOURCE: IAutoMovieProductionDesign["frameFormat"] = {
  width: 1920,
  height: 1080,
  fps: 30_000 / 1_001,
  frameRate: { numerator: 30_000, denominator: 1_001 },
  colorSpace: "srgb",
  crop: { left: 0, top: 0.1, right: 1, bottom: 0.9 },
};

describe("resolveProductionRenderTierFrameFormat", (): void => {
  test("returns a copy of the source at the final tier", (): void => {
    const format: IAutoMovieProductionDesign["frameFormat"] = resolveProductionRenderTierFrameFormat(SOURCE, {
      kind: "final",
      resolutionScale: 1,
      frameStep: 1,
    });
    assert.deepEqual(format, SOURCE);
    assert.notEqual(format, SOURCE);
    assert.notEqual(format.crop, SOURCE.crop);
  });

  test("scales the raster down to even sides and divides the exact rate by the step", (): void => {
    const format: IAutoMovieProductionDesign["frameFormat"] = resolveProductionRenderTierFrameFormat(SOURCE, {
      kind: "proxy",
      resolutionScale: 0.3,
      frameStep: 2,
    });
    // 1920 x 0.3 = 576 and 1080 x 0.3 = 324 are already even; 30000/1001 / 2 reduces to 15000/1001.
    assert.deepEqual(format, {
      width: 576,
      height: 324,
      fps: 15_000 / 1_001,
      frameRate: { numerator: 15_000, denominator: 1_001 },
      colorSpace: "srgb",
      crop: SOURCE.crop,
    });
    assert.notEqual(format.crop, SOURCE.crop);
  });

  test("rounds an odd scaled side down to even and never below 2", (): void => {
    const odd: IAutoMovieProductionDesign["frameFormat"] = resolveProductionRenderTierFrameFormat(
      { width: 101, height: 75, fps: 24, colorSpace: "srgb" },
      { kind: "proxy", resolutionScale: 1, frameStep: 3 },
    );
    assert.deepEqual([odd.width, odd.height, odd.fps, odd.frameRate], [100, 74, 8, { numerator: 8, denominator: 1 }]);
    assert.equal("crop" in odd, false);
    const tiny: IAutoMovieProductionDesign["frameFormat"] = resolveProductionRenderTierFrameFormat(
      { width: 640, height: 360, fps: 24, colorSpace: "srgb" },
      { kind: "proxy", resolutionScale: 0.001, frameStep: 1 },
    );
    assert.deepEqual([tiny.width, tiny.height], [2, 2]);
  });
});
