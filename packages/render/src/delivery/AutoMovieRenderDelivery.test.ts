import { AutoMovieRenderDelivery } from "@automovie/render";

import { assert, describe, test } from "../../../../test/src/support/unit";

describe("AutoMovieRenderDelivery", (): void => {
  test("audits content and resolves the PNG and video profiles through the package entry", (): void => {
    const second = { ticks: 1, timeBase: [1, 1] } as const;
    const audit = AutoMovieRenderDelivery.auditContent({
      source: { file: "film.mp4", sha256: "ad".repeat(32) },
      expected: { frameCount: 30, frameRate: [30, 1], audioRequired: false },
      thresholds: {
        black: { minimumDuration: second, minimumPictureRatio: 0.98, maximumPixelThreshold: 0.1 },
        frozen: { minimumDuration: second, maximumMeanDifference: 0.001 },
        silence: { minimumDuration: second, maximumAmplitude: 0.001 },
      },
      streams: {
        video: { success: true, index: 0, start: { ticks: 0, timeBase: [1, 30] }, end: { ticks: 30, timeBase: [1, 30] }, continuous: true, observations: [] },
        audio: { success: false, type: "missing" },
      },
    });
    assert.deepEqual([audit.passed, audit.findings], [true, []]);
    assert.deepEqual(
      [AutoMovieRenderDelivery.resolvePngProfile({ role: "preview", width: 4, height: 2 }).width, AutoMovieRenderDelivery.resolveVideoProfile({ width: 4, height: 2, frameRate: { numerator: 24, denominator: 1 } }).brands.major],
      [4, "isom"],
    );
  });
});
