import type { IAutoMovieRecoveryDiskChart } from "@automovie/interface";

import { nclose } from "../../../../../tooling/test-runner/src/support/numeric/nclose";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareRecoveryDiskChart } from "./prepareRecoveryDiskChart";

describe("prepareRecoveryDiskChart", (): void => {
  const disk: IAutoMovieRecoveryDiskChart.IInput = {
    verticesMm: [
      [0, 0, 0],
      [4, 0, 0],
      [4, 4, 0],
      [0, 4, 0],
    ],
    triangles: [
      [0, 1, 2],
      [0, 2, 3],
    ],
    vertexKeys: ["a", "b", "c", "d"],
    boundaryCycle: [0, 1, 2, 3],
    cornerDegrees: 45,
  };

  test("splits a square's boundary at its four right-angle corners", (): void => {
    const valid: IAutoMovieRecoveryDiskChart.IResult = prepareRecoveryDiskChart(disk);
    assert.deepStrictEqual(valid.sides, [
      [0, 1],
      [1, 2],
      [3, 2],
      [0, 3],
    ]);
    assert.ok(nclose(valid.cornerRule.perimeterMm, 16), "sixteen-millimetre perimeter");
  });

  test("refuses a degenerate private triangle and an invalid private address", (): void => {
    assert.throws(
      () =>
        prepareRecoveryDiskChart({
          ...disk,
          verticesMm: [
            [0, 0, 0],
            [4, 0, 0],
            [8, 0, 0],
            [0, 4, 0],
          ],
        }),
      /Unsupported disk chart: a private triangle is degenerate/u,
    );
    assert.throws(
      () =>
        prepareRecoveryDiskChart({
          ...disk,
          triangles: [
            [0, 1, 4],
            [0, 2, 3],
          ],
        }),
      /Unsupported disk chart: private triangle addresses are invalid/u,
    );
  });
});
