import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieCapturePlanRequest } from "@automovie/interface";

import type { IAutoMovieViewerInspectorAction } from "../../inspector/IAutoMovieViewerInspectorAction";
import type { IAutoMovieViewerInspectorState } from "../../inspector/IAutoMovieViewerInspectorState";

import { createCaptureRequest } from "../test/viewer/createCaptureRequest";
import { reduceInspectorState } from "./reduceInspectorState";

describe("reduceInspectorState", (): void => {
  const initial: IAutoMovieCapturePlanRequest = createCaptureRequest(
    { sampling: { kind: "even", from: 1, to: 2, rate: 10 }, passes: ["depth", "clay"] },
    { parts: ["a"], shade: "depth", label: ["old"] },
  );

  function check(
    edits: IAutoMovieViewerInspectorAction[],
    expected: IAutoMovieCapturePlanRequest,
    request: IAutoMovieCapturePlanRequest = initial,
  ): void {
    const state: IAutoMovieViewerInspectorState = edits.reduce(reduceInspectorState, { request, error: "previous refusal" });
    assert.deepEqual(state.request, expected);
    assert.equal(state.error, null);
  }

  test("edits selection idempotently and keeps separate visibility lists", (): void => {
    check([{ type: "select", pattern: "b", on: true }], { ...initial, inspection: { ...initial.inspection, parts: ["a", "b"] } });
    check([{ type: "select", pattern: "a", on: true }], initial);
    check([{ type: "select", pattern: "a", on: false }], { ...initial, inspection: { ...initial.inspection, parts: [] } });
    check(
      [
        { type: "hide", pattern: "x", on: true },
        { type: "label", pattern: "y", on: true },
        { type: "marks", pattern: "edge", on: true },
      ],
      { ...initial, inspection: { ...initial.inspection, hide: ["x"], label: ["old", "y"], marks: ["edge"] } },
    );
  });

  test("replaces and clears a color override for the same path", (): void => {
    const tinted: IAutoMovieCapturePlanRequest = {
      ...initial,
      inspection: { ...initial.inspection, color: [{ pattern: "a", color: 0xff8800 }] },
    };
    check(
      [
        { type: "color", pattern: "a", color: 0x00ff00 },
        { type: "color", pattern: "a", color: 0xff8800 },
      ],
      tinted,
    );
    check([{ type: "color", pattern: "a", color: null }], initial, tinted);
  });

  test("changes shade, switches and view without keeping the prior pass", (): void => {
    check(
      [
        { type: "shade", shade: "clay" },
        { type: "switch", key: "surface", on: false },
        { type: "switch", key: "xray", on: true },
        { type: "view", view: "front" },
      ],
      {
        ...initial,
        passes: ["clay"],
        views: ["front"],
        inspection: { ...initial.inspection, shade: "clay", surface: false, xray: true },
      },
    );
  });

  test("uses explicit times over prior ranges or source cues and replaces labels on locate", (): void => {
    check([{ type: "time", seconds: 1.5 }], { ...initial, sampling: { kind: "at", seconds: [1.5] } });
    check(
      [{ type: "time", seconds: 1.5 }],
      createCaptureRequest({ sampling: { kind: "at", seconds: [1.5] } }),
      createCaptureRequest({ cue: { id: "contact", entry: 1 } }),
    );
    check(
      [{ type: "locate", seconds: 0.5, label: ["b"] }],
      { ...initial, sampling: { kind: "at", seconds: [0.5] }, inspection: { ...initial.inspection, label: ["b"] } },
    );
  });

  test("sets and clears the selected subject", (): void => {
    check([{ type: "subject", name: "rook" }], { ...initial, subject: "rook" });
    check([{ type: "subject", name: null }], initial, { ...initial, subject: "rook" });
  });

  test("applies typed edits together or not at all", (): void => {
    check(
      [
        {
          type: "edit",
          edits: [
            { type: "set", field: "budget.smallest", value: 100 },
            { type: "add", field: "inspection.hide", item: "!bolt%2C%20left" },
            { type: "add", field: "views", item: "front" },
          ],
        },
      ],
      {
        ...initial,
        views: ["film", "front"],
        budget: { ...initial.budget, smallest: 100 },
        inspection: { ...initial.inspection, hide: ["!bolt%2C%20left"] },
      },
    );
    const before: IAutoMovieViewerInspectorState = { request: initial, error: null };
    for (const field of ["views", "passes"] as const) {
      const emptied: IAutoMovieViewerInspectorState = reduceInspectorState(before, {
        type: "edit",
        edits: [
          { type: "set", field: "window", value: 5 },
          { type: "set", field, value: [] },
        ],
      });
      assert.equal(emptied.request, initial);
      assert.match(emptied.error ?? "", new RegExp(field, "u"));
    }
    assert.deepEqual(
      reduceInspectorState(before, { type: "refuse", error: "nothing drawn" }),
      { request: initial, error: "nothing drawn" },
    );
  });

  test("retains the request on a refused edit and clears the refusal on a valid one", (): void => {
    const before: IAutoMovieViewerInspectorState = { request: initial, error: null };
    const refused: IAutoMovieViewerInspectorState = reduceInspectorState(before, { type: "text", text: "colour=1" });
    assert.equal(refused.request, before.request);
    assert.match(refused.error ?? "", /colour/);
    const invalidView: IAutoMovieViewerInspectorState = reduceInspectorState(before, { type: "view", view: "front@unsupported" });
    assert.equal(invalidView.request, before.request);
    assert.match(invalidView.error ?? "", /front@unsupported/);
    assert.deepEqual(reduceInspectorState(refused, { type: "text", text: "at=2" }), {
      request: createCaptureRequest({ sampling: { kind: "at", seconds: [2] } }),
      error: null,
    });
  });

  test("restores the exact request and error supplied by the scene", (): void => {
    const request: IAutoMovieCapturePlanRequest = createCaptureRequest({ sampling: { kind: "at", seconds: [2] } });
    const restored: IAutoMovieViewerInspectorState = reduceInspectorState(
      { request: initial, error: null },
      { type: "restore", request, error: "subject refused" },
    );
    assert.equal(restored.request, request);
    assert.equal(restored.error, "subject refused");
  });
});
