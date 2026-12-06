import type { IAutoMovieVector3 } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";

import type { IHumanTraceTimed } from "../trace-timing/IHumanTraceTimed";
import { humanTraceExtremes } from "./humanTraceExtremes";

describe("humanTraceExtremes", () => {
  test("lists the path at each extreme size, point k as point k % count", () => {
    const points: IAutoMovieVector3[] = [
      { x: 1, y: 0, z: 0 },
      { x: 0, y: 0.2, z: 2 },
    ];
    const traced = {
      points,
      pivot: { x: 0, y: 0, z: 0 },
      size: { scale: 1, extremes: [0.5, 1.5] },
      uses: [],
      local: (): IAutoMovieVector3 => points[0]!,
      beats: { times: [0, 1], stops: [0, 1], surfaces: [] },
    } as IHumanTraceTimed;
    assert.deepEqual(humanTraceExtremes(traced), [
      { x: 0.5, y: 0, z: 0 },
      { x: 0, y: 0.2, z: 1 },
      { x: 1.5, y: 0, z: 0 },
      { x: 0, y: 0.2, z: 3 },
    ]);
  });
});
