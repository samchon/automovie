import type { IAutoMovieInspectionView, IAutoMovieVector3 } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { formatInspectionView } from "./formatInspectionView";
import { parseInspectionView } from "./parseInspectionView";

describe("formatInspectionView", (): void => {
  const position: IAutoMovieVector3 = { x: -1, y: 1.6, z: 4 };
  const target: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };

  const cases: readonly (readonly [IAutoMovieInspectionView, string])[] = [
    [{ type: "film" }, "film"],
    [{ type: "fixed", position, target, metresPerPixel: null, up: null }, "-1,1.6,4:0,1,0"],
    [
      { type: "fixed", position, target, metresPerPixel: 0.005, up: { x: 0, y: 0, z: -1 } },
      "-1,1.6,4:0,1,0@ortho=0.005@up=0,0,-1",
    ],
    [{ type: "named", name: "front", orthographic: false, follow: false, focus: null }, "front"],
    [
      { type: "named", name: "front", orthographic: true, follow: true, focus: { type: "flagged" } },
      "front@ortho@follow@flagged",
    ],
    [
      {
        type: "named",
        name: "side",
        orthographic: false,
        follow: false,
        focus: { type: "pattern", pattern: "hero/arm" },
      },
      "side@focus=hero/arm",
    ],
  ];

  test("writes film, fixed and named views with only the qualifiers they carry", (): void => {
    for (const [view, text] of cases) assert.equal(formatInspectionView(view), text, text);
  });

  test("writes text the view parser reads back to the same view", (): void => {
    for (const [view, text] of cases) assert.deepEqual(parseInspectionView(text), view, text);
  });
});
