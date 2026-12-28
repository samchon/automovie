import assert from "node:assert/strict";
import { test } from "vitest";

import type { IPhotoFitProblem } from "./IPhotoFitProblem";
import { admitPhotoShapes } from "./admitPhotoShapes";
import { evaluatePhotoFit } from "./evaluatePhotoFit";
import { evaluatePhotoViewResiduals } from "./evaluatePhotoViewResiduals";
import { factorPhotoFit } from "./factorPhotoFit";

test("Keep zero outline residuals finite for tiny positive deviations", () => {
  const camera = {
    type: "parallel", rotation: [1, 0, 0, 0, 1, 0, 0, 0, 1], scale: 1, offset: [0, 0],
  } as const;
  const shape = {
    landmarks: new Map(),
    surface: { positions: [0, 0, 0, 1, 0, 0, 0, 1, 0], indices: [0, 1, 2] },
  };
  for (const count of [8, 16])
    for (const deviationPx of [1e-310, 0.25])
      for (const gap of [0, -1]) {
        const points = Array.from({ length: count }, (_, i) => [i / count, gap] as const);
        const problem: IPhotoFitProblem = {
          model: { parameters: [], evaluate: () => shape },
          views: [{ camera, outline: { points, deviationPx } }],
          prior: [], lengths: [], outlier: Infinity, iterations: null, topologies: new Map(),
        };
        const whole = evaluatePhotoFit(problem, { values: [], cameras: [camera] });
        const local = evaluatePhotoViewResiduals(problem, 0, camera, shape);
        assert.deepEqual(local, whole?.residuals ?? null);
        if (Math.abs(gap / deviationPx) === Infinity) assert.equal(local, null);
        else assert.deepEqual(local?.map(Math.abs), new Array(count).fill(Math.abs(gap / deviationPx)));
      }
});

test("uses each stable surface identity once per residual evaluation", () => {
  const counts = [8, 16].map((size) => {
    const camera = {
      type: "parallel", rotation: [1, 0, 0, 0, 1, 0, 0, 0, 1], scale: 1, offset: [0, 0],
    } as const;
    let reads = 0;
    const shapes = Array.from({ length: size }, () => {
      const indices = [0, 1, 2];
      return {
        landmarks: new Map(),
        surface: {
          positions: [0, 0, 0, 1, 0, 0, 0, 1, 0],
          get indices() { ++reads; return indices; },
        },
      };
    });
    const views = shapes.map(() => ({
      camera, outline: { points: [[0.5, 0] as const], deviationPx: 1 },
    }));
    const admitted = admitPhotoShapes({
      model: { parameters: [], evaluate: (_, i) => shapes[i]! }, views, lengths: [], prior: [],
      outlier: Infinity, iterations: null, topologies: new Map(),
    }, [], []);
    assert.ok(admitted);
    reads = 0;
    const whole = evaluatePhotoFit(admitted.problem, { values: [], cameras: views.map(() => camera) });
    assert.ok(whole);
    const full = reads;
    for (const [i, shape] of shapes.entries())
      assert.deepEqual(evaluatePhotoViewResiduals(admitted.problem, i, camera, shape), [whole.residuals[i]]);
    const local = reads - full;
    assert.equal(evaluatePhotoViewResiduals(admitted.problem, 0, camera, {
      landmarks: new Map(), surface: { positions: shapes[0]!.surface.positions, indices: [] },
    }), null);
    return [full, local];
  });
  assert.deepEqual(counts, [[16, 16], [32, 32]]);
});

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
    lengths: [], outlier: Infinity, iterations: null, topologies: new Map(),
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
