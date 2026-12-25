import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieInspectionRequest } from "@automovie/interface";

import { parseInspectionRequest } from "../inspection-identity/parseInspectionRequest";
import { RASTER_LABEL_FONT } from "../raster-processing/RASTER_LABEL_FONT";
import { planDrawCall } from "./planDrawCall";

describe("planDrawCall", (): void => {
  const request: IAutoMovieInspectionRequest = parseInspectionRequest((): undefined => undefined);
  // A 100 × 50 subject planned at 0 s and 2 s into 50 × 25 cells: labels scale by 2.
  const plan = {
    subject: { width: 100, height: 50 },
    times: [{ seconds: 0 }, { seconds: 2 }],
    layout: { cell: { width: 50, height: 25 } },
  };
  function cell(view: string) {
    return { time: { seconds: 2, frame: null }, view, request };
  }

  test("calls at the subject's size, framing over every planned second", (): void => {
    assert.deepEqual(planDrawCall(cell("front"), plan), {
      seconds: 2,
      view: "front",
      request,
      width: 100,
      height: 50,
      frame: [0, 2],
      scale: 2,
    });
  });

  test("hands the page the letters of the stamp only where it places labels", (): void => {
    const lettered = { ...plan, subject: { ...plan.subject, labelFont: RASTER_LABEL_FONT } };
    assert.equal(planDrawCall(cell("front"), lettered).labelFont, undefined);
    const labelled = { ...cell("front"), request: { ...request, label: ["**"] } };
    assert.equal(planDrawCall(labelled, lettered).labelFont, RASTER_LABEL_FONT);
  });

  test("frames a following view on the cell's own second alone", (): void => {
    assert.deepEqual(planDrawCall(cell("front@follow"), plan).frame, [2]);
  });
});
