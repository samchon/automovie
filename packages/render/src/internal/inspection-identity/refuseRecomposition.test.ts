import type {
  IAutoMovieCaptureAdmissionError,
  IAutoMovieCapturePlanRequest,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { parseCapturePlanRequest } from "../capture-host/parseCapturePlanRequest";
import { refuseRecomposition } from "./refuseRecomposition";

/** What a request may ask of a subject that is drawn only as its author composed it. */
describe("refuseRecomposition", (): void => {
  const composed: Parameters<typeof refuseRecomposition>[0] = {
    name: "room",
    views: ["door", "window", "film"],
    asComposed: true,
  };

  function ask(text: string): IAutoMovieCapturePlanRequest {
    return parseCapturePlanRequest(new URLSearchParams(text));
  }

  function paths(text: string, subject: typeof composed = composed): string[] {
    return refuseRecomposition(subject, ask(text)).map(({ path }): string => path);
  }

  test.each([
    ["parts=table", "request.inspection.parts"],
    ["hide=curtain", "request.inspection.hide"],
    ["surface=0", "request.inspection.surface"],
    ["section=x:0", "request.inspection.section"],
    ["xray", "request.inspection.xray"],
    ["sweep=*", "request.sweep"],
    ["stages=plain", "request.stages"],
    ["stages=color", "request.stages"],
    ["views=front", "request.views[0]"],
    ["views=az30-el10", "request.views[0]"],
    ["views=viewpoint/front", "request.views[0]"],
    ["views=0,1,4:0,1,0", "request.views[0]"],
    ["views=door@ortho", "request.views[0]"],
    ["views=door@follow", "request.views[0]"],
    ["views=door@focus=table", "request.views[0]"],
    ["views=film;door;back", "request.views[2]"],
  ])("refuses %s", (text: string, path: string): void => {
    const [error, ...others]: IAutoMovieCaptureAdmissionError[] =
      refuseRecomposition(composed, ask(text));
    assert.deepEqual(others, []);
    assert.deepEqual(
      [error?.path, error?.domain, error?.kind, error?.type, error?.severity],
      [path, "inspection", "capture-admission", "selection", "error"],
    );
    assert.match(error!.reason, /room is drawn only as composed/u);
    // A subject without the statement is asked nothing by this law.
    assert.deepEqual(paths(text, { name: "room", views: composed.views }), []);
    assert.deepEqual(paths(text, { ...composed, asComposed: false }), []);
  });

  test("names every refused view and selection at once", (): void => {
    assert.deepEqual(
      new Set(paths("views=front;door;left&hide=curtain&xray&sweep=*")),
      new Set([
        "request.views[0]",
        "request.views[2]",
        "request.inspection.hide",
        "request.inspection.xray",
        "request.sweep",
      ]),
    );
  });

  test.each([
    "",
    "views=film",
    "views=door;window",
    "views=scene/door",
    "views=scene/film",
    "passes=beauty,clay,normal,depth,mask,outline",
    "shade=clay&color=table=ff0000&label=table&marks=joint",
    "trail=table&marks=trail&pick=0.5:0.5&grid=-1,-1,1,1&stroke=3&collisions=motion",
  ])("draws %j as composed", (text: string): void => {
    assert.deepEqual(paths(text), []);
  });
});
