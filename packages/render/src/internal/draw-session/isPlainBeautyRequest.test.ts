import type { IAutoMovieInspectionRequest } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { parseInspectionRequest } from "../inspection-identity/parseInspectionRequest";
import { isPlainBeautyRequest } from "./isPlainBeautyRequest";

describe("isPlainBeautyRequest", (): void => {
  function request(entries: [string, string][]): IAutoMovieInspectionRequest {
    const values: Map<string, string> = new Map<string, string>(entries);
    return parseInspectionRequest(
      (key: string): string | undefined => values.get(key),
    );
  }

  test("admits the absent request and requests that change only layout", (): void => {
    assert.equal(isPlainBeautyRequest(request([])), true);
    assert.equal(isPlainBeautyRequest(request([["stroke", "5"]])), true);
    assert.equal(isPlainBeautyRequest(request([["reach", "2"]])), true);
  });

  test("refuses every option that alters the film picture", (): void => {
    for (const entry of [
      ["shade", "depth"],
      ["parts", "hero"],
      ["hide", "hero"],
      ["marks", "defect"],
      ["trail", "hero"],
      ["color", "hero=ff0000"],
      ["label", "hero"],
      ["section", "x:0.2"],
      ["underlay", "plan:0,0,4,3"],
      ["xray", "1"],
    ] satisfies [string, string][])
      assert.equal(isPlainBeautyRequest(request([entry])), false, entry[0]);
  });
});
