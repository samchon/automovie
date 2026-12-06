import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { measureRasterSheetCaption } from "./measureRasterSheetCaption";

describe("measureRasterSheetCaption", (): void => {
  test("holds five font rows and one gap per line plus three rows of margin, in font pixels", (): void => {
    // One line at scale 1: 2 + 5 + 2 rows; each more line adds 5 + 1.
    const cases: [cellHeight: number, lines: number, strip: number][] = [
      [12, 1, 9],
      [12, 2, 15],
      [180, 1, 18],
      [180, 3, 42],
    ];
    for (const [cellHeight, lines, strip] of cases)
      assert.equal(measureRasterSheetCaption(cellHeight, lines), strip, `${cellHeight}/${lines}`);
  });
});
