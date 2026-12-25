import type { IAutoMovieResolvedRig, IAutoMovieStagedCurve } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { createFindingReport } from "../findings/createFindingReport";
import { WATCHED } from "./WATCHED";
import { comeToRest } from "./comeToRest";
import { createState } from "./createState";
import { layStart } from "./layStart";
import { prepareLoose } from "./prepareLoose";
import { prepareSpan } from "./prepareSpan";
import { settleLoose } from "./settleLoose";

describe("comeToRest and settleLoose rest-horizon regression guard A", (): void => {
  const zero = { x: 0, y: 0, z: 0 };

  function stillCurve(kind: IAutoMovieStagedCurve["kind"], values: readonly number[]): IAutoMovieStagedCurve {
    return {
      kind,
      width: values.length as 3 | 4,
      times: Float64Array.of(0, 100),
      coefficients: Float64Array.from(values.flatMap((v) => [v, 0, 0, 0])),
    };
  }

  function makePinnedTriangleCase(settling?: number) {
    const clothRig: IAutoMovieResolvedRig = {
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
            thickness: 0.001,
            density: 0.2,
            stretch: 1000,
            shear: 500,
            bend: 1e-5,
            material: "linen",
            damping: 0.1,
            rest: Float64Array.of(0, 0, 0, 1, 0, 0, 0, 0, 1),
            fixed: [{ link: "root", points: Uint32Array.of(0, 1, 2) }],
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
    const one = prepareLoose(createFindingReport("guardA-mesh"), {
      bodies: [
        {
          body: 0,
          rig: clothRig,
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
      gravity: zero,
      tolerance: { distance: 0.001, angle: 0.1, time: 0.001 },
      interval: { start: 0, end: 1 / 60 },
      start: "settled",
      ...(settling !== undefined && { settling }),
      most: 1e9,
    });
    const state = createState(one, layStart(one, 0), 0, one.rest);
    const span = prepareSpan(one, 0, 2, state);
    return { one, span, state };
  }

  function makeStillRigidCase() {
    const rigidRig: IAutoMovieResolvedRig = {
      rig: {
        type: "rig",
        id: "box",
        links: [{ id: "root", mass: { mass: 1, centre: zero, moments: { x: 0.01, y: 0.01, z: 0.01 }, products: zero }, solids: [] }],
        materials: [],
      },
      digest: "box",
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
    const one = prepareLoose(createFindingReport("guardA-rigid"), {
      bodies: [{ body: 0, rig: rigidRig, loose: [], shape: [{ second: 0, centre: zero, inertia: Float64Array.of(0.01, 0.01, 0.01, 0, 0, 0), inner: zero }], pieces: null }],
      led: [],
      holds: [],
      contacts: [],
      changes: [],
      laws: [],
      gravity: zero,
      tolerance: { distance: 0.001, angle: 0.1, time: 0.001 },
      interval: { start: 0, end: 1 / 60 },
      start: "settled",
      most: 1e9,
    });
    const state = createState(one, layStart(one, 0), 0, one.rest);
    const span = prepareSpan(one, 0, 2, state);
    return { one, span, state };
  }

  test("regression guard A: still mesh triangle confirms rest at 8 frames (STAYS=1/8 s), 7 is insufficient, and longer horizons add no frames", (): void => {
    const { one, span, state } = makePinnedTriangleCase();
    const STAYS: number = 1 / 8;

    // 7 frames (< 1/8 s) cannot confirm rest.
    const tooShort = comeToRest(one, span, state, 0, { shuts: 0, longest: 7 / 60, way: 0.001, lasts: STAYS }, { left: 1e9 });
    assert.equal(tooShort.frames.length, 7);
    assert.notEqual(tooShort.moves, null);

    // 0.5 s default horizon and 2.0 s extended horizon both exit at exactly 8 frames (end = 8/60).
    for (const longest of [0.5, 2.0]) {
      const rest = comeToRest(one, span, state, 0, { shuts: 0, longest, way: 0.001, lasts: STAYS }, { left: 1e9 });
      assert.equal(rest.moves, null);
      assert.equal(rest.since, 0);
      assert.equal(rest.frames.length, 8);
      assert.ok(Math.abs(rest.frames[rest.frames.length - 1]!.end - 8 / 60) < 1e-12);
    }

    // Integration check through settleLoose: still mesh uses actual STAYS=1/8 s bound and spends only 8 frames of budget,
    // regardless of whether settling horizon is 0.5 s or 2.0 s.
    const budgetShort = { left: 1e9 };
    const budgetLong = { left: 1e9 };
    const settledShort = settleLoose(makePinnedTriangleCase(0.5).one, budgetShort);
    const settledLong = settleLoose(makePinnedTriangleCase(2.0).one, budgetLong);
    assert.equal(1e9 - budgetShort.left, 1e9 - budgetLong.left, "longer settling horizon must add zero work for a still mesh");
    assert.deepEqual(settledShort.places, settledLong.places);

    // Non-mesh confirmation window is WATCHED = 1/2 s (30 frames at 60 Hz).
    assert.equal(WATCHED, 0.5);
    const rigid = makeStillRigidCase();
    const rigidRest = comeToRest(rigid.one, rigid.span, rigid.state, 0, { shuts: 0, longest: 2, way: 0.001, lasts: WATCHED }, { left: 1e9 });
    assert.equal(rigidRest.moves, null);
    assert.equal(rigidRest.since, 0);
    assert.equal(rigidRest.frames.length, 30);
  });

  test("regression guard A: disturbance above way on frame 7 resets confirmation to frame 15 while sub-threshold drift does not", (): void => {
    const STAYS: number = 1 / 8;
    const way: number = 0.001;
    // Build a pinned triangle whose pinned point 0 steps abruptly by `jump` at t = 6.5/60 (during frame 7, i.e. [6/60, 7/60]).
    const runWithStepAtFrame7 = (jump: number) => {
      const clothRig: IAutoMovieResolvedRig = {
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
              thickness: 0.001,
              density: 0.2,
              stretch: 1000,
              shear: 500,
              bend: 1e-5,
              material: "linen",
              damping: 0.1,
              rest: Float64Array.of(0, 0, 0, 1, 0, 0, 0, 0, 1),
              fixed: [{ link: "root", points: Uint32Array.of(0, 1, 2) }],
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
      const stepTime: number = 6.5 / 60;
      const moveCurve: IAutoMovieStagedCurve = {
        kind: "place",
        width: 3,
        times: Float64Array.of(0, stepTime, 10),
        coefficients: Float64Array.of(
          0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
          jump, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
        ),
      };
      const one = prepareLoose(createFindingReport("guardA-disturb"), {
        bodies: [
          {
            body: 0,
            rig: clothRig,
            loose: [0],
            shape: [],
            pieces: {
              body: 0,
              interval: { start: 0, end: 1 },
              holder: -1,
              place: moveCurve,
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
        gravity: zero,
        tolerance: { distance: 0.001, angle: 0.1, time: 0.001 },
        interval: { start: 0, end: 1 / 60 },
        start: "settled",
        most: 1e9,
      });
      const state = createState(one, layStart(one, 0), 0, one.rest);
      const span = prepareSpan(one, 0, 1, state);
      return comeToRest(one, span, state, 0, { shuts: 0, longest: 0.5, way, lasts: STAYS }, { left: 1e9 });
    };

    // Sub-threshold shift (0.5 * way) must not reset `since` and still confirms at 8 frames.
    const tiny = runWithStepAtFrame7(0.5 * way);
    assert.equal(tiny.moves, null);
    assert.equal(tiny.since, 0);
    assert.equal(tiny.frames.length, 8);

    // Above-threshold shift (2 * way) on frame 7 resets `since` to 7/60 and confirms 8 frames later at frame 15.
    const disturbed = runWithStepAtFrame7(2 * way);
    assert.equal(disturbed.moves, null);
    assert.ok(Math.abs(disturbed.since - 7 / 60) < 1e-12);
    assert.equal(disturbed.frames.length, 15);
  });
});
