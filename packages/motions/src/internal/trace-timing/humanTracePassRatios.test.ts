import assert from "node:assert/strict";
import type { IAutoMovieMotionHumanActionContext } from "@automovie/interface";
import { test } from "vitest";

import { humanTracePathPoints } from "./human-trace-path-layout/humanTracePathPoints";
import { humanTracePassRatios } from "./humanTracePassRatios";

const context = { subject: "a", offset: 0 } as IAutoMovieMotionHumanActionContext;
const rebound = {
  type: "rebound",
  size: 0.5,
  rise: 0.2,
  from: { x: 0, y: 1, z: 0 },
  points: [
    { x: 0, y: -1, z: 0 },
    { x: 1, y: 0, z: 0 },
  ],
} as const;

test("lays a rebound from its from point through each struck point, risen between", (): void => {
  assert.deepEqual(humanTracePathPoints(rebound, 0, 0, 1), [
    { x: 0, y: 0.5, z: 0 },
    { x: 0, y: -0.5, z: 0 },
    { x: 0.25, y: -0.15, z: 0 },
    { x: 0.5, y: 0, z: 0 },
  ]);
});

test("passes a rebound's risen point halfway between its struck instants", (): void => {
  const ratios = humanTracePassRatios(context, rebound, [1, 2, 3], 1, 3);
  assert.ok(ratios.success);
  assert.deepEqual(ratios.value, [0, 0.5, 0.75, 1]);
});

test("refuses instants that do not match the stated points", (): void => {
  const ratios = humanTracePassRatios(context, rebound, [1, 3], 1, 3);
  assert.equal(ratios.success, false);
});
