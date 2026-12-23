import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieInspectionView,
  IAutoMovieInspectionViewNamed,
  IAutoMovieVector3,
} from "@automovie/interface";

import { formatInspectionView } from "./formatInspectionView";
import { parseInspectionView } from "./parseInspectionView";

describe("formatInspectionView", (): void => {
  const position: IAutoMovieVector3 = { x: -1, y: 1.6, z: 4 };
  const target: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };

  const plain: Pick<
    IAutoMovieInspectionViewNamed,
    "type" | "orthographic" | "follow" | "focus"
  > = { type: "named", orthographic: false, follow: false, focus: null };
  const cases: readonly (readonly [IAutoMovieInspectionView, string])[] = [
    [{ type: "film" }, "film"],
    [{ type: "fixed", position, target, metresPerPixel: null, up: null }, "-1,1.6,4:0,1,0"],
    [
      { type: "fixed", position, target, metresPerPixel: 0.005, up: { x: 0, y: 0, z: -1 } },
      "-1,1.6,4:0,1,0@ortho=0.005@up=0,0,-1",
    ],
    [
      {
        type: "fixed",
        ...{ position, target, metresPerPixel: null, up: null },
        clip: { near: 0.0075, far: 90 },
      },
      "-1,1.6,4:0,1,0@clip=0.0075,90",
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
    [{ ...plain, name: "film" }, "scene/film"],
    [{ ...plain, name: "front", from: "viewpoint" }, "viewpoint/front"],
    [{ ...plain, name: "front", from: "scene" }, "scene/front"],
    [{ ...plain, name: "scene/front" }, "scene%2Ffront"],
    [{ ...plain, name: "station/hall/2" }, "station/hall/2"],
    [{ ...plain, name: "gate, left: 50%" }, "gate%2C%20left%3A%2050%25"],
  ];

  test("writes film, fixed and named views with only the qualifiers they carry", (): void => {
    for (const [view, text] of cases) assert.equal(formatInspectionView(view), text, text);
  });

  test("writes text the view parser reads back to the same view", (): void => {
    for (const [view, text] of cases) assert.deepEqual(parseInspectionView(text), view, text);
  });
});
