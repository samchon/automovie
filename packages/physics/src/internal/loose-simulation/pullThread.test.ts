import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { ILooseSweep } from "./ILooseSweep";
import type { ILooseThread } from "./ILooseThread";
import type { ILooseThreadMatter } from "./ILooseThreadMatter";
import type { IThreadScratch } from "./IThreadScratch";
import { pullThread } from "./pullThread";

describe("pullThread XPBD compliance, accumulation, closed loops, and retardation", (): void => {
  function makeSweep(places: Float64Array, before: Float64Array, lightness: Float64Array, length: number): ILooseSweep {
    return {
      length,
      places,
      before,
      lightness,
      forces: new Float64Array(places.length),
      states: new Float64Array(0),
      inerts: new Float64Array(0),
      thrusts: new Float64Array(0),
      moved: new Float64Array(0),
    };
  }

  test("computes exact XPBD lambda = 0.25 on unit stretched edge and leaves accumulated repeat unchanged", (): void => {
    // One unit edge stretched to 1.25, h = 0.5, equal unit inverse masses (1, 1), compliance = 0.5, no wear/lag:
    // lambda = 0.25 / (0.5 + 2 * 0.5^2) = 0.25 / 1.0 = 0.25.
    const places = Float64Array.of(0, 0, 0, 1.25, 0, 0);
    const before = places.slice();
    const lightness = Float64Array.of(1, 1);
    const sweep = makeSweep(places, before, lightness, 0.5);
    const thread: ILooseThread = {
      points: [0, 1],
      lengths: [1],
      areas: [1],
      facets: [[0]],
      across: false,
      closed: false,
    };
    const matter: ILooseThreadMatter = {
      gives: Float64Array.of(0.5),
      retardations: Float64Array.of(0),
      wear: Float64Array.of(0),
    };
    const accum = Float64Array.of(0);
    pullThread(sweep, thread, 0, matter, accum, false);
    assert.ok(Math.abs(accum[0]! - 0.25) < 1e-12, `expected lambda=0.25, got ${accum[0]}`);
    // Equal and opposite forces: F0 = +0.25, F1 = -0.25.
    assert.ok(Math.abs(sweep.forces[0]! - 0.25) < 1e-12);
    assert.ok(Math.abs(sweep.forces[3]! + 0.25) < 1e-12);
    assert.ok(Math.abs(sweep.forces[0]! + sweep.forces[3]!) < 1e-12);

    // Repeat with accumulated lambda: adds zero force and zero movement.
    const placesAfterFirst = sweep.places.slice();
    const forcesAfterFirst = sweep.forces.slice();
    pullThread(sweep, thread, 0, matter, accum, false);
    assert.ok(Math.abs(accum[0]! - 0.25) < 1e-12);
    for (let k: number = 0; k < sweep.places.length; ++k) {
      assert.ok(Math.abs(sweep.places[k]! - placesAfterFirst[k]!) < 1e-12);
      assert.ok(Math.abs(sweep.forces[k]! - forcesAfterFirst[k]!) < 1e-12);
    }
  });

  test("handles fixed end, closed loop, and nonzero retardation at rest vs in motion", (): void => {
    // 1. Fixed end (lightness = [0, 1]): pinned point does not move; free point absorbs full correction.
    {
      const places = Float64Array.of(0, 0, 0, 1.25, 0, 0);
      const sweep = makeSweep(places, places.slice(), Float64Array.of(0, 1), 0.5);
      const thread: ILooseThread = { points: [0, 1], lengths: [1], areas: [1], facets: [[0]], across: false, closed: false };
      const matter: ILooseThreadMatter = { gives: Float64Array.of(0.5), retardations: Float64Array.of(0), wear: Float64Array.of(0) };
      const out = pullThread(sweep, thread, 0, matter);
      // lambda = 0.25 / (0.5 + 0.25 * 1) = 1/3
      assert.ok(Math.abs(out[0]! - 1 / 3) < 1e-12);
      assert.equal(sweep.places[0], 0);
      assert.ok(Math.abs(sweep.places[3]! - (1.25 - 0.25 * (1 / 3))) < 1e-12);
    }

    // 2. Closed 3-edge equilateral triangle loop stretched uniformly by 1.2x: equal pulls on all 3 edges, zero net force.
    {
      const s: number = 1.2;
      const h: number = (Math.sqrt(3) / 2) * s;
      const places = Float64Array.of(0, 0, 0, s, 0, 0, s / 2, h, 0);
      const sweep = makeSweep(places, places.slice(), Float64Array.of(1, 1, 1), 0.1);
      const thread: ILooseThread = {
        points: [0, 1, 2],
        lengths: [1, 1, 1],
        areas: [1, 1, 1],
        facets: [[0], [0], [0]],
        across: false,
        closed: true,
      };
      const matter: ILooseThreadMatter = {
        gives: Float64Array.of(0.01, 0.01, 0.01),
        retardations: Float64Array.of(0, 0, 0),
        wear: Float64Array.of(0, 0, 0),
      };
      const out = pullThread(sweep, thread, 0, matter);
      assert.ok(out[0]! > 0 && Math.abs(out[0]! - out[1]!) < 1e-12 && Math.abs(out[1]! - out[2]!) < 1e-12);
      const sumFx: number = sweep.forces[0]! + sweep.forces[3]! + sweep.forces[6]!;
      const sumFy: number = sweep.forces[1]! + sweep.forces[4]! + sweep.forces[7]!;
      assert.ok(Math.hypot(sumFx, sumFy) < 1e-12, "closed loop conserves total force");
    }

    // 3. Retardation: during static settling (`settles = true`), nonzero retardation matches zero retardation;
    // in dynamic motion (`settles = false`, places != before), retardation produces a distinct viscous lag force.
    {
      const thread: ILooseThread = { points: [0, 1], lengths: [1], areas: [1], facets: [[0]], across: false, closed: false };
      const before = Float64Array.of(0, 0, 0, 1.0, 0, 0);
      const moved = Float64Array.of(0, 0, 0, 1.2, 0, 0);
      const mZero: ILooseThreadMatter = { gives: Float64Array.of(0.2), retardations: Float64Array.of(0), wear: Float64Array.of(0) };
      const mLag: ILooseThreadMatter = { gives: Float64Array.of(0.2), retardations: Float64Array.of(0.05), wear: Float64Array.of(0) };

      const sRest0 = makeSweep(moved.slice(), before.slice(), Float64Array.of(1, 1), 0.1);
      const sRestLag = makeSweep(moved.slice(), before.slice(), Float64Array.of(1, 1), 0.1);
      const r0 = pullThread(sRest0, thread, 0, mZero, undefined, true);
      const rLag = pullThread(sRestLag, thread, 0, mLag, undefined, true);
      assert.ok(Math.abs(r0[0]! - rLag[0]!) < 1e-12, "settles=true ignores Kelvin-Voigt retardation");

      const sDyn0 = makeSweep(moved.slice(), before.slice(), Float64Array.of(1, 1), 0.1);
      const sDynLag = makeSweep(moved.slice(), before.slice(), Float64Array.of(1, 1), 0.1);
      const d0 = pullThread(sDyn0, thread, 0, mZero, undefined, false);
      const dLag = pullThread(sDynLag, thread, 0, mLag, undefined, false);
      assert.ok(dLag[0]! > d0[0]! + 1e-3, `dynamic retardation should increase pull: lag=${dLag[0]} vs zero=${d0[0]}`);
    }
  });

  test("retains all nine scratch buffer identities below high water, matches fresh with poisoned scratch, and isolates returned pulls", (): void => {
    const scratch: IThreadScratch = {
      lags: new Float64Array(6).fill(777),
      gives: new Float64Array(6).fill(777),
      ways: new Float64Array(18).fill(777),
      whole: new Float64Array(6).fill(777),
      beside: new Float64Array(6).fill(777),
      right: new Float64Array(6).fill(777),
      rim: new Float64Array(6).fill(777),
      pivots: new Float64Array(6).fill(777),
      pulls: new Float64Array(6).fill(777),
    };
    const refs = { ...scratch };

    // Sequence: long closed (4 edges) -> short open (1 edge) -> collapsed/pinned (2 edges) -> long closed (4 edges).
    const cases: readonly { readonly places: Float64Array; readonly lightness: Float64Array; readonly thread: ILooseThread; readonly matter: ILooseThreadMatter }[] = [
      {
        places: Float64Array.of(0, 0, 0, 1.2, 0, 0, 1.2, 1.2, 0, 0, 1.2, 0),
        lightness: Float64Array.of(1, 1, 1, 1),
        thread: { points: [0, 1, 2, 3], lengths: [1, 1, 1, 1], areas: [1, 1, 1, 1], facets: [[0], [0], [0], [0]], across: false, closed: true },
        matter: { gives: Float64Array.of(0.1, 0.1, 0.1, 0.1), retardations: Float64Array.of(0, 0, 0, 0), wear: Float64Array.of(0, 0, 0, 0) },
      },
      {
        places: Float64Array.of(0, 0, 0, 1.3, 0, 0),
        lightness: Float64Array.of(1, 1),
        thread: { points: [0, 1], lengths: [1], areas: [1], facets: [[0]], across: false, closed: false },
        matter: { gives: Float64Array.of(0.2), retardations: Float64Array.of(0), wear: Float64Array.of(0) },
      },
      {
        places: Float64Array.of(0, 0, 0, 0, 0, 0, 0, 0, 0),
        lightness: Float64Array.of(0, 0, 0),
        thread: { points: [0, 1, 2], lengths: [1, 1], areas: [1, 1], facets: [[0], [0]], across: false, closed: false },
        matter: { gives: Float64Array.of(0.1, 0.1), retardations: Float64Array.of(0, 0), wear: Float64Array.of(0, 0) },
      },
    ];

    const outputs: Float64Array[] = [];
    for (const c of [...cases, cases[0]!]) {
      const sScratch = makeSweep(c.places.slice(), c.places.slice(), c.lightness, 0.1);
      const sFresh = makeSweep(c.places.slice(), c.places.slice(), c.lightness, 0.1);
      const outScratch = pullThread(sScratch, c.thread, 0, c.matter, undefined, false, scratch);
      const outFresh = pullThread(sFresh, c.thread, 0, c.matter, undefined, false);
      assert.deepEqual(outScratch, outFresh);
      assert.deepEqual(sScratch.places, sFresh.places);
      assert.deepEqual(sScratch.forces, sFresh.forces);
      assert.notEqual(outScratch, scratch.pulls, "without accum, returned pulls must be independent of scratch");
      outputs.push(outScratch);
    }
    // Verify all 9 buffers retained identity below high water (6 >= 4).
    assert.equal(scratch.lags, refs.lags);
    assert.equal(scratch.gives, refs.gives);
    assert.equal(scratch.ways, refs.ways);
    assert.equal(scratch.whole, refs.whole);
    assert.equal(scratch.beside, refs.beside);
    assert.equal(scratch.right, refs.right);
    assert.equal(scratch.rim, refs.rim);
    assert.equal(scratch.pivots, refs.pivots);
    assert.equal(scratch.pulls, refs.pulls);
    // Earlier returned pulls remain uncorrupted by later calls.
    assert.deepEqual(outputs[0], outputs[3]);

    // With accum, returns the exact same accum object.
    const c0 = cases[0]!;
    const accum = new Float64Array(4);
    const returned = pullThread(makeSweep(c0.places.slice(), c0.places.slice(), c0.lightness, 0.1), c0.thread, 0, c0.matter, accum, false, scratch);
    assert.equal(returned, accum);
  });
});
