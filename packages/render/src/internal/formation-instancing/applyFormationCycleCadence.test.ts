import * as THREE from "three";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IAutoMovieRenderFormationCycle } from "../../scene/IAutoMovieRenderFormationCycle";
import type { IAutoMovieRenderFormationCycleTake } from "../../scene/IAutoMovieRenderFormationCycleTake";
import { applyFormationCycleCadence } from "./applyFormationCycleCadence";

function take(gait: string, strideMeters: number, periodSeconds: number): IAutoMovieRenderFormationCycleTake {
  return {
    gait,
    strideMeters,
    periodSeconds,
    matrices: new Float32Array(0),
    texture: new THREE.DataTexture(),
  };
}

describe("applyFormationCycleCadence", (): void => {
  test("folds the segments by stride and writes the last segment's take", (): void => {
    const idle: IAutoMovieRenderFormationCycleTake = take("idle", 0, 2);
    const walk: IAutoMovieRenderFormationCycleTake = take("walk", 2, 1);
    const cycle: IAutoMovieRenderFormationCycle = {
      samples: 32,
      names: ["walk"],
      takes: new Map([["walk", walk]]),
      fallback: idle,
      active: idle,
      uniforms: {
        automovieCycleTexture: { value: idle.texture },
        automovieCycleSamples: { value: 32 },
        automovieCycleRows: { value: 1 },
        automovieCycleAdvance: { value: 0 },
        automovieCycleTurn: { value: 0 },
      },
    };
    // 4 m over a 2 m stride is two strides and 1 rad of turn is 0.5 per stride.
    assert.deepEqual(
      applyFormationCycleCadence(cycle, [{ gait: "walk", seconds: 3, distance: 4, turn: 1 }]),
      { take: walk, advance: 2, turn: 0.5 },
    );
    assert.equal(cycle.active, walk);
    assert.equal(cycle.uniforms.automovieCycleAdvance.value, 2);
    assert.equal(cycle.uniforms.automovieCycleTurn.value, 0.5);
    assert.deepEqual(applyFormationCycleCadence(cycle, []), { take: idle, advance: 0, turn: 0 });
    assert.equal(cycle.uniforms.automovieCycleTexture.value, idle.texture);
  });
});
