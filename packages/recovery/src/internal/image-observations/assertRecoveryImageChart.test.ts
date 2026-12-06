import type { IAutoMovieRecoveryImageInput } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { assertRecoveryImageChart } from "./assertRecoveryImageChart";

describe("assertRecoveryImageChart", (): void => {
  type View = Pick<IAutoMovieRecoveryImageInput["views"][number], "width" | "height" | "camera">;

  function view(pixelPitchMm: number, width: number = 10, height: number = 10): View {
    return {
      width,
      height,
      camera: {
        type: "horizontal-orthographic",
        calibration: "supplied",
        azimuthRadians: 0,
        pixelPitchMm,
        principalPointPx: [5, 5],
      },
    };
  }

  // Pixel row r = v0 - y / pitch - 1/2, and u0 + x / pitch gives the column limits.
  test("accepts adjacent whole-pixel rows and refuses gaps or fractional columns", (): void => {
    const chart = assertRecoveryImageChart(view(1));
    const first = { yMm: 1.5, lowerMm: -3, upperMm: 2 };
    chart.assertRow(first);
    chart.assertRow({ yMm: 0.5, lowerMm: -2, upperMm: 3 }, first);
    assert.throws(() => chart.assertRow({ yMm: 1.5, lowerMm: -3.3, upperMm: 2 }), /invalid-pixel-support/u);
    assert.throws(() => chart.assertRow({ yMm: -0.5, lowerMm: -2, upperMm: 3 }, first), /invalid-pixel-support/u);
  });

  test("scales rows and columns by the pixel pitch", (): void => {
    const chart = assertRecoveryImageChart(view(0.5));
    // Row 3 is y = (5 - 3 - 0.5) * 0.5; columns 2..7 are x = -1.5 .. 1.
    chart.assertRow({ yMm: 0.75, lowerMm: -1.5, upperMm: 1 });
    assert.throws(() => chart.assertRow({ yMm: 0.8, lowerMm: -1.5, upperMm: 1 }), /invalid-pixel-support/u);
  });

  test("refuses rows on the image border or with empty or reversed column limits", (): void => {
    const chart = assertRecoveryImageChart(view(1));
    for (const row of [
      // Row 0 and row 9 leave no pixel of margin.
      { yMm: 4.5, lowerMm: -2, upperMm: 2 },
      { yMm: -4.5, lowerMm: -2, upperMm: 2 },
      // Column 0 and column 10 leave none either.
      { yMm: 0.5, lowerMm: -5, upperMm: 2 },
      { yMm: 0.5, lowerMm: -2, upperMm: 6 },
      { yMm: 0.5, lowerMm: 2, upperMm: 2 },
      { yMm: 0.5, lowerMm: 2, upperMm: -2 },
    ])
      assert.throws(() => chart.assertRow(row), /invalid-pixel-support/u);
  });

  test("refuses a row whose columns do not touch the previous row's", (): void => {
    const chart = assertRecoveryImageChart(view(1));
    // The previous row's limits are columns 4 and 7.
    const first = { yMm: 1.5, lowerMm: -1, upperMm: 2 };
    chart.assertRow({ yMm: 0.5, lowerMm: 2, upperMm: 4 }, first);
    chart.assertRow({ yMm: 0.5, lowerMm: -4, upperMm: -1 }, first);
    assert.throws(() => chart.assertRow({ yMm: 0.5, lowerMm: 3, upperMm: 4 }, first), /invalid-pixel-support/u);
    assert.throws(() => chart.assertRow({ yMm: 0.5, lowerMm: -4, upperMm: -2 }, first), /invalid-pixel-support/u);
  });

  test("refuses a nonpositive pitch and an image without extent", (): void => {
    assert.throws(() => assertRecoveryImageChart(view(0)), /invalid-pixel-chart: positive pixel pitch/u);
    assert.throws(() => assertRecoveryImageChart(view(-1)), /invalid-pixel-chart: positive pixel pitch/u);
    assert.throws(() => assertRecoveryImageChart(view(1, 0, 10)), /image edges need distinct metric coordinates/u);
    assert.throws(() => assertRecoveryImageChart(view(1, 10, 0)), /image edges need distinct metric coordinates/u);
  });
});
