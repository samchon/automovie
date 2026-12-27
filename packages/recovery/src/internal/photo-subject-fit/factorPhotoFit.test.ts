import assert from "node:assert/strict";
import { test } from "vitest";

import type { IPhotoFitProblem } from "./IPhotoFitProblem";
import { evaluatePhotoFit } from "./evaluatePhotoFit";
import { factorPhotoFit } from "./factorPhotoFit";

test("describes only observation rows, restoring held and invisible columns without rebuilding shapes", (): void => {
  let builds = 0;
  const camera = {
    type: "parallel", rotation: [1, 0, 0, 0, 1, 0, 0, 0, 1], scale: 1, offset: [0, 0],
  } as const;
  const problem: IPhotoFitProblem = {
    model: {
      parameters: [
        { path: "x", start: 1, minimum: 1, step: 1 },
        { path: "y", start: 2, step: 1 },
        { path: "hidden", start: 3, step: 1 },
        { path: "prior", start: 4, step: 1 },
      ],
      evaluate: (values) => {
        builds++;
        return { landmarks: new Map([["mark", [values[0]!, values[1]!, 1] as const]]) };
      },
    },
    views: [{ camera, landmarks: [{ name: "mark", pixel: [0, 1], deviationPx: 1 }] }],
    prior: [{ row: [0, 0, 0, 1], right: 4 }],
    lengths: [], outlier: Infinity, iterations: null, topologies: [],
  };
  const state = { values: [1, 2, 3, 4], cameras: [camera] };
  const measured = evaluatePhotoFit(problem, state);
  assert.ok(measured);
  const design = factorPhotoFit(problem, state, measured);
  assert.deepEqual(design.held, [true, false, false, false]);
  assert.equal(design.scales[2], 0);
  const before = builds;
  const step = design.solve(1).step;
  assert.equal(Math.abs(step[0]!), 0);
  assert.ok(step[1]! < 0);
  assert.equal(Math.abs(step[2]!), 0);
  assert.deepEqual(design.observed, [[0, 0, 0, 0], [0, 1, 0, 0]]);
  assert.equal(builds, before);
  assert.equal(before, 8);
});
