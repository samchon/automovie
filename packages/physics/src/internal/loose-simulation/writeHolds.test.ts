import type {
  IAutoMovieResolvedRig,
  IAutoMovieStagedCurve,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { createFindingReport } from "../findings/createFindingReport";
import { HELD } from "./HELD";
import { createState } from "./createState";
import { layStart } from "./layStart";
import { prepareLoose } from "./prepareLoose";
import { prepareSpan } from "./prepareSpan";
import { stepLoose } from "./stepLoose";
import { writeHolds } from "./writeHolds";

describe("writeHolds pushed slot indexing and unilateral/bilateral row reactions", (): void => {
  const zero = { x: 0, y: 0, z: 0 };
  const still = { x: 0, y: 0, z: 0, w: 1 };
  const always = { start: -1, end: 100 };

  function curve(kind: IAutoMovieStagedCurve["kind"], values: readonly number[]): IAutoMovieStagedCurve {
    return {
      kind,
      width: values.length as 1 | 3 | 4,
      times: Float64Array.of(0, 100),
      coefficients: Float64Array.from(values.flatMap((v) => [v, 0, 0, 0])),
    };
  }

  function makeBoxRig(id: string): IAutoMovieResolvedRig {
    return {
      rig: {
        type: "rig",
        id,
        links: [{ id: "root", mass: { mass: 1, centre: zero, moments: { x: 0.01, y: 0.01, z: 0.01 }, products: zero }, solids: [] }],
        materials: [{ id: "stone", friction: 0.5, restitution: 0 }],
        loose: [],
      },
      digest: id,
      links: [{ id: "root", parent: -1, last: 0, joint: -1, first: -1, count: 0 }],
      coordinates: [],
      sites: [],
      shares: [],
      couplings: [],
      ends: [],
      carriers: [],
      symmetries: [],
      mass: 1,
    };
  }

  test("records exact pushed slot indices after nonempty directions prefix and across multiple holds with signed reactions", (): void => {
    // Hold 0: 1 direction row (z) + 1 held row (y=0) + 1 bounded row (x in [-0.1, 0.1]).
    // Hold 1: 2 direction rows (y, z) + 1 bounded row (x in [-0.05, 0.05]).
    const one = prepareLoose(createFindingReport("writeHolds-slots"), {
      bodies: [
        { body: 0, rig: makeBoxRig("b0"), loose: [], shape: [{ second: 0, centre: zero, inertia: Float64Array.of(0.01, 0.01, 0.01, 0, 0, 0), inner: zero }], pieces: null },
        { body: 1, rig: makeBoxRig("b1"), loose: [], shape: [{ second: 0, centre: zero, inertia: Float64Array.of(0.01, 0.01, 0.01, 0, 0, 0), inner: zero }], pieces: null },
      ],
      led: [
        { body: 9, link: 0, solid: null, material: null, move: { place: curve("place", [0, 0, 0]), attitude: curve("attitude", [0, 0, 0, 1]) } },
      ],
      holds: [
        {
          statement: 10,
          during: always,
          a: { type: "link", body: 0, link: 0, at: { position: zero, rotation: still } },
          b: { type: "link", body: 9, link: 0, at: { position: zero, rotation: still } },
          directions: Float64Array.of(0, 0, 1),
          turns: false,
          rows: [
            { axis: 1, least: curve("scalar", [0]), most: curve("scalar", [0]) },
            { axis: 0, least: curve("scalar", [-0.1]), most: curve("scalar", [0.1]) },
          ],
          breaks: null,
        },
        {
          statement: 11,
          during: always,
          a: { type: "link", body: 1, link: 0, at: { position: zero, rotation: still } },
          b: { type: "link", body: 9, link: 0, at: { position: zero, rotation: still } },
          directions: Float64Array.of(0, 1, 0, 0, 0, 1),
          turns: false,
          rows: [
            { axis: 0, least: curve("scalar", [-0.05]), most: curve("scalar", [0.05]) },
          ],
          breaks: null,
        },
      ],
      contacts: [],
      changes: [],
      laws: [],
      gravity: zero,
      tolerance: { distance: 0.001, angle: 0.1, time: 0.001 },
      interval: { start: 0, end: 0.1 },
      start: [],
      most: 1e8,
    });
    const baseState = createState(one, layStart(one, 0), 0, one.rest);
    const span = prepareSpan(one, 0, 0.1, baseState);
    const system = span.arrange([]);
    const baseSlot0: number = one.lengths.length + HELD * 0;
    const baseSlot1: number = one.lengths.length + HELD * 1;
    // Expected pushed slots: hold 0 row index = 1 (directions) + 1 (rows[1]) = 2; hold 1 row index = 2 (directions) + 0 (rows[0]) = 2.
    const slot0Pushed: number = baseSlot0 + 2;
    const slot1Pushed: number = baseSlot1 + 2;

    // 1. Free inside bounds: no pushed slots, zero pull on bounded rows.
    {
      const states = baseState.rigids.slice();
      states[0] = 0.02;
      states[13] = -0.02;
      const out = writeHolds(one, system, baseState.places, states, baseState, new Float64Array(baseState.pulls.length), 0, 1 / 480);
      assert.deepEqual(out.pushed, []);
    }

    // 2. Pushed-low on hold 0 (x = -0.15 < -0.1) and pushed-high on hold 1 (x = +0.12 > +0.05).
    {
      const states = baseState.rigids.slice();
      states[0] = -0.15;
      states[13] = 0.12;
      const out = writeHolds(one, system, baseState.places, states, baseState, new Float64Array(baseState.pulls.length), 0, 1 / 480);
      assert.deepEqual(out.pushed, [slot0Pushed, slot1Pushed]);
    }

    // 3. Solve a single step for pushed-low vs pushed-high and verify opposite-signed reactions & zero slack load.
    const dt: number = 1 / 480;
    const lowState = { ...baseState, rigids: baseState.rigids.slice() };
    lowState.rigids[0] = -0.12; // below -0.1
    lowState.rigids[13] = 0; // slack inside [-0.05, 0.05]
    const lowStep = stepLoose(one, span, lowState, 0, dt, false, { left: 1e8 });
    assert.ok(lowStep !== null);
    assert.ok(lowStep.state.pulls[slot0Pushed]! < 0, `pushed-low pull should push +X (negative pull), got ${lowStep.state.pulls[slot0Pushed]}`);
    assert.equal(lowStep.state.pulls[slot1Pushed], 0, "slack row carries zero load");

    const highState = { ...baseState, rigids: baseState.rigids.slice() };
    highState.rigids[0] = 0.12; // above +0.1
    highState.rigids[13] = 0;
    const highStep = stepLoose(one, span, highState, 0, dt, false, { left: 1e8 });
    assert.ok(highStep !== null);
    assert.ok(highStep.state.pulls[slot0Pushed]! > 0, `pushed-high pull should push -X (positive pull), got ${highStep.state.pulls[slot0Pushed]}`);
    assert.equal(highStep.state.pulls[slot1Pushed], 0, "slack row carries zero load");
  });
});
