import type { IAutoMovieMark } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieRenderInspection } from "../../index";

describe("markGarmentSlice", (): void => {
  test("draws each contour at the cut's height in its layer's colour and flags each crossing", (): void => {
    const marks: IAutoMovieMark[] = AutoMovieRenderInspection.markGarmentSlice({
      path: "hero",
      slice: {
        height: 1.25,
        layers: [
          { layer: "shirt", contours: [{ closed: true, points: [0, 1, 2, 3, 4, 5] }] },
          {
            layer: "coat",
            contours: [
              { closed: false, points: [6, 7, 8, 9] },
              { closed: false, points: [-1, -2, -3, -4] },
            ],
          },
          { layer: "scarf", contours: [] },
        ],
        crossings: [{ layers: ["shirt", "coat"], x: 0.5, z: -0.5 }],
      },
    });
    assert.deepEqual(
      marks.map(({ path, kind, shape, flagged, anchor }: IAutoMovieMark) => ({
        path, kind, shape, flagged, anchor,
      })),
      [
        {
          path: "hero/slice/shirt", kind: "slice/shirt", flagged: false, anchor: null,
          shape: { type: "polyline", points: [0, 1.25, 1, 2, 1.25, 3, 4, 1.25, 5], closed: true },
        },
        {
          path: "hero/slice/coat", kind: "slice/coat", flagged: false, anchor: null,
          shape: { type: "polyline", points: [6, 1.25, 7, 8, 1.25, 9], closed: false },
        },
        {
          path: "hero/slice/coat", kind: "slice/coat", flagged: false, anchor: null,
          shape: { type: "polyline", points: [-1, 1.25, -2, -3, 1.25, -4], closed: false },
        },
        {
          path: "hero/slice/crossing/shirt/coat/0", kind: "slice-crossing", flagged: true, anchor: null,
          shape: { type: "points", points: [0.5, 1.25, -0.5] },
        },
      ],
    );
    assert.equal(marks[1]!.color, marks[2]!.color);
    assert.equal(new Set(marks.map((mark: IAutoMovieMark): number => mark.color)).size, 3);
  });

  test("keeps layers that do not cross unflagged and roots a slice without a wearer at the scene", (): void => {
    const marks: IAutoMovieMark[] = AutoMovieRenderInspection.markGarmentSlice({
      path: "",
      slice: {
        height: 1,
        layers: [{ layer: "shirt", contours: [{ closed: true, points: [0, 0, 1, 0, 0, 1] }] }],
        crossings: [],
      },
    });
    assert.deepEqual(marks.map((mark: IAutoMovieMark) => [mark.path, mark.flagged]), [["slice/shirt", false]]);
  });

  test("gives each of forty layers a colour of its own", (): void => {
    const marks: IAutoMovieMark[] = AutoMovieRenderInspection.markGarmentSlice({
      path: "hero",
      slice: {
        height: 1,
        layers: Array.from({ length: 40 }, (_: unknown, i: number) => ({
          layer: `layer-${i}`, contours: [{ closed: false, points: [0, 0, 1, 0] }],
        })),
        crossings: [],
      },
    });
    assert.equal(new Set(marks.map((mark: IAutoMovieMark): number => mark.color)).size, 40);
  });
});
