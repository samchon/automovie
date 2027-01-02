import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieCaptureCellRecord } from "@automovie/interface";

import type { ICaptureRowPair } from "./ICaptureRowPair";
import { pairCaptureRows } from "./pairCaptureRows";

describe("pairCaptureRows", (): void => {
  test("keeps neighbour membership and the native cell frame in the pairing address", (): void => {
    const old: IAutoMovieCaptureCellRecord = {
      ...row(0, 4, "top"), selection: { kind: "neighbours", unit: "a", parts: ["a", "b"] },
    };
    const changed: IAutoMovieCaptureCellRecord = {
      ...old, selection: { kind: "neighbours", unit: "a", parts: ["a", "c"] },
    };
    const otherRate = { ...old, time: { seconds: 1, frame: 24 } };
    for (const current of [changed, otherRate]) {
      assert.deepEqual(pairCaptureRows("r1", "cell", [old], [current]), [
        { earlier: null, current, cause: undefined },
        { earlier: old, current: null, cause: undefined },
      ]);
    }
    assert.deepEqual(pairCaptureRows("r1", "time", [old], [otherRate]), [
      { earlier: old, current: otherRate, cause: undefined },
    ]);
  });

  /** A row of cell `index` at frame `frame` of a 4 fps clock. */
  function row(
    index: number,
    frame: number,
    view: string,
    pass: string = "beauty",
  ): IAutoMovieCaptureCellRecord {
    return {
      index,
      name: `cell_${index}`,
      selection: { kind: "whole", parts: [] },
      time: { seconds: frame / 4, frame },
      view,
      pass,
      label: null,
      sheet: "sheet_0",
      row: 0,
      column: index,
      success: false,
      cause: "refused",
    };
  }

  test("pairs rows uniquely sharing a second, pass and selection", (): void => {
    const a: IAutoMovieCaptureCellRecord = row(0, 0, "film");
    const b: IAutoMovieCaptureCellRecord = row(0, 0, "film");
    assert.deepEqual(pairCaptureRows("r1", "time", [a], [b]), [
      { earlier: a, current: b, cause: undefined },
    ]);
  });

  test("pairs a repeated second by view under time matching", (): void => {
    const a: IAutoMovieCaptureCellRecord = row(0, 0, "film");
    const b: IAutoMovieCaptureCellRecord = row(1, 0, "top");
    const c: IAutoMovieCaptureCellRecord = row(0, 0, "top");
    const d: IAutoMovieCaptureCellRecord = row(1, 0, "film");
    assert.deepEqual(pairCaptureRows("r1", "time", [a, b], [c, d]), [
      { earlier: b, current: c, cause: undefined },
      { earlier: a, current: d, cause: undefined },
    ]);
  });

  test("names rows left ambiguous on both sides", (): void => {
    const a: IAutoMovieCaptureCellRecord = row(0, 0, "film");
    const b: IAutoMovieCaptureCellRecord = row(1, 0, "film");
    const c: IAutoMovieCaptureCellRecord = row(0, 0, "film");
    const cause: string = "the comparison is ambiguous at this second";
    assert.deepEqual(pairCaptureRows("r1", "time", [a, b], [c]), [
      { earlier: null, current: c, cause },
      { earlier: a, current: null, cause },
      { earlier: b, current: null, cause },
    ]);
  });

  test("explains a row the other capture holds the same second without", (): void => {
    const a: IAutoMovieCaptureCellRecord = row(0, 0, "film", "depth");
    const b: IAutoMovieCaptureCellRecord = row(0, 0, "film", "beauty");
    const c: IAutoMovieCaptureCellRecord = row(1, 4, "film");
    const pairs: ICaptureRowPair[] = pairCaptureRows("r1", "time", [a], [b, c]);
    assert.deepEqual(pairs, [
      {
        earlier: null,
        current: b,
        cause:
          "round r1 has no remaining cell with the same pass and selection at this second",
      },
      { earlier: null, current: c, cause: undefined },
      {
        earlier: a,
        current: null,
        cause:
          "this capture has no remaining cell with the same pass and selection at this second",
      },
    ]);
  });

  test("keeps views apart and gives no second-based cause under cell matching", (): void => {
    const a: IAutoMovieCaptureCellRecord = row(0, 0, "film");
    const b: IAutoMovieCaptureCellRecord = row(0, 0, "top");
    assert.deepEqual(pairCaptureRows("r1", "cell", [a], [b]), [
      { earlier: null, current: b, cause: undefined },
      { earlier: a, current: null, cause: undefined },
    ]);
  });
});
