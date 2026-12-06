import type { IAutoMovieColor } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { analysisRampColor } from "./analysisRampColor";

test("maps blue through green to red and clamps values beyond the ramp", () => {
  type Rgb = Pick<IAutoMovieColor, "r" | "g" | "b">;
  const cases: readonly [number, Rgb][] = [
    [-3, { r: 0, g: 0, b: 1 }],
    [0, { r: 0, g: 0, b: 1 }],
    [0.25, { r: 0, g: 0.5, b: 0.5 }],
    [0.5, { r: 0, g: 1, b: 0 }],
    [0.75, { r: 0.5, g: 0.5, b: 0 }],
    [1, { r: 1, g: 0, b: 0 }],
    [7, { r: 1, g: 0, b: 0 }],
  ];
  for (const [position, expected] of cases)
    assert.deepEqual(analysisRampColor(position), expected);
});
