import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieCapturePlanRequest } from "@automovie/interface";

import { createCaptureRequest } from "../test/viewer/createCaptureRequest";
import { applyInspectorEdits } from "./applyInspectorEdits";

describe("applyInspectorEdits", (): void => {
  test("sets, adds and removes on a copy, in order", (): void => {
    const request: IAutoMovieCapturePlanRequest = createCaptureRequest(
      {},
      { color: [{ pattern: "a", color: 1 }] },
    );
    const before: IAutoMovieCapturePlanRequest = structuredClone(request);
    const next: IAutoMovieCapturePlanRequest = applyInspectorEdits(request, [
      { type: "set", field: "budget.smallest", value: 100 },
      { type: "add", field: "inspection.hide", item: "bolt, left" },
      { type: "add", field: "inspection.hide", item: "bolt, left" },
      { type: "add", field: "views", item: "front" },
      { type: "remove", field: "views", item: "film" },
      { type: "remove", field: "inspection.color", item: { color: 1, pattern: "a" } },
      { type: "add", field: "inspection.pick", item: { u: 0.5, v: 0.25 } },
    ]);
    assert.deepEqual(request, before);
    assert.deepEqual(
      next,
      createCaptureRequest(
        {
          views: ["front"],
          budget: { ...before.budget, smallest: 100 },
        },
        { hide: ["bolt, left"], pick: [{ u: 0.5, v: 0.25 }] },
      ),
    );
  });

  test("keeps one choice of the time and one of the shade", (): void => {
    const cued: IAutoMovieCapturePlanRequest = createCaptureRequest({
      ...{ cue: { id: "contact" }, passes: ["depth", "clay"] },
    });
    assert.equal(
      applyInspectorEdits(cued, [{ type: "add", field: "events", item: 1 }]).cue,
      undefined,
    );
    assert.deepEqual(
      applyInspectorEdits(cued, [
        { type: "set", field: "inspection.shade", value: "normal" },
      ]).passes,
      ["normal"],
    );
    assert.deepEqual(
      applyInspectorEdits(cued, [
        { type: "add", field: "passes", item: "normal" },
      ]).passes,
      ["depth", "clay", "normal"],
    );
    const changed: IAutoMovieCapturePlanRequest = applyInspectorEdits(cued, [
      { type: "set", field: "passes", value: ["clay", "depth"] },
    ]);
    assert.equal(changed.inspection.shade, "clay");
    assert.deepEqual(changed.passes, ["clay", "depth"]);
  });

  test("copies only the edited branch and preserves untouched branch references", (): void => {
    const request: IAutoMovieCapturePlanRequest = createCaptureRequest();
    const budgetEdit = applyInspectorEdits(request, [
      { type: "set", field: "budget.smallest", value: 250 },
    ]);
    assert.notEqual(budgetEdit.budget, request.budget);
    assert.equal(budgetEdit.inspection, request.inspection);
    assert.equal(budgetEdit.views, request.views);

    // Positive control: editing inspection copies inspection while preserving budget.
    const inspectionEdit = applyInspectorEdits(request, [
      { type: "add", field: "inspection.hide", item: "prop" },
    ]);
    assert.notEqual(inspectionEdit.inspection, request.inspection);
    assert.equal(inspectionEdit.budget, request.budget);
  });
});
