import type {
  IAutoMovieResolvedRig,
  IAutoMovieRigSolid,
  IAutoMovieStagedCurve,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { AutoMoviePhysicsLooseSimulation } from "../../services/AutoMoviePhysicsLooseSimulation";
import { createFindingReport } from "../findings/createFindingReport";
import { STATE } from "../free-flight/STATE";
import { collectLoads } from "./collectLoads";
import { createState } from "./createState";
import { fitReach } from "./fitReach";
import { flyFrame } from "./flyFrame";
import { layStart } from "./layStart";
import { prepareLoose } from "./prepareLoose";
import { prepareSpan } from "./prepareSpan";
import { readMomenta } from "./readMomenta";
import { stepFrame } from "./stepFrame";
import { turnsEvenly } from "./turnsEvenly";
import { unpackMemory } from "./unpackMemory";

describe("stepFrame TR-BDF2 startup weighting, substep gating, and failure guards", (): void => {
  const zero = { x: 0, y: 0, z: 0 };
  const still = { x: 0, y: 0, z: 0, w: 1 };
  const always = { start: -1, end: 100 };

  function stillCurve(kind: IAutoMovieStagedCurve["kind"], values: readonly number[]): IAutoMovieStagedCurve {
    return {
      kind,
      width: values.length as 1 | 3 | 4,
      times: Float64Array.of(0, 100),
      coefficients: Float64Array.from(values.flatMap((v) => [v, 0, 0, 0])),
    };
  }

  function makeBoxRig(id: string, mass: number, withSolid: boolean = false): IAutoMovieResolvedRig {
    const solids: readonly IAutoMovieRigSolid[] = withSolid
      ? [{ kind: "box", id: "box", material: "wood", halfExtents: { x: 0.1, y: 0.1, z: 0.1 }, transform: { position: zero, rotation: still } }]
      : [];
    return {
      rig: {
        type: "rig",
        id,
        links: [{ id: "root", solids, mass: { mass, centre: zero, moments: { x: 0.01, y: 0.01, z: 0.01 }, products: zero } }],
        materials: [{ id: "wood", friction: 0.5, restitution: 0 }],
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
      mass: null,
    };
  }

  function makePinnedTriangleRig(): IAutoMovieResolvedRig {
    return {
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
  }

  test("pairs TR-BDF2 equal halves with 4h/3 and 2h/3 rigid load weights alongside h mesh loads and preserves momentum", (): void => {
    // Non-flown rigid (held on Y to led stand body 9) + pinned triangle mesh in a single nominal mesh substep (1/960 s).
    const dt: number = 1 / 960;
    const mass: number = 2;
    const g: number = 9.81;
    const hold: AutoMoviePhysicsLooseSimulation.IHold = {
      statement: 11,
      during: always,
      a: { type: "link", body: 0, link: 0, at: { position: zero, rotation: still } },
      b: { type: "link", body: 9, link: 0, at: { position: zero, rotation: still } },
      directions: Float64Array.of(0, 1, 0),
      turns: false,
      breaks: null,
    };
    const one = prepareLoose(createFindingReport("stepFrame-trbdf2"), {
      bodies: [
        { body: 0, rig: makeBoxRig("box", mass), loose: [], shape: [{ second: 0, centre: zero, inertia: Float64Array.of(0.01, 0.01, 0.01, 0, 0, 0), inner: zero }], pieces: null },
        {
          body: 1,
          rig: makePinnedTriangleRig(),
          loose: [0],
          shape: [],
          pieces: { body: 1, interval: { start: 0, end: 1 }, holder: -1, place: stillCurve("place", [0, 3, 0]), attitude: stillCurve("attitude", [0, 0, 0, 1]), coordinates: [], still: new Float64Array(0) },
        },
      ],
      led: [{ body: 9, link: 0, solid: null, material: null, move: { place: stillCurve("place", [0, 0, 0]), attitude: stillCurve("attitude", [0, 0, 0, 1]) } }],
      holds: [hold],
      contacts: [],
      changes: [],
      laws: [],
      gravity: { x: 0, y: -g, z: 0 },
      tolerance: { distance: 0.001, angle: 0.1, time: 0.001 },
      interval: { start: 0, end: dt },
      start: [],
      most: 1e9,
    });
    const state = createState(one, layStart(one, 0), 0, one.rest);
    const span = prepareSpan(one, 0, dt, state);
    let arrangeCalls: number = 0;
    const origArrange = span.arrange;
    const countedSpan = {
      ...span,
      arrange: (couplings: Parameters<typeof span.arrange>[0]) => {
        ++arrangeCalls;
        return origArrange(couplings);
      },
    };
    const frame = stepFrame(one, countedSpan, state, 0, dt, false, { left: 1e9 });
    assert.ok(frame !== null && frame.fault === null);
    // Single nominal turn splits into 2 smooth TR-BDF2 halves with zero discarded whole solve.
    assert.equal(frame.steps.length, 2);
    assert.equal(arrangeCalls, 2);
    const [first, second] = frame.steps;
    const h: number = dt / 2;
    assert.ok(Math.abs(first!.length - h) < 1e-12);
    assert.ok(Math.abs(second!.length - h) < 1e-12);
    assert.ok(Math.abs(first!.loadLength! - (4 * h) / 3) < 1e-12);
    assert.ok(Math.abs(second!.loadLength! - (2 * h) / 3) < 1e-12);
    // sweepMeshes sets meshLoadStart separating rigid loads from appended mesh loads.
    assert.ok(first!.meshLoadStart !== undefined && first!.meshLoadStart > 0);
    assert.ok(second!.meshLoadStart !== undefined && second!.meshLoadStart > 0);

    // Integrated hold force on led stand body 9 must satisfy exact linear momentum balance:
    // mass * (vy_end - vy_0) = (-mass * g - fy_on_stand) * dt.
    const { loads } = collectLoads(one, [frame]);
    const holdLoad = loads.find((l) => l.statement === 11);
    assert.ok(holdLoad !== undefined);
    const fy: number = holdLoad.force.coefficients[4]!;
    const dPy: number = mass * (frame.state.rigids[8]! - state.rigids[8]!);
    const impulseY: number = (-mass * g - fy) * dt;
    assert.ok(Math.abs(dPy - impulseY) < 1e-9, `dPy=${dPy} vs impulseY=${impulseY} (fy=${fy})`);
  });

  test("free flight reads no collision frames or cord endpoints without candidate pairs or cords", (): void => {
    for (const count of [8, 16]) {
      const box = makeBoxRig("box", 2, true);
      const link = box.rig.links[0]!;
      const solids = Array.from({ length: count }, (_, i) => ({ ...link.solids[0]!, id: String(i) }));
      const rig = { ...box, rig: { ...box.rig, links: [{ ...link, solids }] } };
      const end: number = 1 / 60;
      const one = prepareLoose(createFindingReport("free-flight"), {
        bodies: [{ body: 0, rig, loose: [], shape: [], pieces: null }],
        led: [], holds: [], contacts: [], changes: [], laws: [],
        gravity: { ...zero, y: -9 }, interval: { start: 0, end },
        tolerance: { distance: 0.001, angle: 0.1, time: 0.001 }, start: [], most: 1e9,
      });
      const state = createState(one, layStart(one, 0), 0, one.rest);
      const span = prepareSpan(one, 0, end, state);
      assert.equal(one.solids.length, count);
      assert.equal(span.meets.length, 0);
      let visits: number = 0;
      const watched = new Proxy(one.solids, {
        get(target, key) {
          if (typeof key === "string" && /^\d+$/.test(key)) ++visits;
          return Reflect.get(target, key);
        },
      });
      const frame = flyFrame({ ...one, solids: watched }, span, state, 0, end, { left: 1e9 });
      assert.ok(frame);
      assert.ok(Math.abs(frame.state.rigids[1]! + 4.5 * end * end) < 1e-12);
      let reads: number = 0;
      const times = Array.from({ length: count }, (_, i) => i * end / count);
      const points = { ...state, get places(): Float64Array { ++reads; return state.places; } };
      assert.equal(fitReach(one, span, points, times), state.lengths);
      assert.deepEqual({ visits, reads }, { visits: 0, reads: 0 });
    }
  });

  test("regression guard C: skips startup speculation on initial impulse, distinguishes budget exhaustion, and matches nominal turn counts", (): void => {
    const frameDt: number = 1 / 60;
    // 1. Quiet isolated rigid in 1/60 s -> 1 nominal turn (2 smooth startup halves at state.step=0, then 1 turn on next frame).
    const quiet = prepareLoose(createFindingReport("guardC-quiet"), {
      bodies: [{ body: 0, rig: makeBoxRig("box", 1), loose: [], shape: [{ second: 0, centre: zero, inertia: Float64Array.of(0.01, 0.01, 0.01, 0, 0, 0), inner: zero }], pieces: null }],
      led: [],
      holds: [],
      contacts: [],
      changes: [],
      laws: [],
      gravity: zero,
      tolerance: { distance: 0.001, angle: 0.1, time: 0.001 },
      interval: { start: 0, end: 2 * frameDt },
      start: [],
      most: 1e9,
    });
    const qState = createState(quiet, layStart(quiet, 0), 0, quiet.rest);
    const qSpan = prepareSpan(quiet, 0, 2 * frameDt, qState);
    const f1 = stepFrame(quiet, qSpan, qState, 0, frameDt, false, { left: 1e9 });
    assert.ok(f1 !== null);
    assert.equal(f1.steps.length, 2, "startup splits 1 nominal turn into 2 TR-BDF2 halves");
    const f2 = stepFrame(quiet, qSpan, f1.state, frameDt, 2 * frameDt, false, { left: 1e9 });
    assert.ok(f2 !== null);
    assert.equal(f2.steps.length, 1, "steady quiet isolated rigid takes 1 nominal turn per 1/60 s");

    // 2. Ordinary constrained rigid (hold present) -> 4 nominal turns (240 Hz) in steady 1/60 s.
    const constrained = prepareLoose(createFindingReport("guardC-constrained"), {
      bodies: [{ body: 0, rig: makeBoxRig("box", 1), loose: [], shape: [{ second: 0, centre: zero, inertia: Float64Array.of(0.01, 0.01, 0.01, 0, 0, 0), inner: zero }], pieces: null }],
      led: [{ body: 9, link: 0, solid: null, material: null, move: { place: stillCurve("place", [0, 0, 0]), attitude: stillCurve("attitude", [0, 0, 0, 1]) } }],
      holds: [{ statement: 1, during: always, a: { type: "link", body: 0, link: 0, at: { position: zero, rotation: still } }, b: { type: "link", body: 9, link: 0, at: { position: zero, rotation: still } }, directions: Float64Array.of(0, 1, 0), turns: false, breaks: null }],
      contacts: [],
      changes: [],
      laws: [],
      gravity: zero,
      tolerance: { distance: 0.001, angle: 0.1, time: 0.001 },
      interval: { start: 0, end: 2 * frameDt },
      start: [],
      most: 1e9,
    });
    const cState = createState(constrained, layStart(constrained, 0), 0, constrained.rest);
    const cSpan = prepareSpan(constrained, 0, 2 * frameDt, cState);
    const cf1 = stepFrame(constrained, cSpan, cState, 0, frameDt, false, { left: 1e9 });
    assert.ok(cf1 !== null);
    assert.equal(cf1.steps.length, 5, "4 nominal turns + 1 startup half split = 5 steps on frame 0");
    const cf2 = stepFrame(constrained, cSpan, cf1.state, frameDt, 2 * frameDt, false, { left: 1e9 });
    assert.ok(cf2 !== null);
    assert.equal(cf2.steps.length, 4, "4 nominal 240 Hz turns on steady constrained rigid");

    // The first box supports a second one. Their clock is fixed by the
    // coupling before solving, even at rest and under different loads.
    for (const y of [0, -9.81]) {
      const hold = constrained.props.holds[0]!;
      const pair = prepareLoose(createFindingReport("coupled"), {
        ...constrained.props,
        bodies: [constrained.props.bodies[0]!, {
          ...constrained.props.bodies[0]!, body: 1, rig: makeBoxRig("second", 2),
        }],
        holds: [hold, {
          ...hold, statement: 2, b: { type: "link", body: 1, link: 0, at: { position: zero, rotation: still } },
        }],
        gravity: { ...zero, y },
      });
      const initial = createState(pair, layStart(pair, 0), 0, pair.rest);
      const span = prepareSpan(pair, 0, 2 * frameDt, initial);
      const first = stepFrame(pair, span, initial, 0, frameDt, false, { left: 1e9 });
      assert.ok(first);
      const next = stepFrame(pair, span, first.state, frameDt, 2 * frameDt, false, { left: 1e9 });
      assert.ok(next);
      assert.equal(next.steps.length, 16);
      for (const body of [0, 1])
        assert.ok(Math.abs(next.state.rigids[body * STATE + 1]!) <= pair.distance);
    }

    // 3. Mesh frame -> 16 nominal turns (960 Hz).
    const meshCase = prepareLoose(createFindingReport("guardC-mesh"), {
      bodies: [{
        body: 0,
        rig: makePinnedTriangleRig(),
        loose: [0],
        shape: [],
        pieces: { body: 0, interval: { start: 0, end: 1 }, holder: -1, place: stillCurve("place", [0, 0, 0]), attitude: stillCurve("attitude", [0, 0, 0, 1]), coordinates: [], still: new Float64Array(0) },
      }],
      led: [],
      holds: [],
      contacts: [],
      changes: [],
      laws: [],
      gravity: zero,
      tolerance: { distance: 0.001, angle: 0.1, time: 0.001 },
      interval: { start: 0, end: frameDt },
      start: [],
      most: 1e9,
    });
    const mState = createState(meshCase, layStart(meshCase, 0), 0, meshCase.rest);
    const mSpan = prepareSpan(meshCase, 0, frameDt, mState);
    const mf = stepFrame(meshCase, mSpan, mState, 0, frameDt, false, { left: 1e9 });
    assert.ok(mf !== null);
    assert.equal(mf.steps.length, 16, "16 nominal 960 Hz mesh turns per 1/60 s");

    // 4. Initial impulse takes 1 full first turn (no TR-BDF2 startup split) and imparts J once.
    const impulseCase = prepareLoose(createFindingReport("guardC-impulse"), {
      bodies: [{ body: 0, rig: makeBoxRig("box", 2), loose: [], shape: [{ second: 0, centre: zero, inertia: Float64Array.of(0.01, 0.01, 0.01, 0, 0, 0), inner: zero }], pieces: null }],
      led: [],
      holds: [],
      contacts: [],
      changes: [],
      laws: [
        {
          statement: 2,
          type: "impulse",
          during: { start: 0, end: 0 },
          size: null,
          moment: null,
          impulse: { x: 4, y: 0, z: 0 },
          at: { type: "link", body: 0, link: 0, at: { position: zero, rotation: still } },
          in: { type: "moves", move: { place: stillCurve("place", [0, 0, 0]), attitude: stillCurve("attitude", [0, 0, 0, 1]) } },
        },
      ],
      gravity: zero,
      tolerance: { distance: 0.001, angle: 0.1, time: 0.001 },
      interval: { start: 0, end: 1 / 480 },
      start: [],
      most: 1e9,
    });
    const iState = createState(impulseCase, layStart(impulseCase, 0), 0, impulseCase.rest);
    const iSpan = prepareSpan(impulseCase, 0, 1 / 480, iState);
    const iFrame = stepFrame(impulseCase, iSpan, iState, 0, 1 / 480, false, { left: 1e9 });
    assert.ok(iFrame !== null);
    assert.equal(iFrame.steps.length, 1, "initial impulse skips TR-BDF2 startup speculation");
    assert.equal(iFrame.steps[0]!.loadLength, undefined);
    // Momentum change: J = 4 N*s on mass 2 kg => vx = 2 m/s.
    assert.ok(Math.abs(iFrame.state.rigids[7]! - 2) < 1e-6, `vx=${iFrame.state.rigids[7]}`);

    // 5. Exhausted budget returns null (distinct from a no-answer standStep).
    const exhausted = stepFrame(quiet, qSpan, qState, 0, frameDt, false, { left: 1 });
    assert.equal(exhausted, null);
    assert.ok(STATE === 13);
  });

  test("preserves exact power-of-two unit scaling, uninterrupted vs split clock parity, and cold A isolation after failed B", (): void => {
    const baseDt: number = 1 / 64;
    const baseG: number = 8;
    const baseM: number = 2;
    const baseV0: number = 1;

    function runScaled(sL: number, sT: number, sM: number) {
      const dt: number = baseDt * sT;
      const g: number = baseG * (sL / (sT * sT));
      const m: number = baseM * sM;
      const v0: number = baseV0 * (sL / sT);
      const inertia: number = 0.01 * sM * sL * sL;
      const one = prepareLoose(createFindingReport(`unit-${sL}-${sT}-${sM}`), {
        bodies: [{
          body: 0,
          rig: makeBoxRig("box", m),
          loose: [],
          shape: [{ second: 0, centre: zero, inertia: Float64Array.of(inertia, inertia, inertia, 0, 0, 0), inner: zero }],
          pieces: null,
        }],
        led: [],
        holds: [],
        contacts: [],
        changes: [],
        laws: [],
        gravity: { x: 0, y: -g, z: 0 },
        tolerance: { distance: 0.001 * sL, angle: 0.1, time: 0.001 * sT },
        interval: { start: 0, end: dt },
        start: [{
          part: { body: 0, link: null, loose: null },
          places: Float64Array.of(0, 1 * sL, 0, 0, 0, 0, 1),
          speeds: Float64Array.of(v0, 0, 0, 0, 0, 0),
          rest: null,
          memory: new Float64Array(0),
        }],
        most: 1e9,
      });
      const st = createState(one, layStart(one, 0), 0, one.rest);
      st.rigids[1] = 1 * sL;
      st.rigids[7] = v0;
      st.rigidsBefore.set(st.rigids);
      const sp = prepareSpan(one, 0, dt, st);
      const fr = stepFrame(one, sp, st, 0, dt, false, { left: 1e9 });
      assert.ok(fr !== null);
      return {
        x: fr.state.rigids[0]! / sL,
        y: fr.state.rigids[1]! / sL,
        vx: fr.state.rigids[7]! / (sL / sT),
        vy: fr.state.rigids[8]! / (sL / sT),
        state: fr.state,
        one,
        sp,
      };
    }

    // 1. Power-of-two length/time/mass scaling produces identical dimensionless trajectories and analytic gravity kinematics.
    const ref = runScaled(1, 1, 1);
    const scaled = runScaled(4, 2, 8);
    assert.ok(Math.abs(ref.x - baseV0 * baseDt) < 1e-12);
    assert.ok(Math.abs(ref.y - (1 - 0.5 * baseG * baseDt * baseDt)) < 1e-12);
    assert.ok(Math.abs(ref.vy - -baseG * baseDt) < 1e-12);
    assert.ok(Math.abs(scaled.x - ref.x) < 1e-12);
    assert.ok(Math.abs(scaled.y - ref.y) < 1e-12);
    assert.ok(Math.abs(scaled.vx - ref.vx) < 1e-12);
    assert.ok(Math.abs(scaled.vy - ref.vy) < 1e-12);

    // 2. Unrelated failed solve B (budget exhaustion) leaves saved state A arrays untouched and cold A parity exact.
    const snapRigids = ref.state.rigids.slice();
    const failedB = stepFrame(ref.one, ref.sp, ref.state, baseDt, 2 * baseDt, false, { left: 0 });
    assert.equal(failedB, null);
    assert.deepEqual(ref.state.rigids, snapRigids, "failed B must not mutate A's saved arrays");
    const afterA = stepFrame(ref.one, ref.sp, ref.state, baseDt, 2 * baseDt, false, { left: 1e9 });
    const coldA = stepFrame(ref.one, ref.sp, { ...ref.state, rigids: snapRigids.slice() }, baseDt, 2 * baseDt, false, { left: 1e9 });
    assert.ok(afterA !== null && coldA !== null);
    assert.deepEqual(afterA.state.rigids, coldA.state.rigids);
  });

  test("gates TR-BDF2 startup on active breakable mesh pins and mesh holds while preserving BDF2 after startup", (): void => {
    const dt: number = 1 / 960;
    function makeFreeTriangleRig(): IAutoMovieResolvedRig {
      return {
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
              damping: 0,
              rest: Float64Array.of(0, 0, 0, 1, 0, 0, 0, 0, 1),
              fixed: [],
            },
          ],
        },
        digest: "cloth-free",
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

    const rigidHold: AutoMoviePhysicsLooseSimulation.IHold = {
      statement: 10,
      during: always,
      a: { type: "link", body: 0, link: 0, at: { position: zero, rotation: still } },
      b: { type: "link", body: 9, link: 0, at: { position: zero, rotation: still } },
      directions: Float64Array.of(0, 1, 0),
      turns: false,
      breaks: null,
    };

    function runWithMeshHold(
      directions: Float64Array,
      during: { readonly start: number; readonly end: number },
      alreadyParted: boolean,
      breaksFactor: number | null,
    ) {
      // First build to read vertex 0's lumped mass m so threshold = 1.5 * m / dt.
      const baseHold = (breaks: number | null): AutoMoviePhysicsLooseSimulation.IHold => ({
        statement: 20,
        during,
        a: { type: "points", body: 1, part: 0, points: Uint32Array.of(0), weights: Float64Array.of(1) },
        b: { type: "link", body: 9, link: 0, at: { position: { x: 0, y: 3, z: 0 }, rotation: still } },
        directions,
        turns: false,
        breaks,
      });
      const probeOne = prepareLoose(createFindingReport("mesh-hold-probe"), {
        bodies: [
          { body: 0, rig: makeBoxRig("box", 2), loose: [], shape: [{ second: 0, centre: zero, inertia: Float64Array.of(0.01, 0.01, 0.01, 0, 0, 0), inner: zero }], pieces: null },
          {
            body: 1,
            rig: makeFreeTriangleRig(),
            loose: [0],
            shape: [],
            pieces: { body: 1, interval: { start: 0, end: 1 }, holder: -1, place: stillCurve("place", [0, 3, 0]), attitude: stillCurve("attitude", [0, 0, 0, 1]), coordinates: [], still: new Float64Array(0) },
          },
        ],
        led: [{ body: 9, link: 0, solid: null, material: null, move: { place: stillCurve("place", [0, 0, 0]), attitude: stillCurve("attitude", [0, 0, 0, 1]) } }],
        holds: [rigidHold, baseHold(null)],
        contacts: [],
        changes: [],
        laws: [],
        gravity: zero,
        tolerance: { distance: 0.002, angle: 0.1, time: 0.001 },
        interval: { start: 0, end: 2 * dt },
        start: [],
        most: 1e9,
      });
      const m0: number = probeOne.masses[0]!;
      const threshold: number | null = breaksFactor === null ? null : (breaksFactor * m0) / dt;
      const one = prepareLoose(createFindingReport("mesh-hold-gate"), {
        bodies: [
          { body: 0, rig: makeBoxRig("box", 2), loose: [], shape: [{ second: 0, centre: zero, inertia: Float64Array.of(0.01, 0.01, 0.01, 0, 0, 0), inner: zero }], pieces: null },
          {
            body: 1,
            rig: makeFreeTriangleRig(),
            loose: [0],
            shape: [],
            pieces: { body: 1, interval: { start: 0, end: 1 }, holder: -1, place: stillCurve("place", [0, 3, 0]), attitude: stillCurve("attitude", [0, 0, 0, 1]), coordinates: [], still: new Float64Array(0) },
          },
        ],
        led: [{ body: 9, link: 0, solid: null, material: null, move: { place: stillCurve("place", [0, 0, 0]), attitude: stillCurve("attitude", [0, 0, 0, 1]) } }],
        holds: [rigidHold, baseHold(threshold)],
        contacts: [],
        changes: [],
        laws: [],
        gravity: zero,
        tolerance: { distance: 0.002, angle: 0.1, time: 0.001 },
        interval: { start: 0, end: 2 * dt },
        start: [],
        most: 1e9,
      });
      const state = createState(one, layStart(one, 0), 0, one.rest);
      // Initial pinned point speed = 1 along X; other points at rest.
      state.speeds[0] = 1;
      if (alreadyParted) state.parted[1] = 1;
      const span = prepareSpan(one, 0, 2 * dt, state);
      let arrangeCalls: number = 0;
      const origArrange = span.arrange;
      const countedSpan = {
        ...span,
        arrange: (couplings: Parameters<typeof span.arrange>[0]) => {
          ++arrangeCalls;
          return origArrange(couplings);
        },
      };
      const frame = stepFrame(one, countedSpan, state, 0, dt, false, { left: 1e9 });
      return { one, span, state, frame, arrangeCalls };
    }

    // 1. Stationary breakable triangle pin (9-dir identity, node = -1): skips TR-BDF2 half-step,
    // stays intact under full-step reaction m/dt < 1.5*m/dt (whereas half-step 2*m/dt would break!).
    const pinRun = runWithMeshHold(Float64Array.of(1, 0, 0, 0, 1, 0, 0, 0, 1), always, false, 1.5);
    assert.ok(pinRun.frame !== null && pinRun.frame.fault === null);
    assert.equal(pinRun.frame.steps.length, 1, "active breakable mesh pin must take 1 full H step");
    assert.equal(pinRun.arrangeCalls, 1);
    assert.equal(pinRun.frame.steps[0]!.loadLength, undefined);
    assert.deepEqual(pinRun.frame.steps[0]!.parted, []);
    assert.equal(pinRun.frame.state.parted[1], 0);

    // 2. Ordinary breakable mesh level hold (3-dir along X, node = -1): same protection.
    const levelRun = runWithMeshHold(Float64Array.of(1, 0, 0), always, false, 1.5);
    assert.ok(levelRun.frame !== null && levelRun.frame.fault === null);
    assert.equal(levelRun.frame.steps.length, 1, "active breakable mesh level hold must take 1 full H step");
    assert.equal(levelRun.arrangeCalls, 1);
    assert.equal(levelRun.frame.steps[0]!.loadLength, undefined);
    assert.deepEqual(levelRun.frame.steps[0]!.parted, []);
    assert.equal(levelRun.frame.state.parted[1], 0);

    // 3. Inactive control (outside during) and already-parted control still allow TR-BDF2 startup (2 halves).
    const inactiveRun = runWithMeshHold(Float64Array.of(1, 0, 0, 0, 1, 0, 0, 0, 1), { start: 10, end: 20 }, false, 1.5);
    assert.ok(inactiveRun.frame !== null);
    assert.equal(inactiveRun.frame.steps.length, 2, "inactive breakable mesh hold must not suppress TR-BDF2");
    const partedRun = runWithMeshHold(Float64Array.of(1, 0, 0, 0, 1, 0, 0, 0, 1), always, true, 1.5);
    assert.ok(partedRun.frame !== null);
    assert.equal(partedRun.frame.steps.length, 2, "already parted mesh hold must not suppress TR-BDF2");

    // 4. Active rigid breakable hold skips startup split on step 1, then retains BDF2 (step > 0) on step 2.
    const rigidBreakOne = prepareLoose(createFindingReport("rigid-break-bdf2"), {
      bodies: [{ body: 0, rig: makeBoxRig("box", 2), loose: [], shape: [{ second: 0, centre: zero, inertia: Float64Array.of(0.01, 0.01, 0.01, 0, 0, 0), inner: zero }], pieces: null }],
      led: [{ body: 9, link: 0, solid: null, material: null, move: { place: stillCurve("place", [0, 0, 0]), attitude: stillCurve("attitude", [0, 0, 0, 1]) } }],
      holds: [{ ...rigidHold, breaks: 1000 }],
      contacts: [],
      changes: [],
      laws: [],
      gravity: { x: 0, y: -9.81, z: 0 },
      tolerance: { distance: 0.001, angle: 0.1, time: 0.001 },
      interval: { start: 0, end: 2 / 240 },
      start: [],
      most: 1e9,
    });
    const rbState = createState(rigidBreakOne, layStart(rigidBreakOne, 0), 0, rigidBreakOne.rest);
    const rbSpan = prepareSpan(rigidBreakOne, 0, 2 / 240, rbState);
    const rbFrame = stepFrame(rigidBreakOne, rbSpan, rbState, 0, 2 / 240, false, { left: 1e9 });
    assert.ok(rbFrame !== null);
    assert.equal(rbFrame.steps.length, 2, "2 nominal steps with no startup split");
    assert.ok(rbFrame.steps[0]!.state.step > 0, "step 1 hands nonzero prior step to BDF2 on step 2");
  });

  test.each([0.47, 0.5, 0.61])("a box that goes past another one %d m away in one step is caught where they meet", (gap): void => {
    const [speed, end]: readonly [number, number] = [260, 1 / 240];
    const inertia: Float64Array = Float64Array.of(0.01, 0.01, 0.01, 0, 0, 0);
    const one = prepareLoose(createFindingReport("passing"), {
      bodies: [1, 1000].map((mass, body) => ({
        body, rig: makeBoxRig(`box${body}`, mass, true), loose: [], shape: [{ second: 0, centre: zero, inertia, inner: zero }], pieces: null,
      })),
      led: [], holds: [], contacts: [], changes: [], laws: [], gravity: zero,
      tolerance: { distance: 0.001, angle: 0.1, time: 0.001 }, interval: { start: 0, end },
      start: [[0, speed], [0.2 + gap, 0]].map(([x, v], body) => ({
        part: { body, link: null, loose: null }, places: Float64Array.of(x!, 0, 0, 0, 0, 0, 1), speeds: Float64Array.of(v!, 0, 0, 0, 0, 0), rest: null, memory: new Float64Array(0),
      })),
      most: 1e9,
    });
    const state = createState(one, layStart(one, 0), 0, one.rest);
    state.rigids.set([0, 0, 0, 0, 0, 0, 1, speed, 0, 0, 0, 0, 0], 0);
    state.rigids.set([0.2 + gap, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0], STATE);
    const frame = stepFrame(one, prepareSpan(one, 0, end, state), state, 0, end, false, { left: 1e9 });
    assert.ok(frame !== null && frame.fault === null, frame?.fault?.reason);
    const struck = frame.steps.filter(({ strikes }) => strikes.length > 0);
    assert.equal(struck.length, 1);
    assert.ok(Math.abs(speed * struck[0]!.second - gap) <= one.distance + 1e-9, `after ${speed * struck[0]!.second} m`);
    const apart: number = frame.state.rigids[STATE]! - frame.state.rigids[0]!;
    assert.ok(apart >= 0.2 - one.distance - 1e-9, `${apart} m between their middles`);
  });

  test.each([1.05, 1.3, 1.5, 1.77, 1.95])("a hold parts under a load that grows in step %d after few tries", (at): void => {
    const [breaks, parts, end]: readonly [number, number, number] = [100, at / 240, 1 / 60];
    const one = prepareLoose(createFindingReport("growing-load-tries"), {
      bodies: [{ body: 0, rig: makeBoxRig("box", 2), loose: [], shape: [{ second: 0, centre: zero, inertia: Float64Array.of(0.01, 0.01, 0.01, 0, 0, 0), inner: zero }], pieces: null }],
      led: [{ body: 9, link: 0, solid: null, material: null, move: { place: stillCurve("place", [0, 0, 0]), attitude: stillCurve("attitude", [0, 0, 0, 1]) } }],
      holds: [{
        statement: 1, during: always, directions: Float64Array.of(0, 1, 0), turns: false, breaks,
        a: { type: "link", body: 0, link: 0, at: { position: zero, rotation: still } },
        b: { type: "link", body: 9, link: 0, at: { position: zero, rotation: still } },
      }],
      contacts: [], changes: [], gravity: zero, start: [], most: 1e9,
      laws: [{
        type: "force", statement: 2, during: always, force: { x: 0, y: 1, z: 0 }, moment: null,
        size: { kind: "scalar", width: 1, times: Float64Array.of(0, 1), coefficients: Float64Array.of(0, breaks / parts, 0, 0) },
        at: { type: "link", body: 0, link: 0, at: { position: zero, rotation: still } },
        in: { type: "moves", move: { place: stillCurve("place", [0, 0, 0]), attitude: stillCurve("attitude", [0, 0, 0, 1]) } },
      }],
      tolerance: { distance: 0.001, angle: 0.1, time: 0.0001 },
      interval: { start: 0, end },
    });
    const state = createState(one, layStart(one, 0), 0, one.rest);
    const span = prepareSpan(one, 0, end, state);
    let solves: number = 0;
    const counted = { ...span, arrange: (couplings: Parameters<typeof span.arrange>[0]) => { ++solves; return span.arrange(couplings); } };
    const frame = stepFrame(one, counted, state, 0, end, false, { left: 1e9 });
    const last: number = frame!.steps.findIndex((step) => step.parted.length > 0);
    const [before, parting] = [frame!.steps[last - 1]!, frame!.steps[last]!];
    // It bears all of its load up to the begin of that step and less than its load at the end.
    assert.ok(before.loaded! <= 1 && parting.loaded! > 1, `${before.loaded} and ${parting.loaded}`);
    assert.ok(parting.length <= (1 / 240 / 16) * (1 + 1e-9), `a step of ${parting.length} s`);
    // Halving takes 6 or 7 for these seconds.
    assert.ok(solves <= 5, `${solves} steps were solved`);
    // The hold gives way a little, so its load lags behind.
    assert.ok(Math.abs(parting.second - parts) <= 0.001, `${parting.second - parts} s behind`);
  });

  test("a hold under a load that grows parts within the tolerance of a second", (): void => {
    // The box stands, so the hold bears all of the load, and it bears 100 N.
    const [breaks, parts, time, end]: readonly number[] = [100, 1.3 / 240, 0.001, 1 / 60];
    const one = prepareLoose(createFindingReport("growing-load"), {
      bodies: [{ body: 0, rig: makeBoxRig("box", 2), loose: [], shape: [{ second: 0, centre: zero, inertia: Float64Array.of(0.01, 0.01, 0.01, 0, 0, 0), inner: zero }], pieces: null }],
      led: [{ body: 9, link: 0, solid: null, material: null, move: { place: stillCurve("place", [0, 0, 0]), attitude: stillCurve("attitude", [0, 0, 0, 1]) } }],
      holds: [{
        statement: 1, during: always, directions: Float64Array.of(0, 1, 0), turns: false, breaks: breaks!,
        a: { type: "link", body: 0, link: 0, at: { position: zero, rotation: still } },
        b: { type: "link", body: 9, link: 0, at: { position: zero, rotation: still } },
      }],
      contacts: [], changes: [], gravity: zero, start: [], most: 1e9,
      laws: [{
        type: "force", statement: 2, during: always, force: { x: 0, y: 1, z: 0 }, moment: null,
        size: { kind: "scalar", width: 1, times: Float64Array.of(0, 1), coefficients: Float64Array.of(0, breaks! / parts!, 0, 0) },
        at: { type: "link", body: 0, link: 0, at: { position: zero, rotation: still } },
        in: { type: "moves", move: { place: stillCurve("place", [0, 0, 0]), attitude: stillCurve("attitude", [0, 0, 0, 1]) } },
      }],
      tolerance: { distance: 0.001, angle: 0.1, time: time! },
      interval: { start: 0, end: end! },
    });
    const state = createState(one, layStart(one, 0), 0, one.rest);
    const frame = stepFrame(one, prepareSpan(one, 0, end!, state), state, 0, end!, false, { left: 1e9 });
    const parted = frame!.steps.filter((step) => step.parted.length > 0).map(({ second }) => second - parts!);
    assert.equal(parted.length, 1);
    assert.ok(parted[0]! >= 0 && parted[0]! <= time!, `${parted[0]} s behind`);
  });

  test("restarts via 2nd-order TR-BDF2 on >2x step-size increases and keeps rotated principal-axis spins in turnsEvenly (#8853)", (): void => {
    const g: number = 9.81;
    const fineDt: number = 1 / 960;
    const coarseDt: number = 1 / 240;
    const one = prepareLoose(createFindingReport("step-ratio-restart"), {
      bodies: [{ body: 0, rig: makeBoxRig("ball", 0.5), loose: [], shape: [{ second: 0, centre: zero, inertia: Float64Array.of(5e-4, 5e-4, 5e-4, 0, 0, 0), inner: zero }], pieces: null }],
      led: [],
      holds: [],
      contacts: [],
      changes: [],
      laws: [],
      gravity: { x: 0, y: -g, z: 0 },
      tolerance: { distance: 1e-5, angle: 1e-3, time: 1e-4 },
      interval: { start: 0, end: 0.1 },
      start: [{ part: { body: 0, link: null, loose: null }, places: Float64Array.of(0, 1, 0, -0.2705980500730985, -0.2705980500730985, -0.6532814824381883, 0.6532814824381883), speeds: Float64Array.of(0, 4.665, -4.665, -360, 0, 0), rest: null, memory: new Float64Array(0) }],
      most: 1e9,
    });
    const baseState = unpackMemory(one, one.props.start as readonly AutoMoviePhysicsLooseSimulation.IState[]).state;
    const span = prepareSpan(one, 0, 0.1, baseState);
    assert.ok(Math.abs(baseState.rigids[10]!) > 6, "sphere starts spinning at -2*pi rad/s");
    // 1. Rotated isotropic sphere has non-zero binary64 rounding in R*I*R^T*omega but still turns evenly.
    assert.equal(turnsEvenly(one, baseState, 0, 1 / 60), true, "rotated isotropic sphere turns evenly");
    // Off-axis asymmetric inertia must remain false so Euler precession is integrated.
    const asym = prepareLoose(createFindingReport("asym-precess"), {
      bodies: [{ body: 0, rig: makeBoxRig("asym", 1), loose: [], shape: [{ second: 0, centre: zero, inertia: Float64Array.of(0.01, 0.02, 0.03, 0, 0, 0), inner: zero }], pieces: null }],
      led: [], holds: [], contacts: [], changes: [], laws: [], gravity: zero,
      tolerance: { distance: 1e-4, angle: 1e-3, time: 1e-4 }, interval: { start: 0, end: 0.1 },
      start: [{ part: { body: 0, link: null, loose: null }, places: Float64Array.of(0, 0, 0, 0, 0, 0, 1), speeds: Float64Array.of(0, 0, 0, 10, 200, 5), rest: null, memory: new Float64Array(0) }],
      most: 1e9,
    });
    const asymState = unpackMemory(asym, asym.props.start as readonly AutoMoviePhysicsLooseSimulation.IState[]).state;
    assert.equal(turnsEvenly(asym, asymState, 0, 1 / 60), false, "off-axis asymmetric spin does not turn evenly");

    // 2. Transition from a 1/960 s prior step to a 1/240 s frame (4x > 2x BDF-2 ratio) must restart
    // via TR-BDF2 and stay exact under constant gravity instead of dropping ~8.5e-5 m in BDF-1.
    const fine = stepFrame(one, span, baseState, 0, fineDt, false, { left: 1e9 });
    assert.ok(fine !== null);
    const fineEnd = fine.state;
    const coarse = stepFrame(one, span, fineEnd, fineDt, fineDt + coarseDt, false, { left: 1e9 });
    assert.ok(coarse !== null);
    assert.equal(coarse.steps.length, 2, "4x step-size jump splits first turn into 2 TR-BDF2 halves");
    const totalT = fineDt + coarseDt;
    const expectedY = 1 + 4.665 * totalT - 0.5 * g * totalT * totalT;
    assert.ok(Math.abs(coarse.state.rigids[1]! - expectedY) < 1e-11, `y=${coarse.state.rigids[1]} vs ${expectedY}`);
    // Steady follow-up step of the same 1/240 s (ratio = 2 <= MAX_BDF2_RATIO) takes 1 BDF-2 step.
    const steady = stepFrame(one, span, coarse.state, totalT, totalT + coarseDt, false, { left: 1e9 });
    assert.ok(steady !== null);
    assert.equal(steady.steps.length, 1, "steady follow-up at ratio 2 takes 1 BDF-2 step");
    const nextT = totalT + coarseDt;
    const expectedNextY = 1 + 4.665 * nextT - 0.5 * g * nextT * nextT;
    assert.ok(Math.abs(steady.state.rigids[1]! - expectedNextY) < 1e-11, `next y=${steady.state.rigids[1]} vs ${expectedNextY}`);
    assert.ok(readMomenta(one.rigids, steady.state.rigids, nextT).length === 3);
  });
});
