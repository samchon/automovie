import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieInspectionRequest } from "@automovie/interface";

import { formatInspectionRequest } from "./formatInspectionRequest";
import { parseInspectionRequest } from "./parseInspectionRequest";

describe("formatInspectionRequest", (): void => {
  function read(values: readonly (readonly [string, string])[]): IAutoMovieInspectionRequest {
    const map: Map<string, string> = new Map(values);
    return parseInspectionRequest((key: string): string | undefined => map.get(key));
  }

  test("writes nothing for the request that asks for nothing", (): void => {
    assert.deepEqual(formatInspectionRequest(read([])), []);
  });

  test("writes only nondefault keys, in the parser's key order", (): void => {
    // Given out of order, every key comes back in its documented place.
    const request: IAutoMovieInspectionRequest = read([
      ["ticks", "8"],
      ["color", "hero=00ff08"],
      ["xray", "1"],
      ["surface", "0"],
      ["shade", "depth"],
      ["parts", "hero,lamp"],
    ]);
    assert.deepEqual(formatInspectionRequest(request), [
      ["parts", "hero,lamp"],
      ["shade", "depth"],
      ["surface", "0"],
      ["xray", "1"],
      ["color", "hero=00ff08"],
      ["ticks", "8"],
    ]);
  });

  test("writes text that parses back to an equal request", (): void => {
    const values: readonly (readonly [string, string])[] = [
      ["parts", "hero"],
      ["hide", "wall"],
      ["marks", "contact"],
      ["sliver", "10"],
      ["section", "0,1.5,0:0,0,1"],
      ["layers", "hero/**,wall"],
      ["stroke", "4"],
      ["label", "hero"],
      ["color", "lamp=000001"],
      ["trail", "hero"],
      ["reach", "0.25"],
      ["grid", "-2,-3,2,3@step=0.5@y=0"],
      ["pick", "0.25:0.75"],
    ];
    const request: IAutoMovieInspectionRequest = read(values);
    const written: [string, string][] = formatInspectionRequest(request);
    assert.deepEqual(read(written), request);
    // A colour keeps its six digits; numbers take their shortest form.
    assert.deepEqual(written.find(([key]) => key === "color"), ["color", "lamp=000001"]);
    assert.deepEqual(written.find(([key]) => key === "reach"), ["reach", "0.25"]);
  });
});
