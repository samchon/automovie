import { nclose } from "@automovie/config";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieRecoveryDiskChart } from "@automovie/interface";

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
    assert.ok(nclose(valid.cornerRule.perimeterMm, 16, 1e-6), "sixteen-millimetre perimeter");
  });

  test("takes the ends of a long strip as corners, not places in the middle of its long sides", (): void => {
    const strip: IAutoMovieRecoveryDiskChart.IResult = prepareRecoveryDiskChart({
      ...disk,
      verticesMm: [[0, 0, 0], [10, 0, 0], [20, 0, 0], [20, 1, 0], [10, 1, 0], [0, 1, 0]],
      triangles: [[0, 1, 4], [0, 4, 5], [1, 2, 3], [1, 3, 4]],
      vertexKeys: ["a", "b", "c", "d", "e", "f"],
      boundaryCycle: [0, 1, 2, 3, 4, 5],
    });
    assert.deepStrictEqual(strip.sides, [[0, 1, 2], [2, 3], [5, 4, 3], [0, 5]]);
    assert.deepStrictEqual(strip.insertedBoundaryVertices, []);
  });

  test("takes corners from 45 degrees on where the threshold has no meaning", (): void => {
    const { findings, ...rest } = prepareRecoveryDiskChart({ ...disk, cornerDegrees: 180 });
    assert.deepStrictEqual(rest, prepareRecoveryDiskChart(disk));
    assert.deepStrictEqual(findings?.map((finding) => [finding.path, finding.value]), [["$input.cornerDegrees", 180]]);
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
      /Unsupported disk chart: a triangle area is collapsed/u,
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
      /Unsupported disk chart: triangle addresses are invalid/u,
    );
  });
});
