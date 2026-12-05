import { AutoMovieRenderInspectionRequest } from "@automovie/render";

import { assert, describe, test } from "../../../../test/src/support/unit";

describe("AutoMovieRenderInspectionRequest", (): void => {
  test("parses, formats and lists kinds through the package entry", (): void => {
    const values: [string, string][] = [["shade", "depth"]];
    const request = AutoMovieRenderInspectionRequest.parseRequest(
      (key: string): string | undefined => new Map(values).get(key),
    );
    assert.deepEqual(AutoMovieRenderInspectionRequest.formatRequest(request), values);
    const view = AutoMovieRenderInspectionRequest.parseView("front@ortho");
    assert.equal(AutoMovieRenderInspectionRequest.formatView(view), "front@ortho");
    const kinds = AutoMovieRenderInspectionRequest.listKindOptions(
      { request: { sliver: null, trail: [], grid: null }, marks: [] },
      ["custom"],
    );
    assert.equal(kinds.has("custom"), true);
  });
});
