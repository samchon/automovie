import type { IAutoMovieCaptureCellRecord } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { groupCaptureRows } from "./groupCaptureRows";
import type { ICaptureRowGroup } from "./ICaptureRowGroup";

describe("groupCaptureRows", (): void => {
  /** A failed row of cell `index` in `view`. */
  function row(index: number, view: string): IAutoMovieCaptureCellRecord {
    return {
      index,
      name: `cell_${index}`,
      selection: { kind: "whole", parts: [] },
      time: { seconds: index, frame: index },
      view,
      pass: "beauty",
      label: null,
      sheet: "sheet_0",
      row: 0,
      column: index,
      success: false,
      cause: "refused",
    };
  }

  test("groups both sides by key in first-appearance order, earlier rows first", (): void => {
    const a: IAutoMovieCaptureCellRecord = row(0, "film");
    const b: IAutoMovieCaptureCellRecord = row(1, "top");
    const c: IAutoMovieCaptureCellRecord = row(2, "film");
    const d: IAutoMovieCaptureCellRecord = row(3, "side");
    const groups: Map<string, ICaptureRowGroup> = groupCaptureRows(
      { earlier: [a, b], current: [d, c] },
      (item: IAutoMovieCaptureCellRecord): string => item.view,
    );
    assert.deepEqual([...groups.keys()], ["film", "top", "side"]);
    assert.deepEqual(groups.get("film"), { earlier: [a], current: [c] });
    assert.deepEqual(groups.get("top"), { earlier: [b], current: [] });
    assert.deepEqual(groups.get("side"), { earlier: [], current: [d] });
  });

  test("keeps repeated keys of one side in plan order", (): void => {
    const a: IAutoMovieCaptureCellRecord = row(0, "film");
    const b: IAutoMovieCaptureCellRecord = row(1, "film");
    assert.deepEqual(
      groupCaptureRows(
        { earlier: [], current: [a, b] },
        (item: IAutoMovieCaptureCellRecord): string => item.view,
      ).get("film"),
      { earlier: [], current: [a, b] },
    );
  });
});
