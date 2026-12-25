import type { IAutoMovieResolvedRig, IAutoMovieStagedCurve } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { createFindingReport } from "../findings/createFindingReport";
import type { ILooseStep } from "./ILooseStep";
import { createState } from "./createState";
import { layStart } from "./layStart";
import { prepareLoose } from "./prepareLoose";
import { prepareSpan } from "./prepareSpan";
import { sweepMeshes } from "./sweepMeshes";

describe("sweepMeshes watch reuse and rebuild regression guard E", (): void => {
  function stillCurve(kind: IAutoMovieStagedCurve["kind"], values: readonly number[]): IAutoMovieStagedCurve {
    return {
      kind,
      width: values.length as 3 | 4,
      times: Float64Array.of(0, 10),
      coefficients: Float64Array.from(values.flatMap((v) => [v, 0, 0, 0])),
    };
  }

  function makeTriangleCase() {
    const rig: IAutoMovieResolvedRig = {
      rig: {
        type: "rig",
        id: "cloth",
        links: [{ id: "root", mass: null, solids: [] }],
        materials: [{ id: "linen" }],
        loose: [
          {
            type: "sheet",
            id: "sheet",
            triangles: Uint32Array.of(0, 1, 2),
            thickness: 0.002,
            density: 0.2,
            stretch: 1000,
            shear: 500,
            bend: 1e-5,
            material: "linen",
            damping: 0.1,
            rest: Float64Array.of(0, 0, 0, 0.2, 0, 0, 0, 0, 0.2),
            fixed: [{ link: "root", points: Uint32Array.of(0) }],
          },
        ],
      },
      digest: "cloth",
      links: [{ id: "root", parent: -1, last: 0, joint: -1, first: -1, count: 0 }],
      coordinates: [],
      sites: [],
      shares: [],
      couplings: [],
      ends: [],
      carriers: [],
      symmetries: [],
      mass: null,
    };
    const one = prepareLoose(createFindingReport("guardE-sweep"), {
      bodies: [
        {
          body: 0,
          rig,
          loose: [0],
          shape: [],
          pieces: {
            body: 0,
            interval: { start: 0, end: 1 },
            holder: -1,
            place: stillCurve("place", [0, 0, 0]),
            attitude: stillCurve("attitude", [0, 0, 0, 1]),
            coordinates: [],
            still: new Float64Array(0),
          },
        },
      ],
      led: [],
      holds: [],
      contacts: [],
      changes: [],
      laws: [],
      gravity: { x: 0, y: 0, z: 0 },
      tolerance: { distance: 0.001, angle: 0.1, time: 0.001 },
      interval: { start: 0, end: 1 / 60 },
      start: [],
      most: 1e9,
    });
    const state = createState(one, layStart(one, 0), 0, one.rest);
    const span = prepareSpan(one, 0, 1, state);
    return { one, span, state };
  }

  function makeDummyStep(state: ReturnType<typeof createState>, second: number, length: number): ILooseStep {
    return {
      second,
      length,
      state,
      touches: [],
      laps: [],
      unlapped: [],
      hits: [],
      strikes: [],
      loads: [],
      pushes: [],
      left: 0,
      way: 0,
      missed: 0,
      depth: 0,
      parted: [],
      dropped: [],
      snapped: [],
      loosened: [],
      freed: [],
    };
  }

  test("reuses watch under shared translation and rebuilds with fresh parity when relative motion exceeds slack", (): void => {
    const { one, span, state } = makeTriangleCase();
    const dt: number = 1 / 960;

    // Initial sweep builds watch1.
    const first = sweepMeshes(one, span, state, makeDummyStep(state, dt, dt), 0, null, { left: 1e9 }, false);
    const watch1 = first.watch;
    assert.ok(watch1 !== null);

    // Pure shared translation (+5 m in X on every vertex): relative displacement measureApart === 0 <= slack -> reuses watch1.
    const shiftedPlaces: Float64Array = first.step.state.places.slice();
    for (let k: number = 0; k < shiftedPlaces.length; k += 3) shiftedPlaces[k]! += 5;
    const shiftedState = { ...first.step.state, places: shiftedPlaces };
    const second = sweepMeshes(one, span, shiftedState, makeDummyStep(shiftedState, 2 * dt, dt), dt, watch1, { left: 1e9 }, false);
    assert.equal(second.watch, watch1, "shared rigid translation must reuse existing mesh watch");

    // Relative deformation exceeding watch1.slack (pull free vertex 2 by slack + 0.05 m) must rebuild watch and match fresh search.
    const deformedPlaces: Float64Array = first.step.state.places.slice();
    deformedPlaces[3 * 2 + 1]! += watch1.slack + 0.05;
    const deformedState = { ...first.step.state, places: deformedPlaces };
    const rebuilt = sweepMeshes(one, span, deformedState, makeDummyStep(deformedState, 2 * dt, dt), dt, watch1, { left: 1e9 }, false);
    const fresh = sweepMeshes(one, span, deformedState, makeDummyStep(deformedState, 2 * dt, dt), dt, null, { left: 1e9 }, false);
    assert.notEqual(rebuilt.watch, watch1, "relative motion beyond slack must rebuild watch");
    assert.deepEqual(rebuilt.step.state.places, fresh.step.state.places);
    assert.deepEqual(rebuilt.step.state.speeds, fresh.step.state.speeds);
  });
});
