import type { AutoMovieToneMapping } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { filmCurveIndex } from "./filmCurveIndex";

describe("filmCurveIndex", (): void => {
  test("numbers each tone curve for the response shader", (): void => {
    const curves: AutoMovieToneMapping[] = ["none", "acesFilmic", "agx", "neutral"];
    assert.deepEqual(curves.map(filmCurveIndex), [0, 1, 2, 3]);
  });
});
