import type {
  IAutoMovieResolvedRig,
  IAutoMovieStagedCurve,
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
import { stepLoose } from "./stepLoose";
import { turnVectorBy } from "./turnVectorBy";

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
      const ft: number = Math.hypot(fx, fy, fz);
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
});
