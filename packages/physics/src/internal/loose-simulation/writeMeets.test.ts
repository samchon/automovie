import type {
  IAutoMovieResolvedRig,
  IAutoMovieStagedCurve,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { createFindingReport } from "../findings/createFindingReport";
import { createState } from "./createState";
import { layStart } from "./layStart";
import { prepareLoose } from "./prepareLoose";
import { prepareSpan } from "./prepareSpan";
import { readRigidFrame } from "./readRigidFrame";
import { writeMeets } from "./writeMeets";

describe("writeMeets feature-change sunk inheritance and compression damping", (): void => {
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

  function makePairFixture(compliance: number | null = null, restitution: number = 0) {
    const mat = { id: "stone", friction: 0.5, restitution, ...(compliance !== null ? { compliance } : {}) };
    const rig: IAutoMovieResolvedRig = {
      rig: {
        type: "rig",
        id: "box",
        links: [{ id: "root", mass: { mass: 1, centre: zero, moments: { x: 0.01, y: 0.01, z: 0.01 }, products: zero }, solids: [{ kind: "box", id: "b", material: "stone", halfExtents: { x: 0.1, y: 0.1, z: 0.1 }, transform: { position: zero, rotation: still } }] }],
        materials: [mat],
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
    const one = prepareLoose(createFindingReport("writeMeets"), {
      bodies: [{ body: 0, rig, loose: [], shape: [{ second: 0, centre: zero, inertia: Float64Array.of(0.01, 0.01, 0.01, 0, 0, 0), inner: zero }], pieces: null }],
      led: [{
        body: 1,
        link: 0,
        solid: { kind: "box", id: "floor", material: "stone", halfExtents: { x: 1, y: 0.1, z: 1 }, transform: { position: { x: 0, y: -0.1, z: 0 }, rotation: still } },
        material: mat,
        move: { place: stillCurve("place", [0, 0, 0]), attitude: stillCurve("attitude", [0, 0, 0, 1]) },
      }],
      holds: [],
      contacts: [],
      changes: [],
      laws: [],
      gravity: { x: 0, y: 0, z: 0 },
      tolerance: { distance: 0.001, angle: 0.1, time: 0.001 },
      interval: { start: 0, end: 0.1 },
      start: [],
      most: 1e8,
    });
    const state = createState(one, layStart(one, 0), 0, one.rest);
    const span = prepareSpan(one, 0, 0.1, state);
    const system = span.arrange([]);
    const meet = span.meets[0]!;
    return { one, state, system, meet };
  }

  test("inherits sunk depth on changed feature ID only for nearby (<= 4*distance), shallow, non-approaching overlaps", (): void => {
    const { one, state, system, meet } = makePairFixture();
    const distance: number = one.distance; // 0.001 -> 4 * distance = 0.004
    const priorSpot = {
      a: meet.a,
      b: meet.b,
      id: 1,
      kind: "lies" as const,
      slip: [0.02, 0, 0] as readonly [number, number, number],
      foot: [0, 0, 0] as readonly [number, number, number],
      sunk: 0.005,
      slides: true,
    };
    const from = { ...state, spots: [priorSpot] };
    const floorFrame = new Float64Array(18);
    floorFrame[3] = 1;
    floorFrame[7] = 1;
    floorFrame[11] = 1;

    function runCase(offsetX: number, depth: number, vy: number) {
      const states = state.rigids.slice();
      states[0] = offsetX;
      states[1] = 0.1 - depth;
      states[8] = vy;
      const fBox = readRigidFrame(one, states, 0, 0, -1);
      const frames: [Float64Array, Float64Array][] = one.solids.map(({ rigid }) =>
        rigid < 0 ? [floorFrame, floorFrame] : [fBox, fBox],
      );
      const boxIsA: boolean = one.solids[meet.a]!.rigid >= 0;
      const ny: number = boxIsA ? -1 : 1; // normal points from meet.a toward meet.b
      const read = [{
        meet,
        gap: -depth,
        contacts: [{
          id: 2,
          place: [offsetX, 0, 0] as readonly [number, number, number],
          normal: [0, ny, 0] as readonly [number, number, number],
          depth,
          area: 0.04,
          growth: 0,
          round: 0,
          part: 1,
        }],
        side: null,
      }];
      return writeMeets(one, system, read, states, from, frames, 1 / 480, 1 / 480, 1 / 480, false, new Map());
    }

    // 1. Inside 4*distance (0.003 <= 0.004), shallow (0.004 <= 0.005), non-approaching (vy = +0.1 -> approach = -0.1 <= 0): inherits sunk, resets slip, lies without pushing!
    const inherited = runCase(3 * distance, 0.004, 0.1);
    assert.equal(inherited.hits.length, 0);
    assert.equal(inherited.lying.length, 1);
    assert.deepEqual(inherited.lying[0]!.slip, [0, 0, 0]);
    assert.equal(inherited.lying[0]!.slides, false);

    // 2. Outside 4*distance (0.005 > 0.004): does NOT inherit -> pushes!
    const tooFar = runCase(5 * distance, 0.004, 0.1);
    assert.equal(tooFar.hits.length, 1);
    assert.equal(tooFar.lying.length, 0);

    // 3. Deeper than sunk (0.006 > 0.005): does NOT inherit -> pushes!
    const deeper = runCase(3 * distance, 0.006, 0.1);
    assert.equal(deeper.hits.length, 1);

    // 4. Approaching (vy = -1.0 -> approach = +1.0 > 0): does NOT inherit -> strikes/pushes!
    const approaching = runCase(3 * distance, 0.004, -1.0);
    assert.equal(approaching.hits.length, 1);
    assert.equal(approaching.hits[0]!.strikes, true);
  });

  test("applies overdamped compression damping for ratio > 1 on soft inelastic contacts without tensile force on release", (): void => {
    const { one, state, system, meet } = makePairFixture(1e-3, 0); // soft compliant, restitution = 0 -> ratio > 1
    const floorFrame = new Float64Array(18);
    floorFrame[3] = 1;
    floorFrame[7] = 1;
    floorFrame[11] = 1;

    function forceAt(vy: number, priorDepth: number): number {
      const states = state.rigids.slice();
      states[1] = 0.1 - 0.005;
      states[8] = vy;
      const fBox = readRigidFrame(one, states, 0, 0, -1);
      const frames: [Float64Array, Float64Array][] = one.solids.map(({ rigid }) =>
        rigid < 0 ? [floorFrame, floorFrame] : [fBox, fBox],
      );
      const boxIsA: boolean = one.solids[meet.a]!.rigid >= 0;
      const ny: number = boxIsA ? -1 : 1; // normal points from meet.a toward meet.b
      const read = [{
        meet,
        gap: -0.005,
        contacts: [{
          id: 10,
          place: [0, 0, 0] as readonly [number, number, number],
          normal: [0, ny, 0] as readonly [number, number, number],
          depth: 0.005,
          area: 0.04,
          growth: 0,
          round: 0,
          part: 1,
        }],
        side: null,
      }];
      const from = priorDepth > 0
        ? { ...state, spots: [{ a: meet.a, b: meet.b, id: 10, kind: "touches" as const, slip: [0, 0, 0] as readonly [number, number, number], foot: [0, 0, 0] as readonly [number, number, number], sunk: 0, slides: false }] }
        : state;
      const out = writeMeets(one, system, read, states, from, frames, 1 / 480, 1 / 480, 1 / 480, false, new Map());
      assert.equal(out.hits.length, 1);
      // Normal force magnitude pressing A away from B is -F · normal >= 0.
      return -(out.hits[0]!.force[1]! * ny);
    }

    const staticForce: number = forceAt(0, 0.005);
    const compressForce: number = forceAt(-0.5, 0.005); // approaching -> damped higher than static
    const releaseForce: number = forceAt(0.5, 0.005); // separating -> never tensile (>= 0) and <= static
    assert.ok(staticForce > 0, `static normal force=${staticForce}`);
    assert.ok(compressForce > staticForce, `compress=${compressForce} should exceed static=${staticForce}`);
    assert.ok(releaseForce >= 0 && releaseForce <= staticForce, `release=${releaseForce} must stay non-tensile and <= static=${staticForce}`);
  });
});
