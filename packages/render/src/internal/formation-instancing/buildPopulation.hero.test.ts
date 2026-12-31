import { AutoMovieGeometryPopulationRuntime } from "@automovie/geometry";
import type { IAutoMovieFormationSlotState } from "@automovie/interface";
import assert from "node:assert/strict";
import * as THREE from "three";
import { describe, test } from "vitest";

import { AutoMovieRenderPopulation } from "../../index";
import { createFormationShadowInputs } from "../test/render/createFormationShadowInputs";

const UNTURNED = { x: 0, y: 0, z: 0, w: 1 };
const present: IAutoMovieFormationSlotState = { present: true, offset: { x: 0, y: 0, z: 0 }, facingOffsetDeg: 0 };

/**
 * Five members in a row. One hero replaces slot 1 for the whole shot and another
 * slot 3 on [1, 2). The design hides slot 4. With `cued`, a cue takes slot 3 out
 * from 1.75 seconds on.
 */
function prepare(cued: boolean) {
  const input = createFormationShadowInputs(1, false);
  const xs: readonly number[] = [-4, -2, 0, 2, 4];
  const population = AutoMovieGeometryPopulationRuntime.materializeCompiledPopulation({
    projectionRadii: new Map([["box", 0.1]]),
    population: {
      id: "row", model: "box", count: xs.length, facingDeg: 0, seed: 7, anchor: { x: 0, y: 0, z: 0 },
      layout: {
        kind: "explicit",
        transforms: xs.map((x, slot) => ({
          id: `m${slot}`, translation: { x, y: 0, z: 0 }, rotation: UNTURNED, scale: { x: 1, y: 1, z: 1 },
          visible: slot !== 4,
        })),
      },
      heroes: [{ slot: 1, actor: "always" }, { slot: 3, actor: "guest", from: 1, to: 2 }],
    },
  });
  const [always, guest] = [new THREE.Group(), new THREE.Group()];
  always.position.x = xs[1]!;
  guest.position.x = xs[3]!;
  const runtime = AutoMovieRenderPopulation.buildPopulation({
    ...input,
    population,
    heroObjects: new Map([["always", always], ["guest", guest]]),
    slotMotions: cued
      ? [{
          id: "leave", formation: "row", slots: [3], start: 1.5, end: 1.75, easing: "linear",
          from: present, to: { ...present, present: false },
        }]
      : [],
  });
  const camera = new THREE.PerspectiveCamera(60, 1, 0.1, 20);
  camera.position.z = 10;
  return {
    runtime,
    /** Members shown, off the picture, removed and hidden, then the heroes shown and stated. */
    count(second: number, away: boolean = false): readonly number[] {
      camera.lookAt(0, 0, away ? 20 : 0);
      runtime.update(camera, 720, second);
      const { visible, culled, removed, hidden, visibleHeroes, heroes } = runtime.stats;
      const shown: number = Object.values(visible).reduce((sum, n) => sum + n, 0);
      assert.equal(shown + culled + removed + hidden, population.anonymousCount, `at ${second}`);
      assert.deepEqual([always.visible, guest.visible], [!away, !away && second >= 1 && second < 2], `at ${second}`);
      return [shown, culled, removed, hidden, visibleHeroes, heroes];
    },
  };
}

describe("statistics of a timed hero", (): void => {
  test("counts the member as removed while its hero stands, in either direction of the clock", (): void => {
    const { runtime, count } = prepare(false);
    const seconds: readonly number[] = [0, 0.99, 1, 1.99, 2, 5];
    try {
      for (const t of [...seconds, ...[...seconds].reverse()])
        assert.deepEqual(count(t), t >= 1 && t < 2 ? [2, 0, 1, 1, 2, 2] : [3, 0, 0, 1, 1, 2], `at ${t}`);
    } finally {
      runtime.dispose();
    }
  });

  test("counts it apart from the members outside the picture", (): void => {
    const { runtime, count } = prepare(false);
    try {
      assert.deepEqual(count(1.5, true), [0, 2, 1, 1, 0, 2]);
      assert.deepEqual(count(2.5, true), [0, 3, 0, 1, 0, 2]);
      assert.deepEqual(count(1.5), [2, 0, 1, 1, 2, 2]);
    } finally {
      runtime.dispose();
    }
  });

  test("counts it once when a cue has taken it out too, and keeps it out after the hero", (): void => {
    const { runtime, count } = prepare(true);
    try {
      for (const [t, expected] of [
        [0.5, [3, 0, 0, 1, 1, 2]],
        [1.6, [2, 0, 1, 1, 2, 2]],
        [1.9, [2, 0, 1, 1, 2, 2]],
        [2, [2, 0, 1, 1, 1, 2]],
        [0.5, [3, 0, 0, 1, 1, 2]],
      ] as const)
        assert.deepEqual(count(t), expected, `at ${t}`);
    } finally {
      runtime.dispose();
    }
  });
});
