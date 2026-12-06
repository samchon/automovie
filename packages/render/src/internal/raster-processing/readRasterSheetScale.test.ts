import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { readRasterSheetScale } from "./readRasterSheetScale";

describe("readRasterSheetScale", (): void => {
  test("gives one font pixel per 90 cell pixels, rounded, and at least one", (): void => {
    const cases: [cellHeight: number, scale: number][] = [
      [0, 1],
      [12, 1],
      [134, 1],
      [135, 2],
      [270, 3],
      [1080, 12],
    ];
    for (const [cellHeight, scale] of cases) assert.equal(readRasterSheetScale(cellHeight), scale, `${cellHeight}`);
  });
});
