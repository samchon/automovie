import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieInspectionLegendEntry } from "@automovie/interface";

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

  test("explains both colours of one label", (): void => {
    const legend: IAutoMovieInspectionLegendEntry[] = [
      { label: "edge", color: 0xff0000, count: 1 },
      { label: "edge", color: 0x0000ff, count: 1 },
    ];
    assert.deepEqual(mergeInspectionLegends([legend.slice(0, 1), legend.slice(1)]), legend);
  });
});
