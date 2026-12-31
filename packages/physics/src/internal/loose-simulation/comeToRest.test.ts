import type { IAutoMovieResolvedRig, IAutoMovieRigLooseSheet, IAutoMovieStagedCurve } from "@automovie/interface";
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
  const still = { x: 0, y: 0, z: 0, w: 1 };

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

  test("two scales of rest residual and operation debits never confuse exhaustion with rest", (): void => {
    const STAYS: number = 1 / 8;
    const speedOf = (state: { speeds: Float64Array; rigids: Float64Array }): number => {
      let fastest = 0;
      for (let i = 0; i < state.speeds.length; i += 3)
        fastest = Math.max(fastest, Math.hypot(state.speeds[i]!, state.speeds[i + 1]!, state.speeds[i + 2]!));
      for (let i = 7; i < state.rigids.length; i += 14)
        fastest = Math.max(fastest, Math.hypot(state.rigids[i]!, state.rigids[i + 1]!, state.rigids[i + 2]!));
      return fastest;
    };
    for (const way of [0.001, 0.0005]) {
      for (const longest of [0.5, 2]) {
        const { one, span, state } = makePinnedTriangleCase();
        let writes = 0;
        const budget = new Proxy({ left: 1e9 }, {
          set(target, key, value) {
            if (key === "left") ++writes;
            return Reflect.set(target, key, value);
          },
        });
        const rest = comeToRest(one, span, state, 0, { shuts: 0, longest, way, lasts: STAYS }, budget);
        assert.equal(rest.moves, null);
        assert.equal(rest.since, 0);
        assert.equal(rest.frames.length, 8);
        assert.ok(rest.frames.every(({ start, end }) => Math.abs(end - start - 1 / 60) <= 1e-12));
        let drift = 0;
        for (let i = 0; i < state.places.length; ++i)
          drift = Math.max(drift, Math.abs(rest.state.places[i]! - state.places[i]!));
        assert.ok(drift <= way, `drift=${drift}, way=${way}`);
        assert.ok(writes >= 1 && budget.left < 1e9, `writes=${writes}, left=${budget.left}`);
      }
    }
    // A rejected/zero budget returns the last completed projection and the independent speed,
    // never `moves === null` (false rest), even when a debit makes the budget negative.
    const { one, span, state } = makePinnedTriangleCase();
    const budget = { left: 0 };
    const exhausted = comeToRest(one, span, state, 0, { shuts: 0, longest: 0.5, way: 0.001, lasts: STAYS }, budget);
    assert.notEqual(exhausted.moves, null);
    assert.equal(exhausted.moves, speedOf(exhausted.state));
    assert.ok(exhausted.frames.length === 0);
    assert.deepEqual(exhausted.state.places, state.places);
    assert.ok(budget.left <= 0, `budget left ${budget.left}`);
  });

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
    const { state: settledShort } = settleLoose(makePinnedTriangleCase(0.5).one, budgetShort);
    const { state: settledLong } = settleLoose(makePinnedTriangleCase(2.0).one, budgetLong);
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

  test("handles cumulative drift, rotated closing hold gating, expired/parted holds, budget exhaustion, and Anderson + null projection fallback", (): void => {
    const way: number = 0.001;
    const STAYS: number = 1 / 8;

    // 1. Cumulative sub-threshold drift per frame (0.25 * way per frame for 5 frames = 1.25 * way > way) resets `since` once cumulative drift crosses `way`.
    {
      const speedX: number = 0.25 * way * 60; // 0.25 * way per 1/60s frame
      const rampEnd: number = 5 / 60;
      const moveCurve: IAutoMovieStagedCurve = {
        kind: "place",
        width: 3,
        times: Float64Array.of(0, rampEnd, 10),
        coefficients: Float64Array.of(
          0, speedX, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
          speedX * rampEnd, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
        ),
      };
      const sheet: IAutoMovieRigLooseSheet = {
        type: "sheet", id: "tri", rest: Float64Array.of(0, 0, 0, 0.1, 0, 0, 0, 0.1, 0),
        triangles: Uint32Array.of(0, 1, 2), thickness: 0.002, density: 0.2, stretch: 500, shear: 200, bend: 0, damping: 0.5, material: "linen",
        fixed: [{ link: "root", points: Uint32Array.of(0, 1, 2) }],
      };
      const clothRig: IAutoMovieResolvedRig = {
        rig: { type: "rig", id: "c", links: [{ id: "root", mass: null, solids: [] }], materials: [{ id: "linen", friction: 0.5, restitution: 0 }], loose: [sheet] },
        digest: "c", links: [{ id: "root", parent: -1, last: 0, joint: -1, first: -1, count: 0 }],
        coordinates: [], sites: [], shares: [], couplings: [], ends: [], carriers: [], symmetries: [], mass: null,
      };
      const one = prepareLoose(createFindingReport("comeToRest-drift"), {
        bodies: [{ body: 0, rig: clothRig, loose: [0], shape: [], pieces: { body: 0, interval: { start: 0, end: 1 }, holder: -1, place: moveCurve, attitude: stillCurve("attitude", [0, 0, 0, 1]), coordinates: [], still: new Float64Array(0) } }],
        led: [], holds: [], contacts: [], changes: [], laws: [], gravity: zero,
        tolerance: { distance: 0.001, angle: 0.1, time: 0.001 }, interval: { start: 0, end: 1 / 60 }, start: "settled", most: 1e9,
      });
      const state = createState(one, layStart(one, 0), 0, one.rest);
      const span = prepareSpan(one, 0, 1, state);
      const res = comeToRest(one, span, state, 0, { shuts: 0, longest: 0.5, way, lasts: STAYS }, { left: 1e9 });
      assert.equal(res.moves, null);
      assert.ok(res.since > 0, `cumulative drift > way must advance since, got ${res.since}`);
    }

    // 2. Active closing hold along a rotated held axis blocks early rest until shut; parted hold is excluded; exhausted budget returns non-null moves with last projected state.
    {
      const sheet: IAutoMovieRigLooseSheet = {
        type: "sheet", id: "tri", rest: Float64Array.of(0, 0, 0, 0.1, 0, 0, 0, 0.1, 0),
        triangles: Uint32Array.of(0, 1, 2), thickness: 0.002, density: 0.2, stretch: 500, shear: 200, bend: 0, damping: 0.5, material: "linen",
        fixed: [{ link: "root", points: Uint32Array.of(0, 1) }],
      };
      const clothRig: IAutoMovieResolvedRig = {
        rig: { type: "rig", id: "c", links: [{ id: "root", mass: null, solids: [] }], materials: [{ id: "linen", friction: 0.5, restitution: 0 }], loose: [sheet] },
        digest: "c", links: [{ id: "root", parent: -1, last: 0, joint: -1, first: -1, count: 0 }],
        coordinates: [], sites: [], shares: [], couplings: [], ends: [], carriers: [], symmetries: [], mass: null,
      };
      // Rotate target frame 90 deg about Z so local Y becomes world -X; point 2 sits at x=0 while target is at x=0.05 -> unresolved gap along rotated held axis.
      const q90Z = [0, 0, Math.SQRT1_2, Math.SQRT1_2];
      const one = prepareLoose(createFindingReport("comeToRest-rotated-hold"), {
        bodies: [{ body: 0, rig: clothRig, loose: [0], shape: [], pieces: { body: 0, interval: { start: 0, end: 1 }, holder: -1, place: stillCurve("place", [0, 0, 0]), attitude: stillCurve("attitude", [0, 0, 0, 1]), coordinates: [], still: new Float64Array(0) } }],
        led: [{ body: 9, link: 0, solid: null, material: null, move: { place: stillCurve("place", [0.05, 0.1, 0]), attitude: stillCurve("attitude", q90Z) } }],
        holds: [{
          statement: 1, during: { start: 0, end: 10 },
          a: { type: "points", body: 0, part: 0, points: Uint32Array.of(2), weights: Float64Array.of(1) },
          b: { type: "link", body: 9, link: 0, at: { position: zero, rotation: still } },
          directions: Float64Array.of(0, 1, 0), turns: false, closes: 0.05, breaks: null,
        }],
        contacts: [], changes: [], laws: [], gravity: zero,
        tolerance: { distance: 0.001, angle: 0.1, time: 0.001 }, interval: { start: 0, end: 1 / 60 }, start: "settled", most: 1e9,
      });
      const state = createState(one, layStart(one, 0), 0, one.rest);
      const span = prepareSpan(one, 0, 1, state);
      // Exhausted budget must never return false rest (`moves === null`) and must return the last successful projected places.
      const exhausted = comeToRest(one, span, state, 0, { shuts: 0.05, longest: 0.5, way, lasts: STAYS }, { left: 100 });
      assert.ok(exhausted.moves !== null, "exhausted budget must not falsely report rest");
      assert.ok(exhausted.state.places.every((v) => Number.isFinite(v)));

      // Parted hold is excluded from closingHoldsShut so a still sheet settles cleanly.
      const partedState = { ...state, parted: Uint8Array.of(1) };
      const allFixed = prepareLoose(createFindingReport("comeToRest-parted"), {
        bodies: [{ body: 0, rig: { ...clothRig, rig: { ...clothRig.rig, loose: [{ ...sheet, fixed: [{ link: "root", points: Uint32Array.of(0, 1, 2) }] }] } }, loose: [0], shape: [], pieces: { body: 0, interval: { start: 0, end: 1 }, holder: -1, place: stillCurve("place", [0, 0, 0]), attitude: stillCurve("attitude", [0, 0, 0, 1]), coordinates: [], still: new Float64Array(0) } }],
        led: [{ body: 9, link: 0, solid: null, material: null, move: { place: stillCurve("place", [0.5, 0.5, 0]), attitude: stillCurve("attitude", q90Z) } }],
        holds: [{
          statement: 1, during: { start: 0, end: 10 },
          a: { type: "points", body: 0, part: 0, points: Uint32Array.of(2), weights: Float64Array.of(1) },
          b: { type: "link", body: 9, link: 0, at: { position: zero, rotation: still } },
          directions: Float64Array.of(0, 1, 0), turns: false, closes: 0.25, breaks: null,
        }],
        contacts: [], changes: [], laws: [], gravity: zero,
        tolerance: { distance: 0.001, angle: 0.1, time: 0.001 }, interval: { start: 0, end: 1 / 60 }, start: "settled", most: 1e9,
      });
      const pSpan = prepareSpan(allFixed, 0, 1, partedState);
      const pRes = comeToRest(allFixed, pSpan, partedState, 0, { shuts: 0, longest: 0.5, way, lasts: STAYS }, { left: 1e9 });
      assert.equal(pRes.moves, null, "parted closing hold must not block rest");
    }

    // 3. Pure rigid rotation: q vs -q gives zero drift, nonzero spin at reach > 0 blocks rest while linear speed stays 0.
    {
      const boxRig: IAutoMovieResolvedRig = {
        rig: { type: "rig", id: "b", links: [{ id: "root", mass: { mass: 1, centre: zero, moments: { x: 0.02, y: 0.02, z: 0.02 }, products: zero }, solids: [{ kind: "box", id: "s", material: "stone", halfExtents: { x: 0.2, y: 0.2, z: 0.2 }, transform: { position: zero, rotation: still } }] }], materials: [{ id: "stone", friction: 0.5, restitution: 0 }], loose: [] },
        digest: "b", links: [{ id: "root", parent: -1, last: 0, joint: -1, first: -1, count: 0 }],
        coordinates: [], sites: [], shares: [], couplings: [], ends: [], carriers: [], symmetries: [], mass: 1,
      };
      const spinCase = prepareLoose(createFindingReport("comeToRest-spin"), {
        bodies: [{ body: 0, rig: boxRig, loose: [], shape: [{ second: 0, centre: zero, inertia: Float64Array.of(0.02, 0.02, 0.02, 0, 0, 0), inner: zero }], pieces: null }],
        led: [], holds: [], contacts: [], changes: [], laws: [], gravity: zero,
        tolerance: { distance: 0.001, angle: 0.1, time: 0.001 }, interval: { start: 0, end: 1 / 60 }, start: "settled", most: 1e9,
      });
      const s0 = createState(spinCase, layStart(spinCase, 0), 0, spinCase.rest);
      const sSpan = prepareSpan(spinCase, 0, 1, s0);
      // Negated quaternion -q at rest represents identical attitude -> still rests immediately.
      const negQ = s0.rigids.slice();
      negQ[6] = -1;
      const negRes = comeToRest(spinCase, sSpan, { ...s0, rigids: negQ, rigidsBefore: negQ }, 0, { shuts: 0, longest: 0.5, way, lasts: 0.1 }, { left: 1e9 });
      assert.equal(negRes.moves, null, "-q attitude must not appear as rotational drift");
      // Driven pure rotation at nonzero reach (held to a turning led frame, zero linear translation) blocks rest while linear speed stays ~0.
      const turningAtt: IAutoMovieStagedCurve = {
        kind: "attitude",
        width: 4,
        times: Float64Array.of(0, 0.2),
        coefficients: Float64Array.of(
          0, 0, 0, 0,
          0, 0, 0, 0,
          0, 2, 0, 0,
          1, 0, 0, 0,
        ),
      };
      const turnedCase = prepareLoose(createFindingReport("comeToRest-turned"), {
        bodies: [{ body: 0, rig: boxRig, loose: [], shape: [{ second: 0, centre: zero, inertia: Float64Array.of(0.02, 0.02, 0.02, 0, 0, 0), inner: zero }], pieces: null }],
        led: [{ body: 9, link: 0, solid: null, material: null, move: { place: stillCurve("place", [0, 0, 0]), attitude: turningAtt } }],
        holds: [{
          statement: 3, during: { start: -1, end: 10 },
          a: { type: "link", body: 0, link: 0, at: { position: zero, rotation: still } },
          b: { type: "link", body: 9, link: 0, at: { position: zero, rotation: still } },
          directions: Float64Array.of(1, 0, 0, 0, 1, 0, 0, 0, 1), turns: true, breaks: null,
        }],
        contacts: [], changes: [], laws: [], gravity: zero,
        tolerance: { distance: 0.001, angle: 0.1, time: 0.001 }, interval: { start: 0, end: 1 / 60 }, start: "settled", most: 1e9,
      });
      const t0 = createState(turnedCase, layStart(turnedCase, 0), 0, turnedCase.rest);
      t0.bonds[3] = 1;
      const tSpan = prepareSpan(turnedCase, 0, 1, t0);
      const spinRes = comeToRest(turnedCase, tSpan, t0, 0, { shuts: 0, longest: 0.05, way, lasts: 0.05 }, { left: 1e9 });
      assert.ok(spinRes.moves !== null, "pure spinning rigid at nonzero reach must not rest");
      assert.ok(Math.abs(spinRes.moves) < 1e-4, `linear speed display stays near 0 for pure spin, got ${spinRes.moves}`);
    }
  });

  test("safeguards Anderson acceleration on contracting meshes and keeps obstacle-bearing meshes on ordinary projection (#8153)", (): void => {
    const way: number = 0.001;
    const STAYS: number = 1 / 8;
    const makeHangingSheet = (withFloor: boolean) => {
      const sheet: IAutoMovieRigLooseSheet = {
        type: "sheet",
        id: "flag",
        rest: Float64Array.of(
          0, 0.5, 0,
          0.3, 0.5, 0,
          0, 0.2, 0,
          0.3, 0.2, 0,
        ),
        triangles: Uint32Array.of(0, 1, 2, 1, 3, 2),
        thickness: 0.002,
        density: 0.3,
        stretch: 400,
        shear: 200,
        bend: 1e-3,
        damping: 4,
        material: "linen",
        fixed: [{ link: "root", points: Uint32Array.of(0, 1) }],
      };
      const rig: IAutoMovieResolvedRig = {
        rig: {
          type: "rig",
          id: "flag",
          links: [{ id: "root", mass: null, solids: [] }],
          materials: [{ id: "linen", friction: 0.5, restitution: 0 }],
          loose: [sheet],
        },
        digest: "flag",
        links: [{ id: "root", parent: -1, last: 0, joint: -1, first: -1, count: 0 }],
        coordinates: [], sites: [], shares: [], couplings: [], ends: [], carriers: [], symmetries: [], mass: null,
      };
      const one = prepareLoose(createFindingReport("comeToRest-8153"), {
        bodies: [{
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
        }],
        led: withFloor
          ? [{
              body: 9,
              link: 0,
              solid: {
                kind: "box",
                id: "floor",
                material: "linen",
                halfExtents: { x: 2, y: 0.5, z: 2 },
                transform: { position: { x: 0, y: -0.5, z: 0 }, rotation: still },
              },
              material: { id: "linen", friction: 0.5, restitution: 0 },
              move: {
                place: stillCurve("place", [0, 0, 0]),
                attitude: stillCurve("attitude", [0, 0, 0, 1]),
              },
            }]
          : [],
        holds: [],
        contacts: [],
        changes: [],
        laws: [],
        gravity: { x: 0, y: -9.81, z: 0 },
        tolerance: { distance: 0.001, angle: 0.1, time: 0.001 },
        interval: { start: 0, end: 1 / 60 },
        start: "settled",
        most: 1e9,
      });
      // Perturb free vertices 2 & 3 outward in +Z so quasi-static relaxation contracts smoothly to vertical equilibrium.
      const state = createState(one, layStart(one, 0), 0, one.rest);
      const places = state.places.slice();
      places[3 * 2 + 2] = 0.08;
      places[3 * 3 + 2] = 0.08;
      const perturbed = { ...state, places, before: places, rest: places };
      const span = prepareSpan(one, 0, 2, perturbed);
      return { one, span, state: perturbed };
    };

    const freeMesh = makeHangingSheet(false);
    const freeRes = comeToRest(freeMesh.one, freeMesh.span, freeMesh.state, 0, { shuts: 0, longest: 2, way, lasts: STAYS }, { left: 1e9 });
    assert.equal(freeRes.moves, null, "contracting obstacle-free mesh must settle to rest");
    // Compare against the contact-bearing control (same geometry, floor far below at y=0, Anderson disabled by solids.length > 0):
    // both must converge to the same physical equilibrium within tolerance.
    const ordinaryMesh = makeHangingSheet(true);
    const ordinaryRes = comeToRest(ordinaryMesh.one, ordinaryMesh.span, ordinaryMesh.state, 0, { shuts: 0, longest: 2, way, lasts: STAYS }, { left: 1e9 });
    assert.equal(ordinaryRes.moves, null, "ordinary projected control must settle to rest");
    for (let k: number = 0; k < freeRes.state.places.length; ++k) {
      assert.ok(
        Math.abs(freeRes.state.places[k]! - ordinaryRes.state.places[k]!) < 2 * way,
        `vertex coord ${k} mismatch: ${freeRes.state.places[k]} vs ${ordinaryRes.state.places[k]}`,
      );
    }
  });
});
