import assert from "node:assert/strict";
import { describe, test } from "vitest";
import * as THREE from "three";

import type { IAutoMovieRenderFormationCadence } from "../../scene/formation/IAutoMovieRenderFormationCadence";
import type { IAutoMovieRenderFormationCycleTake } from "../../scene/formation/IAutoMovieRenderFormationCycleTake";
import { prepareFormationCadenceSegment } from "./prepareFormationCadenceSegment";

function take(gait: string, strideMeters: number, periodSeconds: number): IAutoMovieRenderFormationCycleTake {
  return { gait, strideMeters, periodSeconds, matrices: new Float32Array(0), texture: new THREE.DataTexture() };
}

describe("prepareFormationCadenceSegment", (): void => {
  const walk: IAutoMovieRenderFormationCycleTake = take("walk", 2, 1);
  const idle: IAutoMovieRenderFormationCycleTake = take("idle", 0, 4);
  const step = prepareFormationCadenceSegment({ takes: new Map([["walk", walk], ["idle", idle]]), fallback: walk });
  const start: IAutoMovieRenderFormationCadence = { take: walk, advance: 1, turn: 0.5 };

  test("advances a striding take by distance and turn over its stride", (): void => {
    assert.deepEqual(step(start, { gait: "walk", seconds: 9, distance: 3, turn: 1 }), { take: walk, advance: 2.5, turn: 1 });
  });

  test("advances a stationary take by time over its period and keeps the turn", (): void => {
    assert.deepEqual(step(start, { gait: "idle", seconds: 2, distance: 3, turn: 1 }), { take: idle, advance: 1.5, turn: 0.5 });
  });

  test("falls back for a segment without a gait or with an unbaked one, and leaves the previous cadence unchanged", (): void => {
    for (const gait of [null, "gallop"])
      assert.deepEqual(step(start, { gait, seconds: 0, distance: 1, turn: 0 }).take, walk);
    assert.deepEqual(start, { take: walk, advance: 1, turn: 0.5 });
  });
});
