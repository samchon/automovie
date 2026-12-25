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
import { layStart } from "./layStart";
import { prepareLoose } from "./prepareLoose";
import { prepareSpan } from "./prepareSpan";
import { stepFrame } from "./stepFrame";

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

    // 2. Ordinary constrained rigid (hold present) -> 8 nominal turns (480 Hz) in steady 1/60 s.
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
    assert.equal(cf1.steps.length, 9, "8 nominal turns + 1 startup half split = 9 steps on frame 0");
    const cf2 = stepFrame(constrained, cSpan, cf1.state, frameDt, 2 * frameDt, false, { left: 1e9 });
    assert.ok(cf2 !== null);
    assert.equal(cf2.steps.length, 8, "8 nominal 480 Hz turns on steady constrained rigid");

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
});
