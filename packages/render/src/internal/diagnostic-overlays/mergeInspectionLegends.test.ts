import type { IAutoMovieInspectionLegendEntry } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { mergeInspectionLegends } from "./mergeInspectionLegends";

describe("mergeInspectionLegends", (): void => {
  test("adds the counts of a label in its first-seen order without changing the inputs", (): void => {
    const first: IAutoMovieInspectionLegendEntry[] = [
      { label: "edge", color: 0xff0000, count: 2 },
      { label: "defect", color: 0x00ff00, count: 1 },
    ];
    const second: IAutoMovieInspectionLegendEntry[] = [
      { label: "contact", color: 0x0000ff, count: 4 },
      { label: "edge", color: 0xff0000, count: 3 },
    ];
    assert.deepEqual(mergeInspectionLegends([first, second]), [
      { label: "edge", color: 0xff0000, count: 5 },
      { label: "defect", color: 0x00ff00, count: 1 },
      { label: "contact", color: 0x0000ff, count: 4 },
    ]);
    assert.equal(first[0]?.count, 2);
    assert.deepEqual(mergeInspectionLegends([]), []);
  });

  test("refuses one label in two colours", (): void => {
    assert.throws(
      (): unknown =>
        mergeInspectionLegends([
          [{ label: "edge", color: 0xff0000, count: 1 }],
          [{ label: "edge", color: 0x0000ff, count: 1 }],
        ]),
      { message: 'Legend label "edge" is given two colours, ff0000 and ff' },
    );
  });
});
