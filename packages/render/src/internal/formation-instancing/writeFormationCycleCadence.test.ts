import * as THREE from "three";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IAutoMovieRenderFormationCadence } from "../../scene/IAutoMovieRenderFormationCadence";
import type { IAutoMovieRenderFormationCycle } from "../../scene/IAutoMovieRenderFormationCycle";
import type { IAutoMovieRenderFormationCycleTake } from "../../scene/IAutoMovieRenderFormationCycleTake";
import { writeFormationCycleCadence } from "./writeFormationCycleCadence";

function take(gait: string): IAutoMovieRenderFormationCycleTake {
  return {
    gait,
    strideMeters: 1,
    periodSeconds: 1,
    matrices: new Float32Array(0),
    texture: new THREE.DataTexture(),
  };
}

describe("writeFormationCycleCadence", (): void => {
  test("activates the take and writes its texture, advance and turn, returning the cadence", (): void => {
    const idle: IAutoMovieRenderFormationCycleTake = take("idle");
    const walk: IAutoMovieRenderFormationCycleTake = take("walk");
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
    const cadence: IAutoMovieRenderFormationCadence = { take: walk, advance: 2.5, turn: -0.25 };
    assert.equal(writeFormationCycleCadence(cycle, cadence), cadence);
    assert.equal(cycle.active, walk);
    assert.equal(cycle.uniforms.automovieCycleTexture.value, walk.texture);
    assert.equal(cycle.uniforms.automovieCycleAdvance.value, 2.5);
    assert.equal(cycle.uniforms.automovieCycleTurn.value, -0.25);
    assert.equal(cycle.uniforms.automovieCycleSamples.value, 32);
    assert.equal(cycle.uniforms.automovieCycleRows.value, 1);
  });
});
