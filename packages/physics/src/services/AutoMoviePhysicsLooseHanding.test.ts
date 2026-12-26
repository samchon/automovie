import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMoviePhysicsLooseHanding } from "./AutoMoviePhysicsLooseHanding";
import type { AutoMoviePhysicsLooseSimulation } from "./AutoMoviePhysicsLooseSimulation";

describe("AutoMoviePhysicsLooseHanding.hand", (): void => {
  test("preserves places, speeds, and rest shape while clearing non-mesh request memory", (): void => {
    const base: AutoMoviePhysicsLooseSimulation.IState = {
      part: { body: 0, link: null, loose: 0 },
      places: Float64Array.of(0, 0, 0, 1, 2, 3),
      speeds: Float64Array.of(0.1, -0.2, 0.3, 0, 0, 0),
      rest: Float64Array.of(0, 0, 0, 1, 0, 0),
      memory: Float64Array.of(1, 2, 3, 4),
    };
    const handed = AutoMoviePhysicsLooseHanding.hand({ state: base, continues: false });
    assert.deepEqual(handed.part, base.part);
    assert.deepEqual([...handed.places], [...base.places]);
    assert.deepEqual([...handed.speeds], [...base.speeds]);
    assert.deepEqual([...handed.rest!], [...base.rest!]);
    assert.equal(handed.memory.length, 0);

    // Rescaling length and time preserves scaled places and speeds cleanly.
    const sL: number = 3.2;
    const sT: number = 1.6;
    const scaled: AutoMoviePhysicsLooseSimulation.IState = {
      part: base.part,
      places: Float64Array.from(base.places, (v) => v * sL),
      speeds: Float64Array.from(base.speeds, (v) => v * (sL / sT)),
      rest: Float64Array.from(base.rest!, (v) => v * sL),
      memory: new Float64Array(0),
    };
    const handedScaled = AutoMoviePhysicsLooseHanding.hand({ state: scaled, continues: true });
    assert.deepEqual([...handedScaled.places], [...scaled.places]);
    assert.deepEqual([...handedScaled.speeds], [...scaled.speeds]);
    assert.equal(handedScaled.memory.length, 0);
  });
});
