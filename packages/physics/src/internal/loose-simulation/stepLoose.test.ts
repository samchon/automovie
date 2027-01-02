import {
  AutoMovieGeometryMath,
} from "@automovie/geometry";
import type {
  IAutoMovieResolvedRig,
  IAutoMovieRigSolid,
  IAutoMovieStagedCurve,
  IAutoMovieWorkObserver,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { AutoMoviePhysicsLooseSimulation } from "../../services/AutoMoviePhysicsLooseSimulation";
import { createFindingReport } from "../findings/createFindingReport";
import { STATE } from "../free-flight/STATE";
import { alignTurn } from "./alignTurn";
import { createState } from "./createState";
import { layStart } from "./layStart";
import { prepareLoose } from "./prepareLoose";
import { prepareSpan } from "./prepareSpan";
import { rideFrame } from "./rideFrame";
import { stepLoose } from "./stepLoose";
import { storeStates } from "./storeStates";
import { turnVectorBy } from "./turnVectorBy";
import { unpackMemory } from "./unpackMemory";

describe("stepLoose assembly-count and hold-jump regression guard C", (): void => {
  test.each([8, 16])("Recover half turns when normalized cord directions oppose each other for %i turned links", (count): void => {
    const turn = [0.5, 0.5, 0.5, 0.5];
    for (let index = 1; index <= count; ++index) {
      const length = Math.sqrt(index * index + 1);
      const rest = [index / length, 1 / length, 0];
      const now = turnVectorBy(turn, rest).map((x) => -x);
      const aligned = alignTurn(turn, rest, now);
      const result = turnVectorBy(aligned, rest);
      for (let axis = 0; axis < 3; ++axis)
        assert.ok(Math.abs(result[axis] - now[axis]) <= 1e-12, String(index));
    }
  });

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

  function makeBoxRig(): IAutoMovieResolvedRig {
    return {
      rig: {
        type: "rig",
        id: "box",
        links: [{ id: "root", solids: [], mass: { mass: 2, centre: zero, moments: { x: 0.01, y: 0.01, z: 0.01 }, products: zero } }],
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
  }

  function makeHoldCase(rows: readonly AutoMoviePhysicsLooseSimulation.IRow[], gravityY: number) {
    const one = prepareLoose(createFindingReport("guardC-stepLoose"), {
      bodies: [{ body: 0, rig: makeBoxRig(), loose: [], shape: [{ second: 0, centre: zero, inertia: Float64Array.of(0.01, 0.01, 0.01, 0, 0, 0), inner: zero }], pieces: null }],
      led: [{ body: 9, link: 0, solid: null, material: null, move: { place: curve("place", [0, 0, 0]), attitude: curve("attitude", [0, 0, 0, 1]) } }],
      holds: [
        {
          statement: 3,
          during: always,
          a: { type: "link", body: 0, link: 0, at: { position: zero, rotation: still } },
          b: { type: "link", body: 9, link: 0, at: { position: zero, rotation: still } },
          directions: new Float64Array(0),
          turns: false,
          rows,
          breaks: null,
        },
      ],
      contacts: [],
      changes: [],
      laws: [],
      gravity: { x: 0, y: gravityY, z: 0 },
      tolerance: { distance: 0.001, angle: 0.1, time: 0.001 },
      interval: { start: 0, end: 0.1 },
      start: [],
      most: 1e9,
    });
    const state = createState(one, layStart(one, 0), 0, one.rest);
    const span = prepareSpan(one, 0, 0.1, state);
    let arrangeCalls: number = 0;
    const origArrange = span.arrange;
    const countedSpan = {
      ...span,
      arrange: (couplings: Parameters<typeof span.arrange>[0]) => {
        ++arrangeCalls;
        return origArrange(couplings);
      },
    };
    return {
      one,
      span: countedSpan,
      state,
      resetCount: () => { arrangeCalls = 0; },
      getCount: () => arrangeCalls,
    };
  }

  test("two scales of a Newton step count work, agree with closed form and refuse a spent budget", (): void => {
    for (const scale of [1, 1e-3]) {
      const report = createFindingReport(`stepLoose-scale-${scale}`);
      const one = prepareLoose(report, {
        bodies: [{ body: 0, rig: makeBoxRig(), loose: [], shape: [{ second: 0, centre: zero, inertia: Float64Array.of(0.01, 0.01, 0.01, 0, 0, 0), inner: zero }], pieces: null }],
        led: [], holds: [], contacts: [], changes: [], laws: [],
        gravity: { x: 0, y: -10 * scale, z: 0 },
        tolerance: { distance: 1e-4 * scale, angle: 0.1, time: 0.001 },
        interval: { start: 0, end: 1 / 60 },
        start: [], most: 1e9,
      });
      const state = createState(one, layStart(one, 0), 0, one.rest);
      const dt = 1 / 600;
      const span = prepareSpan(one, 0, dt, state);
      const counts: Record<string, number> = {};
      const observer: IAutoMovieWorkObserver = {
        debit(resource, count = 1) { counts[resource] = (counts[resource] ?? 0) + count; },
        reserve() { return () => {}; },
      };
      const observed = { ...one, work: observer };
      const budget = { left: 1e9 };
      const step = stepLoose(observed, span, state, 0, dt, false, budget);
      assert.ok(step !== null);
      assert.ok((counts["operations"] ?? 0) >= 1);
      assert.ok((counts["traversed"] ?? 0) > 0);
      assert.ok(Number.isFinite(step.left) && step.left <= 1e-4 * scale + 1e-15, `left=${step.left}`);
      // Backward Euler gives the exact speed g dt and a position within the O(dt^2) one-step error.
      const y = step.state.rigids[1]!;
      const vy = step.state.rigids[8]!;
      assert.ok(Math.abs(vy - -10 * scale * dt) <= 1e-9 * scale, `vy=${vy}`);
      assert.ok(Math.abs(y - -0.5 * 10 * scale * dt * dt) <= 1e-4 * scale, `y=${y}`);
      assert.ok(budget.left > 0);
      // A spent budget returns null and leaves the prior state untouched.
      const spent = { left: 0 };
      const before = step.state.rigids.slice();
      const refused = stepLoose(observed, span, step.state, dt, 2 * dt, false, spent);
      assert.equal(refused, null);
      assert.ok(spent.left <= 0);
      assert.deepEqual(step.state.rigids, before);
    }
  });

  test("bilateral equality rows take one assembly per direct step without BDF-1 resets even when reaction reverses", (): void => {
    const dt: number = 1 / 480;
    // Two distinct curve objects with equal value 0 (low === high) on axes 1..5.
    const eqRows: readonly AutoMoviePhysicsLooseSimulation.IRow[] = ([1, 2, 3, 4, 5] as const).map((axis) => ({
      axis,
      least: curve("scalar", [0]),
      most: curve("scalar", [0]),
    }));
    const { one, span, state, resetCount, getCount } = makeHoldCase(eqRows, -9.81);

    // Step 1 from step=0 (0 -> nonzero reaction): 1 assembly, jumped=false, step>0.
    resetCount();
    const s1 = stepLoose(one, span, state, 0, dt, false, { left: 1e9 });
    assert.ok(s1 !== null);
    assert.equal(getCount(), 1);
    assert.equal(s1.state.jumped, false);
    assert.ok(s1.state.step > 0);

    // Step 2 with prior step>0: 1 assembly, no spurious BDF-1 retry.
    resetCount();
    const s2 = stepLoose(one, span, s1.state, dt, 2 * dt, false, { left: 1e9 });
    assert.ok(s2 !== null);
    assert.equal(getCount(), 1);
    assert.equal(s2.state.jumped, false);
    assert.ok(s2.state.step > 0);

    // Reversed gravity (reaction changes sign): still 1 assembly, jumped=false, step>0.
    const flipped = { ...one, props: { ...one.props, gravity: { x: 0, y: 9.81, z: 0 } } };
    resetCount();
    const s3 = stepLoose(flipped, span, s2.state, 2 * dt, 3 * dt, false, { left: 1e9 });
    assert.ok(s3 !== null);
    assert.equal(getCount(), 1);
    assert.equal(s3.state.jumped, false);
    assert.ok(s3.state.step > 0);
  });

  test("unilateral bound catch triggers one BDF-1 retry, sustained contact stays single-assembly, slack releases, and re-engagement retries again", (): void => {
    const dt: number = 1 / 480;
    const rows: readonly AutoMoviePhysicsLooseSimulation.IRow[] = [
      { axis: 1, least: curve("scalar", [-0.01]), most: curve("scalar", [0.01]) },
      ...([0, 2, 3, 4, 5] as const).map((axis) => ({
        axis,
        least: curve("scalar", [0]),
        most: curve("scalar", [0]),
      })),
    ];
    const { one, span, state, resetCount, getCount } = makeHoldCase(rows, 0);

    // Start inside the slack band (y = -0.008) moving downward at vy = -2 m/s with prior step = dt (BDF-2 history).
    const movingDown = state.rigids.slice();
    movingDown[1] = -0.008;
    movingDown[7 + 1] = -2;
    const priorRigids = state.rigids.slice();
    priorRigids[1] = -0.008 + 2 * dt;
    priorRigids[7 + 1] = -2;
    const approaching = {
      ...state,
      rigids: movingDown,
      rigidsBefore: priorRigids,
      step: dt,
    };

    // Catching the lower bound at y = -0.01 with prior step > 0 triggers 1 BDF-1 retry (2 assemblies), jumped=true, step=0.
    resetCount();
    const caught = stepLoose(one, span, approaching, dt, 2 * dt, false, { left: 1e9 });
    assert.ok(caught !== null);
    assert.equal(getCount(), 2, "new unilateral catch must perform 1 BDF-1 retry (2 assemblies)");
    assert.equal(caught.state.jumped, true);
    assert.equal(caught.state.step, 0);

    // Sustained active contact under downward gravity must NOT retrigger retry (1 assembly per step).
    const heavyDown = { ...one, props: { ...one.props, gravity: { x: 0, y: -9.81, z: 0 } } };
    const afterCatch = stepLoose(heavyDown, span, caught.state, 2 * dt, 3 * dt, false, { left: 1e9 });
    assert.ok(afterCatch !== null);
    resetCount();
    const sustained = stepLoose(heavyDown, span, afterCatch.state, 3 * dt, 4 * dt, false, { left: 1e9 });
    assert.ok(sustained !== null);
    assert.equal(getCount(), 1, "sustained active bound must take 1 assembly");
    assert.equal(sustained.state.jumped, false);

    // Pull upward to release into slack band: reaction drops to 0 in 1 assembly.
    const liftUp = { ...one, props: { ...one.props, gravity: { x: 0, y: 20, z: 0 } } };
    let cur = sustained.state;
    for (let i: number = 0; i < 4; ++i) {
      const next = stepLoose(liftUp, span, cur, (4 + i) * dt, (5 + i) * dt, false, { left: 1e9 });
      assert.ok(next !== null);
      cur = next.state;
    }
    assert.ok(cur.rigids[1]! > -0.01 && cur.step > 0, "released into slack interior with active step history");

    // Re-engaging the lower bound triggers the BDF-1 retry again (2 assemblies).
    const reDrop = cur.rigids.slice();
    reDrop[1] = -0.008;
    reDrop[7 + 1] = -2;
    const reDropBefore = cur.rigidsBefore.slice();
    reDropBefore[1] = -0.008 + 2 * dt;
    reDropBefore[7 + 1] = -2;
    resetCount();
    const reCaught = stepLoose(
      one,
      span,
      { ...cur, rigids: reDrop, rigidsBefore: reDropBefore, step: dt },
      10 * dt,
      11 * dt,
      false,
      { left: 1e9 },
    );
    assert.ok(reCaught !== null);
    assert.equal(getCount(), 2, "re-engagement after slack release must retry once (2 assemblies)");
    assert.equal(reCaught.state.jumped, true);
    assert.equal(reCaught.state.step, 0);
    assert.equal(STATE, 13);
  });

  test("enforces firm contact non-tensile normal, Coulomb |Ft| <= mu*N, zero force when separated, sliding opposition, and zero friction work under common translation", (): void => {
    const dt: number = 1 / 480;
    const mu: number = 0.4;
    const floorMat = { id: "stone", friction: mu, sliding: 0.25, restitution: 0 };
    const boxRig: IAutoMovieResolvedRig = {
      rig: {
        type: "rig",
        id: "box",
        links: [{ id: "root", mass: { mass: 1, centre: zero, moments: { x: 0.01, y: 0.01, z: 0.01 }, products: zero }, solids: [{ kind: "box", id: "b", material: "stone", halfExtents: { x: 0.1, y: 0.1, z: 0.1 }, transform: { position: zero, rotation: still } }] }],
        materials: [floorMat],
        loose: [],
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
      mass: 1,
    };
    const movingFloor = (vx: number) => ({
      body: 1,
      link: 0,
      solid: { kind: "box" as const, id: "floor", material: "stone", halfExtents: { x: 2, y: 0.1, z: 2 }, transform: { position: { x: 0, y: -0.1, z: 0 }, rotation: still } },
      material: floorMat,
      move: {
        place: { kind: "place" as const, width: 3 as const, times: Float64Array.of(0, 10), coefficients: Float64Array.of(0, vx, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0) },
        attitude: curve("attitude", [0, 0, 0, 1]),
      },
    });

    function runContact(boxY: number, boxVx: number, floorVx: number) {
      const one = prepareLoose(createFindingReport("stepLoose-coulomb"), {
        bodies: [{ body: 0, rig: boxRig, loose: [], shape: [{ second: 0, centre: zero, inertia: Float64Array.of(0.01, 0.01, 0.01, 0, 0, 0), inner: zero }], pieces: null }],
        led: [movingFloor(floorVx)],
        holds: [],
        contacts: [],
        changes: [],
        laws: [],
        gravity: { x: 0, y: -9.81, z: 0 },
        tolerance: { distance: 0.001, angle: 0.1, time: 0.001 },
        interval: { start: 0, end: 0.1 },
        start: [{
          part: { body: 0, link: null, loose: null },
          places: Float64Array.of(0, boxY, 0, 0, 0, 0, 1),
          speeds: Float64Array.of(boxVx, 0, 0, 0, 0, 0),
          rest: null,
          memory: new Float64Array(0),
        }],
        most: 1e8,
      });
      const state = createState(one, layStart(one, 0), 0, one.rest);
      state.rigids[1] = boxY;
      state.rigids[7] = boxVx;
      state.rigidsBefore.set(state.rigids);
      const span = prepareSpan(one, 0, 0.1, state);
      return stepLoose(one, span, state, 0, dt, false, { left: 1e8 })!;
    }

    // 1. Separated beyond tolerance: zero contact hits.
    const apart = runContact(0.25, 0, 0);
    assert.equal(apart.hits.length, 0);

    // 2. Sliding box on stationary floor: non-tensile normal N >= 0, |Ft| <= mu*N, tangential force opposes +X velocity.
    const sliding = runContact(0.0999, 1.5, 0);
    assert.ok(sliding.hits.length > 0);
    let totalN: number = 0;
    let totalFx: number = 0;
    for (const hit of sliding.hits) {
      const nDot: number = -(hit.force[0]! * hit.normal[0]! + hit.force[1]! * hit.normal[1]! + hit.force[2]! * hit.normal[2]!);
      assert.ok(nDot >= -1e-9, `non-tensile normal violated: N=${nDot}`);
      const fx: number = hit.force[0]! + nDot * hit.normal[0]!;
      const fy: number = hit.force[1]! + nDot * hit.normal[1]!;
      const fz: number = hit.force[2]! + nDot * hit.normal[2]!;
      const ft: number = Math.sqrt(fx * fx + fy * fy + fz * fz);
      assert.ok(ft <= mu * nDot + 1e-6, `Coulomb cone violated: |Ft|=${ft} > mu*N=${mu * nDot}`);
      totalN += nDot;
      totalFx += hit.force[0]!;
    }
    assert.ok(totalN > 0);
    // Force on box opposes +X motion (slows box vx below 1.5).
    assert.ok(sliding.state.rigids[7]! < 1.5 - 1e-4, `sliding friction must oppose +X velocity: vx=${sliding.state.rigids[7]}, totalFx=${totalFx}`);

    // 3. Common translation (+1.5 m/s on both box and floor): zero relative slip -> zero tangential friction work.
    const coMoving = runContact(0.0999, 1.5, 1.5);
    assert.ok(coMoving.hits.length > 0);
    assert.ok(Math.abs(coMoving.state.rigids[7]! - 1.5) < 1e-6, `common translation must add zero friction work: vx=${coMoving.state.rigids[7]}`);
  });

  test("Share ride boundaries and compact state reconstruction work", (): void => {
    // 1. bearRide in rideFrame: N=8 and 2N=16 C1 multi-piece rides reuse boundary and first-piece
    //    samples (exact 2N+1 = 17 and 33 pose reads), while discontinuous interior knots are
    //    checked on both sides and rejected rather than smoothed across a velocity jump.
    const G: number = 9.81;
    const FRAME: number = 1 / 60;
    const mass: number = 2;
    const half: readonly [number, number, number] = [0.1, 0.1, 0.1];
    const moment: number = (mass * (half[0] * half[0] + half[1] * half[1])) / 3;
    const boxSolid = (id: string, hx: number, hy: number, hz: number, cy: number): IAutoMovieRigSolid => ({
      kind: "box",
      id,
      material: "wood",
      halfExtents: { x: hx, y: hy, z: hz },
      transform: { position: { x: 0, y: cy, z: 0 }, rotation: still },
    });
    const runRide = (pieces: number, brake: number, velocityJumpAtMid: number = 0) => {
      const dt: number = FRAME / pieces;
      const times: Float64Array = Float64Array.from({ length: pieces + 1 }, (_, k) => k * dt);
      const v0: number = 1.5;
      const placeCoeffs: number[] = [];
      for (let k: number = 0; k < pieces; ++k) {
        const t0: number = k * dt;
        const jump: number = velocityJumpAtMid !== 0 && k >= pieces / 2 ? velocityJumpAtMid : 0;
        const x0: number = v0 * t0 + 0.5 * brake * t0 * t0 + (jump !== 0 ? jump * (t0 - (pieces / 2) * dt) : 0);
        const vx0: number = v0 + brake * t0 + jump;
        placeCoeffs.push(
          x0, vx0, 0.5 * brake, 0,
          0, 0, 0, 0,
          0, 0, 0, 0,
        );
      }
      const coeffValues: Float64Array = Float64Array.from(placeCoeffs);
      let coeffReads: number = 0;
      const placeCurve: IAutoMovieStagedCurve = {
        kind: "place",
        width: 3,
        times,
        get coefficients(): Float64Array {
          ++coeffReads;
          return coeffValues;
        },
      };
      const attCurve: IAutoMovieStagedCurve = curve("attitude", [0, 0, 0, 1]);
      let placeReads: number = 0;
      const move = {
        get place(): IAutoMovieStagedCurve {
          ++placeReads;
          return placeCurve;
        },
        attitude: attCurve,
      };
      const rigidRig: IAutoMovieResolvedRig = {
        rig: {
          type: "rig",
          id: "rideBox",
          materials: [{ id: "wood", friction: 0.5, restitution: 0 }],
          links: [{
            id: "root",
            solids: [boxSolid("box", half[0], half[1], half[2], 0)],
            mass: { mass, centre: zero, moments: { x: moment, y: moment, z: moment }, products: zero },
          }],
        },
        digest: "rideBox",
        links: [{ id: "root", parent: -1, last: 0, joint: -1, first: -1, count: 0 }],
        coordinates: [], sites: [], shares: [], couplings: [], ends: [], carriers: [], symmetries: [], mass: null,
      };
      const one = prepareLoose(createFindingReport("ride-8360"), {
        bodies: [{
          body: 0,
          rig: rigidRig,
          loose: [],
          pieces: null,
          shape: [{ second: 0, centre: zero, inertia: Float64Array.of(moment, moment, moment, 0, 0, 0), inner: zero }],
        }],
        led: [{
          body: 9,
          link: 0,
          material: { id: "wood", friction: 0.5, restitution: 0 },
          solid: boxSolid("plate", 10, half[1], 10, -half[1]),
          move,
        }],
        holds: [],
        contacts: [{
          statement: 7,
          during: { start: -1, end: 100 },
          resists: null,
          breaks: null,
          response: { friction: 0.5, restitution: 0, stated: true, compliance: null },
          a: [{ body: 0, link: null, loose: null }],
          b: [{ body: 9, link: null, loose: null }],
        }],
        changes: [],
        laws: [],
        gravity: { x: 0, y: -G, z: 0 },
        tolerance: { distance: 0.001, angle: 0.1, time: 0.001 },
        interval: { start: 0, end: FRAME },
        start: [],
        most: 1e12,
      });
      const rigids: Float64Array = Float64Array.of(0, half[1], 0, 0, 0, 0, 1, v0, 0, 0, 0, 0, 0);
      const empty: Float64Array = new Float64Array(0);
      const state = createState(one, { places: empty, speeds: empty, rigids, turns: empty }, 0, one.rest);
      const span = prepareSpan(one, 0, FRAME, state);
      placeReads = 0;
      coeffReads = 0;
      const frame = rideFrame(one, span, state, 0, FRAME, { left: 1e9 });
      return { frame, placeReads, coeffReads };
    };

    // Measure fixed rideFrame setup reads once on a 2-piece ride (1 interior knot = 2 sided knot checks,
    // 3*N cutWay reads, and 2*N + 1 = 5 bearRide way.read calls), then verify exact 2*N + 1 = 17 and 33
    // bearRide reads for N=8 and 2N=16 pieces while keepPose fetches move.place a constant number of times.
    const baseline2 = runRide(2, -0.914);
    assert.ok(baseline2.frame !== null && baseline2.frame.steps.length === 2);
    const setupCoeffReads: number = baseline2.coeffReads - 2 * (2 - 1) - 3 * 2 - 5;
    assert.equal(setupCoeffReads, 7, `expected 7 fixed rideFrame setup coeff reads, got ${setupCoeffReads}`);
    const wayReadCounts: number[] = [];
    for (const pieces of [8, 16]) {
      const cold = runRide(pieces, -0.914);
      const repeated = runRide(pieces, -0.914);
      const edited = runRide(pieces, -0.5);
      const undone = runRide(pieces, -0.914);
      assert.ok(cold.frame !== null && repeated.frame !== null && edited.frame !== null && undone.frame !== null);
      assert.equal(cold.frame.steps.length, pieces);
      assert.equal(cold.placeReads, baseline2.placeReads, `keepPose must cache move.place independently of pieces=${pieces}`);
      const wayReads: number = cold.coeffReads - setupCoeffReads - 2 * (pieces - 1) - 3 * pieces;
      const expectedWayReads: number = 2 * pieces + 1;
      assert.equal(
        wayReads,
        expectedWayReads,
        `bearRide pieces=${pieces}: wayReads=${wayReads} (coeffReads=${cold.coeffReads}, setup=${setupCoeffReads}), expected exact ${expectedWayReads}`,
      );
      wayReadCounts.push(wayReads);
      // Independent analytical parity for constant-acceleration ride.
      const expectedX: number = 1.5 * FRAME - 0.5 * 0.914 * FRAME * FRAME;
      const expectedVx: number = 1.5 - 0.914 * FRAME;
      assert.ok(Math.abs(cold.frame.state.rigids[0]! - expectedX) <= 1e-12);
      assert.ok(Math.abs(cold.frame.state.rigids[7]! - expectedVx) <= 1e-12);
      assert.deepEqual([...cold.frame.state.rigids], [...repeated.frame.state.rigids]);
      assert.deepEqual([...cold.frame.state.rigids], [...undone.frame.state.rigids]);
      assert.ok(edited.frame.state.rigids[7]! > cold.frame.state.rigids[7]!);

      // Discontinuous knot (velocity jump +2 m/s at midpoint): both sides of the knot must be
      // checked independently and rejected so rideFrame never hides a jump as a smooth ride.
      const jumped = runRide(pieces, -0.914, 2);
      assert.equal(jumped.frame, null, `pieces=${pieces}: velocity discontinuity at interior knot must reject rideFrame`);
    }
    assert.deepEqual(wayReadCounts, [17, 33]);

    // 2. storeStates / measureMiss / layRun: power-of-2 N=8 and 2N=16 non-cubic frames must not
    //    re-evaluate the failed whole-run measureMiss at the root of lay(), must preserve exact
    //    Hermite evaluation parity and cut metadata, and do zero speed work for resting tracks.
    const makeCordRig = (count: number, parts: number): IAutoMovieResolvedRig => ({
      rig: {
        type: "rig",
        id: `cords-${parts}`,
        materials: [{ id: "hemp" }],
        links: [{ id: "root", mass: null, solids: [] }],
        loose: Array.from({ length: parts }, (_, p) => ({
          type: "cord" as const,
          id: `cord${p}`,
          closed: false,
          radius: 0.004,
          density: 0.1,
          stretch: null,
          bend: 0,
          twist: 0,
          damping: 0,
          material: "hemp",
          rest: Float64Array.from({ length: 3 * count }, (_, k) => (k % 3 === 0 ? Math.floor(k / 3) * 0.1 : p * 0.2)),
          fixed: [],
        })),
      },
      digest: `cords-${parts}`,
      links: [{ id: "root", parent: -1, last: 0, joint: -1, first: -1, count: 0 }],
      coordinates: [], sites: [], shares: [], couplings: [], ends: [], carriers: [], symmetries: [], mass: null,
    });
    for (const framesN of [8, 16]) {
      const pointCount: number = 4;
      const rig = makeCordRig(pointCount, 1);
      const one = prepareLoose(createFindingReport(`store-${framesN}`), {
        bodies: [{
          body: 0,
          rig,
          loose: [0],
          shape: [],
          pieces: {
            body: 0,
            interval: { start: 0, end: 10 },
            holder: -1,
            place: curve("place", [0, 0, 0]),
            attitude: curve("attitude", [0, 0, 0, 1]),
            coordinates: [],
            still: new Float64Array(0),
          },
        }],
        led: [], holds: [], contacts: [], changes: [], laws: [],
        gravity: { x: 0, y: -G, z: 0 },
        tolerance: { distance: 0.001, angle: 0.1, time: 0.001 },
        interval: { start: 0, end: framesN * FRAME },
        start: "settled",
        most: 1e9,
      });
      const dt: number = FRAME;
      // Non-cubic smooth oscillation (sin(omega * t)) across framesN frames so whole-run measureMiss
      // fails (returns null) and lay() must subdivide.
      const omega: number = (2 * Math.PI) / (framesN * dt);
      const sampleAt = (t: number) => {
        const places: Float64Array = new Float64Array(3 * pointCount);
        const speeds: Float64Array = new Float64Array(3 * pointCount);
        const s: number = AutoMovieGeometryMath.sin(omega * t);
        const c: number = AutoMovieGeometryMath.cos(omega * t);
        for (let p: number = 0; p < pointCount; ++p) {
          places[3 * p] = p * 0.1 + 0.05 * s;
          places[3 * p + 1] = 0.02 * (1 - c);
          speeds[3 * p] = 0.05 * omega * c;
          speeds[3 * p + 1] = 0.02 * omega * s;
        }
        return { second: t, places, speeds, rigids: new Float64Array(0), turns: new Float64Array(0) };
      };
      let viewCount: number = 0;
      let frame0MidCoord0Reads: number = 0;
      const watchExtracted = (arr: Float64Array, countFrame0Mid: boolean): Float64Array =>
        new Proxy(arr, {
          get(target, prop) {
            if (prop === "slice") assert.fail("world tracks must not copy point positions");
            if (prop === "subarray") {
              return (...args: Parameters<Float64Array["subarray"]>) => {
                ++viewCount;
                const view: Float64Array = target.subarray(...args);
                assert.equal(view.buffer, target.buffer);
                if (!countFrame0Mid) return view;
                return new Proxy(view, {
                  get(inner, innerProp) {
                    if (innerProp === "0") ++frame0MidCoord0Reads;
                    const v: unknown = Reflect.get(inner, innerProp, inner);
                    return typeof v === "function" ? v.bind(inner) : v;
                  },
                });
              };
            }
            const val: unknown = Reflect.get(target, prop, target);
            return typeof val === "function" ? val.bind(target) : val;
          },
        });
      const baseFrames = Array.from({ length: framesN }, (_, f) => {
        const s0 = sampleAt(f * dt);
        const rawMid = sampleAt((f + 0.5) * dt);
        const s1 = sampleAt((f + 1) * dt);
        return {
          start: f * dt,
          end: (f + 1) * dt,
          count: 2,
          states: [
            { ...s0, places: watchExtracted(s0.places, false) },
            { ...rawMid, places: watchExtracted(rawMid.places, f === 0) },
            { ...s1, places: watchExtracted(s1.places, false) },
          ],
          steps: [],
          cases: [],
          cuts: [],
          growth: null,
          one,
          state: null as never,
          span: null as never,
          depth: 0,
          fault: null,
        };
      });
      const [blocks] = storeStates(one, [baseFrames as never], one, null);
      assert.ok(blocks !== undefined && blocks.length >= 1);
      // Each world state supplies exactly one view and no copy.
      assert.equal(viewCount, 3 * framesN);
      // Downstream measureMiss witness over the extracted Float64Array: frame 0's midpoint fails
      // the root whole-run check immediately on coord 0, and must NOT be re-read by a duplicate
      // lay(0, size) root measureMiss pass (exact bound: 1 root + log2(N) halves + 1 final = log2(N)+2;
      // duplicate root measureMiss produces log2(N)+3).
      const expectedLog: number = framesN === 8 ? 3 : 4;
      assert.ok(
        frame0MidCoord0Reads > 0 && frame0MidCoord0Reads <= expectedLog + 2,
        `storeStates framesN=${framesN}: downstream frame0 midpoint coord0 read ${frame0MidCoord0Reads} times (expected in [1, ${expectedLog + 2}])`,
      );
      // Verify exact Hermite interpolation error bound against independent cubic evaluator.
      for (const block of blocks) {
        const piecesCount: number = Math.round((block.interval.end - block.interval.start) / block.step);
        assert.ok(block.error <= 0.0001 + 1e-12, `stored error ${block.error} exceeded SHARE*distance`);
        if (piecesCount > 0) {
          const h: number = block.step;
          const midT: number = block.interval.start + 0.5 * h;
          const exact = sampleAt(midT);
          const u: number = 0.5;
          const h00: number = 2 * u * u * u - 3 * u * u + 1;
          const h10: number = (u * u * u - 2 * u * u + u) * h;
          const h01: number = -2 * u * u * u + 3 * u * u;
          const h11: number = (u * u * u - u * u) * h;
          const width: number = 3 * pointCount;
          const px: number = h00 * block.places[0]! + h10 * block.speeds[0]! + h01 * block.places[width]! + h11 * block.speeds[width]!;
          assert.ok(Math.abs(px - exact.places[0]!) <= 0.0002, `Hermite midpoint miss ${Math.abs(px - exact.places[0]!)}`);
        }
      }
      // Resting frames collapse to a single block with zero stored speeds (no unused work).
      const stillSample = sampleAt(0);
      stillSample.speeds.fill(0);
      const restFrames = Array.from({ length: framesN }, (_, f) => ({
        start: f * dt,
        end: (f + 1) * dt,
        count: 1,
        states: [
          { ...stillSample, second: f * dt },
          { ...stillSample, second: (f + 1) * dt },
        ],
        steps: [], cases: [], cuts: [], growth: null, one, state: null as never, span: null as never, depth: 0, fault: null,
      }));
      const [restBlocks] = storeStates(one, [restFrames as never], one, null);
      assert.ok(restBlocks !== undefined && restBlocks.length === 1);
      assert.ok(restBlocks[0]!.speeds.every((v) => v === 0));
      const conversion: number = Math.abs(0.1 - Math.fround(0.1));
      assert.ok(restBlocks[0]!.error >= conversion, "a stationary block still rounds its places");

      // An independent check of the single-point Hermite lobe. All three
      // positions agree. Neither the middle rate nor the conversion is zero.
      const middle = { ...stillSample, second: dt / 2, speeds: stillSample.speeds.slice() };
      middle.speeds[0] = 1.1;
      const first = restFrames[0];
      const [lobe] = storeStates(one, [[{
        ...first, count: 2, states: [first.states[0], middle, first.states[1]],
      }] as never], one, null);
      assert.equal(lobe.length, 1);
      assert.equal(lobe[0].step, dt / 2);
      const width: number = pointCount * 3;
      const midpoint: number = -lobe[0].speeds[width] * dt / 16;
      assert.ok(Math.abs(midpoint + 1.1 * dt / 16) <= lobe[0].error);
      assert.ok(lobe[0].error <= 0.0001);

      const outgoing = { ...middle, speeds: middle.speeds.map((speed) => -speed) };
      const [impact] = storeStates(one, [[{
        ...first, count: 2, states: [first.states[0], middle, outgoing, first.states[1]],
      }] as never], one, null);
      assert.equal(impact.length, 2);
      assert.equal(impact[0].interval.end, dt / 2);
      assert.equal(impact[1].interval.start, dt / 2);
      assert.equal(impact[0].speeds[width], Math.fround(1.1));
      assert.equal(impact[1].speeds[0], Math.fround(-1.1));
    }

    // 3. unpackMemory: O(P + S) single-map lookup at N=8 and 2N=16 parts in reversed order,
    //    preserving first-wins duplicate handling, ordered reference findings, overflow-safe
    //    quaternion scaling, zero work for unused optional fields, and cold/repeated/edited/undo parity.
    for (const partCount of [8, 16]) {
      const rig = makeCordRig(2, partCount);
      const makeCase = (label: string) => {
        const report = createFindingReport(label);
        const one = prepareLoose(report, {
          bodies: [{
            body: 0,
            rig,
            loose: Array.from({ length: partCount }, (_, i) => i),
            shape: [],
            pieces: {
              body: 0,
              interval: { start: 0, end: 10 },
              holder: -1,
              place: curve("place", [0, 0, 0]),
              attitude: curve("attitude", [0, 0, 0, 1]),
              coordinates: [],
              still: new Float64Array(0),
            },
          }],
          led: [], holds: [], contacts: [], changes: [], laws: [],
          gravity: { x: 0, y: -G, z: 0 },
          tolerance: { distance: 0.001, angle: 0.1, time: 0.001 },
          interval: { start: 0, end: 1 },
          start: "settled",
          most: 1e9,
        });
        return { one, report };
      };
      const runUnpack = (shift0: number) => {
        const { one, report } = makeCase(`unpack-${partCount}`);
        let partReads: number = 0;
        const wrapState = (raw: AutoMoviePhysicsLooseSimulation.IState): AutoMoviePhysicsLooseSimulation.IState => ({
          get part() {
            ++partReads;
            return raw.part;
          },
          places: raw.places,
          speeds: raw.speeds,
          rest: raw.rest,
          memory: raw.memory,
        });
        // Reversed order + duplicate for part 0 (with sentinel 99) + 1 unknown extra part.
        const states: AutoMoviePhysicsLooseSimulation.IState[] = [];
        for (let p: number = partCount - 1; p >= 0; --p) {
          const x: number = p === 0 ? shift0 : p * 0.5;
          states.push(wrapState({
            part: { body: 0, loose: p, link: null },
            places: Float64Array.of(x, 0, 0, x + 0.1, 0, 0),
            speeds: Float64Array.of(0, 0, 0, 0, 0, 0),
            rest: null,
            memory: new Float64Array(0),
          }));
        }
        // Duplicate for part 0 MUST lose to the earlier entry (first-wins parity with states.find).
        states.push(wrapState({
          part: { body: 0, loose: 0, link: null },
          places: Float64Array.of(99, 99, 99, 99, 99, 99),
          speeds: Float64Array.of(0, 0, 0, 0, 0, 0),
          rest: null,
          memory: new Float64Array(0),
        }));
        // Unknown part MUST emit one ordered "reference" finding.
        states.push(wrapState({
          part: { body: 0, loose: partCount + 5, link: null },
          places: Float64Array.of(0, 0, 0, 0.1, 0, 0),
          speeds: Float64Array.of(0, 0, 0, 0, 0, 0),
          rest: null,
          memory: new Float64Array(0),
        }));
        const result = unpackMemory(one, states);
        return { result, report, partReads, supplied: states.length };
      };
      const cold = runUnpack(1.25);
      const repeated = runUnpack(1.25);
      const edited = runUnpack(2.5);
      const undone = runUnpack(1.25);
      // Single linear pass: each supplied state's .part is read exactly once (N+2 vs O(N^2)).
      assert.ok(
        cold.partReads <= cold.supplied,
        `unpackMemory N=${partCount}: partReads=${cold.partReads} exceeded linear budget ${cold.supplied}`,
      );
      // First-wins duplicate handling: part 0 kept 1.25, NOT duplicate sentinel 99.
      assert.equal(cold.result.state.places[0], 1.25);
      assert.equal(edited.result.state.places[0], 2.5);
      assert.deepEqual([...cold.result.state.places], [...repeated.result.state.places]);
      assert.deepEqual([...cold.result.state.places], [...undone.result.state.places]);
      assert.deepEqual(
        cold.report.findings.map(({ kind, value }) => [kind, value]),
        [["reference", [0, partCount + 5]]],
      );
    }

    // Overflow-safe quaternion normalization in unpackMemory (1e200 and 1e-200 normalize cleanly; 0 emits range).
    const freeReport = createFindingReport("unpack-quat");
    const freeOne = prepareLoose(freeReport, {
      bodies: [{
        body: 0,
        rig: makeBoxRig(),
        loose: [],
        shape: [{ second: 0, centre: zero, inertia: Float64Array.of(0.01, 0.01, 0.01, 0, 0, 0), inner: zero }],
        pieces: null,
      }],
      led: [], holds: [], contacts: [], changes: [], laws: [],
      gravity: { x: 0, y: -G, z: 0 },
      tolerance: { distance: 0.001, angle: 0.1, time: 0.001 },
      interval: { start: 0, end: 1 },
      start: [],
      most: 1e9,
    });
    for (const scale of [1e200, 1e-200]) {
      const unpacked = unpackMemory(freeOne, [{
        part: { body: 0, link: null, loose: null },
        places: Float64Array.of(0, 0, 0, 0, 0, 0, scale),
        speeds: Float64Array.of(0, 0, 0, 0, 0, 0),
        rest: null,
        memory: new Float64Array(0),
      }]);
      assert.deepEqual([...unpacked.state.rigids.subarray(3, 7)], [0, 0, 0, 1]);
    }
    assert.deepEqual(freeReport.findings, []);
    const zeroQuat = unpackMemory(freeOne, [{
      part: { body: 0, link: null, loose: null },
      places: Float64Array.of(0, 0, 0, 0, 0, 0, 0),
      speeds: Float64Array.of(0, 0, 0, 0, 0, 0),
      rest: null,
      memory: new Float64Array(0),
    }]);
    assert.deepEqual([...zeroQuat.state.rigids.subarray(3, 7)], [0, 0, 0, 1]);
    assert.deepEqual(freeReport.findings.map(({ kind }) => kind), ["range"]);
  });
});
