import type { IAutoMovieInspectionRequest } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IInspectionUnderlayPlacement } from "../diagnostic-overlays/IInspectionUnderlayPlacement";
import { underlayLegend } from "./underlayLegend";

const request = { underlay: { name: "plan" } } as unknown as IAutoMovieInspectionRequest;
const placement = { turn: Math.PI / 2, metresPerPixel: 0.0125 } as unknown as IInspectionUnderlayPlacement;

describe("underlayLegend", (): void => {
  test("lists no entry without an underlay or without a placement", (): void => {
    assert.deepEqual(underlayLegend({ underlay: null } as unknown as IAutoMovieInspectionRequest, placement), []);
    assert.deepEqual(underlayLegend(request, null), []);
  });

  test("describes the placed underlay with its scale and turn in one white entry", (): void => {
    assert.deepEqual(underlayLegend(request, placement), [
      { label: "underlay plan at 0.0125 m per pixel, turned 90 degrees", color: 0xffffff, count: 1 },
    ]);
  });
});
