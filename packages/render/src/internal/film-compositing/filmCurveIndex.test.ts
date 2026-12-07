import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { AutoMovieToneMapping } from "@automovie/interface";

import { filmCurveIndex } from "./filmCurveIndex";

describe("filmCurveIndex", (): void => {
  test("numbers each tone curve for the response shader", (): void => {
    const curves: AutoMovieToneMapping[] = ["none", "acesFilmic", "agx", "neutral"];
    assert.deepEqual(curves.map(filmCurveIndex), [0, 1, 2, 3]);
  });
});
