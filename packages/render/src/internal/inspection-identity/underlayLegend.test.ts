import type { IAutoMovieInspectionRequest } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IInspectionUnderlayPlacement } from "../diagnostic-overlays/IInspectionUnderlayPlacement";
import { parseInspectionRequest } from "./parseInspectionRequest";
import { underlayLegend } from "./underlayLegend";

const baseRequest: IAutoMovieInspectionRequest = parseInspectionRequest(
  (): undefined => undefined,
);
const requestWithUnderlay: IAutoMovieInspectionRequest = {
  ...baseRequest,
  underlay: {
    kind: "corners",
    name: "plan",
    y: 0,
    opacity: 1,
    min: { x: 0, z: 0 },
    max: { x: 10, z: 8 },
  },
};
const placement: IInspectionUnderlayPlacement = {
  width: 10,
  depth: 8,
  centre: { x: 0, z: 0 },
  turn: Math.PI / 2,
  metresPerPixel: 0.0125,
};

describe("underlayLegend", (): void => {
  test("lists no entry without an underlay or without a placement", (): void => {
    assert.deepEqual(underlayLegend({ ...baseRequest, underlay: null }, placement), []);
    assert.deepEqual(underlayLegend(requestWithUnderlay, null), []);
  });

  test("describes the placed underlay with its scale and turn in one white entry", (): void => {
    assert.deepEqual(underlayLegend(requestWithUnderlay, placement), [
      { label: "underlay plan at 0.0125 m per pixel, turned 90 degrees", color: 0xffffff, count: 1 },
    ]);
  });
});
