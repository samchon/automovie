import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMoviePhysicsLooseHanding } from "./AutoMoviePhysicsLooseHanding";
import type { AutoMoviePhysicsLooseSimulation } from "./AutoMoviePhysicsLooseSimulation";

describe("AutoMoviePhysicsLooseHanding.hand", (): void => {
  type IState = AutoMoviePhysicsLooseSimulation.IState;
  const base: IState = {
    part: { body: 4, link: null, loose: 1 },
    places: Float64Array.of(0, 0, 0, 1, 2, 3),
    speeds: Float64Array.of(0.1, -0.2, 0.3, 0, 0, 0),
    rest: Float64Array.of(0, 0, 0, 1, 0, 0),
    memory: Float64Array.of(0, 2, 3, 4),
  };
  function hand(state: IState, continues: boolean): IState {
    const handed = AutoMoviePhysicsLooseHanding.hand({ state, continues });
    assert.ok(handed.success);
    assert.equal(handed.warnings, undefined);
    return handed.value;
  }

  test("preserves places, speeds, and rest shape while clearing non-mesh request memory", (): void => {
    const handed = hand(base, false);
    assert.deepEqual(handed, { ...base, memory: new Float64Array(0) });

    // Rescaling length and time preserves scaled places and speeds cleanly.
    const sL: number = 3.2;
    const sT: number = 1.6;
    const scaled: IState = {
      part: base.part,
      places: Float64Array.from(base.places, (v) => v * sL),
      speeds: Float64Array.from(base.speeds, (v) => v * (sL / sT)),
      rest: Float64Array.from(base.rest!, (v) => v * sL),
      memory: new Float64Array(0),
    };
    assert.deepEqual(hand(scaled, true), scaled);
  });

  /** A cord of two points whose one piece was cut at its middle, and that waits for another cut at its end. */
  const mesh = {
    counts: [4, 4, 2, 1, 1, 2],
    cells: [0, 2, 3, 1],
    parents: [0, 0],
    points: [0, 0, 0, 1, 1, 1, 0, 1, 0, 0, 1, 0],
    weights: [1, 0, 0, 1, 0, 0, 0.75, 0.25, 0, 0.75, 0.25, 0],
    sides: [1, 1, -1, 0.5, 6],
    laid: [6],
    parted: [5, -1],
  };
  function pack(change: Partial<typeof mesh>): IState {
    const own: readonly number[] = Object.values({ ...mesh, ...change }).flat();
    return { ...base, places: new Float64Array(12), speeds: new Float64Array(12), memory: Float64Array.of(own.length, ...own, 8, 9) };
  }

  test("rejects an edited mesh index and restores both handoff modes without stale findings", () => {
    const state = pack({});
    const request = { state, continues: true };
    const first = hand(state, true);
    for (const corner of [4, 3]) {
      state.memory[9] = corner;
      for (const continues of [false, true]) {
        request.continues = continues;
        const result = AutoMoviePhysicsLooseHanding.hand(request);
        assert.deepEqual(result, AutoMoviePhysicsLooseHanding.hand({
          state: pack({ cells: [0, 2, corner, 1] }), continues,
        }));
        assert.equal(result.success, corner === 3);
        if (corner === 4) assert.equal(result.value.memory.length, 0);
        else if (continues) assert.deepEqual(result.value, first);
      }
      assert.deepEqual(first.memory, pack({}).memory.slice(0, -2));
    }
  });

  test("the points and cells of a cut stay, and its open sides only where the clock goes on", (): void => {
    const state = pack({});
    assert.deepEqual(hand(state, true).memory, state.memory.slice(0, -2));
    const alone = pack({ counts: [4, 4, 2, 0, 0, 0], sides: [], laid: [], parted: [] });
    assert.deepEqual(hand(state, false).memory, alone.memory.slice(0, -2));
  });

  test("a memory without a mesh that can be read is dropped and told, and the rest stays", (): void => {
    const { memory } = pack({});
    const damaged: Readonly<Record<string, Float64Array>> = {
      "no size": Float64Array.of(-1, 2, 3, 4),
      "a wrong size": Float64Array.of(1, 2, 3, 4),
      "a cut end": memory.slice(0, 9),
      "a part of a point": pack({ counts: [3.5, 4, 2, 1, 1, 5] }).memory,
      "cells of one point": pack({ counts: [4, 2, 4, 1, 1, 2], cells: [0, 2], parents: [0, 0, 0, 0] }).memory,
      "a corner behind the points": pack({ cells: [0, 2, 4, 1] }).memory,
      "a corner between points": pack({ cells: [0, 2, 2.5, 1] }).memory,
      "a cell before the first": pack({ parents: [0, -1] }).memory,
      "weights without a mean": pack({ weights: [1, 0, 0, 1, 0, 0, 0.75, 0.75, 0, 0.75, 0.25, 0] }).memory,
      "a side without a corner": pack({ sides: [1, 7, -1, 0.5, 6] }).memory,
      "half a statement": pack({ laid: [6.5] }).memory,
    };
    for (const [name, broken] of Object.entries(damaged))
      for (const continues of [true, false]) {
        const state: IState = { ...pack({}), memory: broken };
        const handed = AutoMoviePhysicsLooseHanding.hand({ state, continues });
        assert.ok(!handed.success, name);
        assert.deepEqual(handed.errors.map(({ kind, value }) => [kind, value]), [["conflict", [4, 1, broken.length]]], name);
        assert.deepEqual(handed.value, { ...state, memory: new Float64Array(0) }, name);
      }
  });

  test("links have no mesh, so theirs is dropped in silence", (): void => {
    const links: IState = { part: { body: 0, link: null, loose: 0 }, places: new Float64Array(14), speeds: new Float64Array(12), rest: null, memory: Float64Array.of(5, 6) };
    assert.deepEqual(hand(links, true), { ...links, memory: new Float64Array(0) });
    const root: IState = { ...links, part: { body: 0, link: null, loose: null } };
    assert.equal(hand(root, true).memory.length, 0);
  });
});
