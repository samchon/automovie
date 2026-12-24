import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieInspectionRequest } from "@automovie/interface";

import { parseInspectionRequest } from "./parseInspectionRequest";
import { readRequestEffects } from "./readRequestEffects";

describe("readRequestEffects", (): void => {
  function request(entries: [string, string][]): IAutoMovieInspectionRequest {
    const values: Map<string, string> = new Map<string, string>(entries);
    return parseInspectionRequest(
      (key: string): string | undefined => values.get(key),
    );
  }

  test("finds nothing in the absent request, a pass or what only shapes a mark", (): void => {
    assert.equal(readRequestEffects(request([])), 0);
    for (const entry of [
      ["shade", "depth"],
      ["stroke", "5"],
      ["reach", "2"],
      ["ticks", "9"],
      ["grid", "0,0,1,1"],
      ["xray", "1"],
      ["pick", "0.5:0.5"],
    ] satisfies [string, string][])
      assert.equal(readRequestEffects(request([entry])), 0, entry[0]);
  });

  test("finds every option that alters the film picture", (): void => {
    for (const entry of [
      ["parts", "hero"],
      ["hide", "hero"],
      ["surface", "0"],
      ["marks", "defect"],
      ["trail", "hero"],
      ["color", "hero=ff0000"],
      ["label", "hero"],
      ["section", "x:0.2"],
      ["layers", "hero"],
      ["underlay", "plan:0,0,4,3"],
    ] satisfies [string, string][])
      assert.notEqual(readRequestEffects(request([entry])), 0, entry[0]);
  });
});
