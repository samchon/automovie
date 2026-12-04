import type { IAutoMovieMark } from "@automovie/interface";
import { AutoMovieRenderThreeKind } from "@automovie/render";
import { TestValidator } from "@nestia/e2e";
import type * as THREE from "three";

import { buildInspectionMarks } from "../../../../../packages/render/src/internal/diagnostic-overlays/buildInspectionMarks";

/**
 * `buildInspectionMarks` draws marks as lines and points.
 *
 * Scenarios:
 *
 * 1. A closed polyline, a segment pair, an arrow and two point sets build one
 *    overlay with the selected palette colors on every vertex. Updating the
 *    overlay keeps those colors, and the handle resizes and disposes.
 * 2. A polyline of one place, segments that do not pair up, arrows whose origins
 *    and vectors differ, coordinates that are not triples and a mark without
 *    coordinates are each refused with the mark's path.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the built line and point overlay, lifecycle calls and malformed input paths.
 * @evidence contracts/development/testing.md#behavioral-verification Builds an overlay through the mark owner, reads both color attributes of its native lines and the color attribute of its native points, and exercises update, resize and disposal. Submits malformed shapes through the same builder and checks each diagnostic.
 * @evidence contracts/development/testing.md#independent-expectations Three closed green edges, one red segment, five blue arrow strokes and three blue or red points give exact primary-channel colors in order. Incomplete vertices, unpaired segment ends, unequal arrow arrays and invalid point lists each identify the literal submitted path.
 */
export function test_render_scene_build_inspection_marks(): void {
  function mark(path: string, shape: IAutoMovieMark["shape"]): IAutoMovieMark {
    return {
      path,
      kind: "curve",
      label: "curve",
      color: 0x00ff00,
      shape,
      flagged: false,
      anchor: null,
    };
  }
  function set(...shapes: [string, IAutoMovieMark["shape"], number?][]) {
    return [
      {
        anchor: null,
        marks: shapes.map(([path, shape, color = 0x00ff00]) => ({
          mark: mark(path, shape),
          color,
        })),
      },
    ];
  }
  const overlay = buildInspectionMarks(
    set(
      [
        "line",
        { type: "polyline", points: [0, 0, 0, 1, 0, 0, 1, 1, 0], closed: true },
      ],
      ["pair", { type: "segments", points: [0, 0, 0, 0, 1, 0] }, 0xff0000],
      [
        "arrow",
        { type: "arrows", origins: [0, 0, 0], vectors: [0, 0, 1] },
        0x0000ff,
      ],
      ["dots", { type: "points", points: [2, 2, 2, 3, 2, 2] }, 0x0000ff],
      ["dot", { type: "points", points: [4, 2, 2] }, 0xff0000],
    ),
    { stroke: 3, xray: false },
  );
  const lines = overlay.object.children.find(
    AutoMovieRenderThreeKind.isLineSegments2,
  )!;
  const dots = overlay.object.children.find(AutoMovieRenderThreeKind.isPoints)!;
  const green: number[] = [0, 1, 0];
  const red: number[] = [1, 0, 0];
  const blue: number[] = [0, 0, 1];
  const strokes: number[][] = [
    green,
    green,
    green,
    red,
    blue,
    blue,
    blue,
    blue,
    blue,
  ];
  function readColors(
    attribute: THREE.BufferAttribute | THREE.InterleavedBufferAttribute,
  ): number[][] {
    return Array.from({ length: attribute.count }, (_, i) => [
      attribute.getX(i),
      attribute.getY(i),
      attribute.getZ(i),
    ]);
  }
  const readPalette = () => ({
    starts: readColors(lines.geometry.getAttribute("instanceColorStart")),
    ends: readColors(lines.geometry.getAttribute("instanceColorEnd")),
    points: readColors(dots.geometry.getAttribute("color")),
  });
  const palette = { starts: strokes, ends: strokes, points: [blue, blue, red] };
  TestValidator.equals("vertex palette", readPalette(), palette);
  overlay.update();
  TestValidator.equals("vertex palette after update", readPalette(), palette);
  overlay.resize(200, 100);
  overlay.dispose();

  const refused: [string, IAutoMovieMark["shape"]][] = [
    ["one", { type: "polyline", points: [0, 0, 0], closed: false }],
    ["odd", { type: "segments", points: [0, 0, 0, 1, 1, 1, 2, 2, 2] }],
    [
      "arrows",
      { type: "arrows", origins: [0, 0, 0], vectors: [0, 0, 1, 1, 1, 1] },
    ],
    ["partial", { type: "points", points: [0, 0, 0, 1] }],
    ["empty", { type: "points", points: [] }],
  ];
  for (const [path, shape] of refused) {
    let message: string = "";
    try {
      buildInspectionMarks(set([path, shape]), { stroke: 3, xray: false });
    } catch (error) {
      message = error instanceof Error ? error.message : "";
    }
    TestValidator.equals(path, message.includes(path), true);
  }
}
