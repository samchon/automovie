import { DataTexture } from "three";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IAutoMovieRenderFormationCycleTake } from "../../scene/IAutoMovieRenderFormationCycleTake";
import { formationCycleCadence } from "./formationCycleCadence";

test("carries travel and turns across strides and plays an unmatched gait by period", () => {
  const walk = take("walk", 2, 1);
  const run = take("run", 4, 1);
  const idle = take("idle", 0, 2);
  const cycle = { takes: new Map([[walk.gait, walk], [run.gait, run]]), fallback: idle };
  const segments = [
    { gait: "walk", seconds: 3, distance: 4, turn: 1 },
    { gait: "run", seconds: 1, distance: 8, turn: 0.5 },
    { gait: "unavailable", seconds: 1, distance: 100, turn: 5 },
  ];

  assert.deepEqual(formationCycleCadence(cycle, segments), {
    take: idle,
    advance: 4.5,
    turn: 0.625,
  });
  assert.deepEqual(formationCycleCadence(cycle, segments.slice(0, 1)), {
    take: walk,
    advance: 2,
    turn: 0.5,
  });
  assert.deepEqual(formationCycleCadence(cycle, []), {
    take: idle,
    advance: 0,
    turn: 0,
  });
});

function take(
  gait: string,
  strideMeters: number,
  periodSeconds: number,
): IAutoMovieRenderFormationCycleTake {
  return {
    gait,
    strideMeters,
    periodSeconds,
    matrices: new Float32Array(0),
    texture: new DataTexture(),
  };
}
