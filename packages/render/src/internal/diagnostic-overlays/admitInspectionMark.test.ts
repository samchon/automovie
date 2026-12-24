import assert from "node:assert/strict";
import { test } from "vitest";
import type { IAutoMovieMark } from "@automovie/interface";

import type { IBuildInspectionMarksCount } from "./IBuildInspectionMarksCount";
import { admitInspectionMark } from "./admitInspectionMark";

function mark(shape: IAutoMovieMark.IShape): IAutoMovieMark {
  return { path: "check/1", kind: "check", label: "check", color: 0xffffff, shape, flagged: false, anchor: null };
}

test("counts the drawn segments and points of every shape", () => {
  const counts: IBuildInspectionMarksCount[] = [
    admitInspectionMark(mark({ type: "points", points: [0, 0, 0, 1, 1, 1] })),
    admitInspectionMark(mark({ type: "polyline", points: [0, 0, 0, 1, 0, 0, 1, 1, 0], closed: false })),
    admitInspectionMark(mark({ type: "polyline", points: [0, 0, 0, 1, 0, 0, 1, 1, 0], closed: true })),
    admitInspectionMark(mark({ type: "segments", points: [0, 0, 0, 1, 0, 0, 2, 0, 0, 3, 0, 0] })),
    admitInspectionMark(mark({ type: "arrows", origins: [0, 0, 0, 1, 1, 1], vectors: [0, 1, 0, 0, 0, 1] })),
  ];
  assert.deepEqual(counts, [
    { segments: 0, points: 2 },
    { segments: 2, points: 0 },
    { segments: 3, points: 0 },
    { segments: 2, points: 0 },
    { segments: 10, points: 0 },
  ]);
});

test("names components off the triple grid and shapes without enough places", () => {
  const refusals: [IAutoMovieMark.IShape, string][] = [
    [{ type: "points", points: [0, 0] }, "holds 2 point components, not xyz triples"],
    [{ type: "points", points: [] }, "has no point"],
    [{ type: "polyline", points: [0, 0, 0], closed: false }, "is a polyline of 1 places, not two or more"],
    [{ type: "segments", points: [0, 0, 0] }, "holds 1 segment ends, not a positive even number"],
    [{ type: "segments", points: [] }, "holds 0 segment ends, not a positive even number"],
    [{ type: "arrows", origins: [0, 0, 0], vectors: [] }, "has a different number of origins and vectors"],
    [{ type: "arrows", origins: [], vectors: [] }, "has no arrow"],
    [{ type: "arrows", origins: [0], vectors: [0] }, "holds 1 origin components, not xyz triples"],
  ];
  for (const [shape, problem] of refusals)
    assert.deepEqual(admitInspectionMark(mark(shape)), { segments: 0, points: 0, problem: `Mark "check/1" of kind check ${problem}` });
});
