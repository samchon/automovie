import type { IAutoMovieMark } from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { buildInspectionMarks } from "../../../../../packages/render/src/scene/inspection/internal/buildInspectionMarks";

/**
 * `buildInspectionMarks` draws marks as lines and points.
 *
 * Scenarios:
 *
 * 1. A polyline, a segment pair, an arrow and a point set build one overlay that
 *    updates, resizes and disposes.
 * 2. A polyline of one place, segments that do not pair up, arrows whose origins
 *    and vectors differ, coordinates that are not triples and a mark without
 *    coordinates are each refused with the mark's path.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the built line and point overlay, lifecycle calls and malformed input paths.
 * @evidence contracts/development/testing.md#behavioral-verification Builds an overlay through the mark owner, reads its scene children and exercises update, resize and disposal. Submits malformed shapes through the same builder and checks each diagnostic.
 * @evidence contracts/development/testing.md#independent-expectations Known valid polyline, segment, arrow and point lists yield a draw object. Incomplete vertices, unpaired segment ends, unequal arrow arrays and invalid point lists each identify the literal submitted path.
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
  function set(...shapes: [string, IAutoMovieMark["shape"]][]) {
    return [
      {
        anchor: null,
        marks: shapes.map(([path, shape]) => ({
          mark: mark(path, shape),
          color: 0x00ff00,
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
      ["pair", { type: "segments", points: [0, 0, 0, 0, 1, 0] }],
      ["arrow", { type: "arrows", origins: [0, 0, 0], vectors: [0, 0, 1] }],
      ["dots", { type: "points", points: [2, 2, 2] }],
    ),
    { stroke: 3, xray: false },
  );
  TestValidator.predicate("drawn", overlay.object.children.length > 0);
  overlay.update();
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
