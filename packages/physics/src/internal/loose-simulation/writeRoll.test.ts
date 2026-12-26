import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMoviePhysicsLooseSimulation } from "../../services/AutoMoviePhysicsLooseSimulation";
import { createFindingReport } from "../findings/createFindingReport";
import { prepareLoose } from "./prepareLoose";
import { createState } from "./createState";
import { layStart } from "./layStart";
import { prepareSpan } from "./prepareSpan";
import { writeRoll } from "./writeRoll";

describe("writeRoll torsional patch bounds and energy dissipation", (): void => {
  const zero = { x: 0, y: 0, z: 0 };
  const still = { x: 0, y: 0, z: 0, w: 1 };

  function makeFrame(wy: number): Float64Array {
    // 18-number frame: position(3), R(9), v(3), w(3)
    const f = new Float64Array(18);
    f[3] = 1;
    f[7] = 1;
    f[11] = 1;
    f[16] = wy;
    return f;
  }

  function makeRotatedFrame(angleY: number, wy: number): Float64Array {
    const c = Math.cos(angleY);
    const s = Math.sin(angleY);
    const f = new Float64Array(18);
    f[3] = c;
    f[5] = s;
    f[7] = 1;
    f[9] = -s;
    f[11] = c;
    f[16] = wy;
    return f;
  }

  function makeRollFixture() {
    const one = prepareLoose(createFindingReport("writeRoll"), {
      bodies: [
        {
          body: 0,
          rig: {
            rig: {
              type: "rig",
              id: "ball",
              links: [{ id: "root", mass: { mass: 1, centre: zero, moments: { x: 0.004, y: 0.004, z: 0.004 }, products: zero }, solids: [{ kind: "sphere", id: "s", material: "rubber", radius: 0.1, transform: { position: zero, rotation: still } }] }],
              materials: [{ id: "rubber", friction: 0.5, restitution: 0, compliance: 1e-4 }],
              loose: [],
            },
            digest: "ball",
            links: [{ id: "root", parent: -1, last: 0, joint: -1, first: -1, count: 0 }],
            coordinates: [],
            sites: [],
            shares: [],
            couplings: [],
            ends: [],
            carriers: [],
            symmetries: [],
            mass: 1,
          },
          loose: [],
          shape: [{ second: 0, centre: zero, inertia: Float64Array.of(0.004, 0.004, 0.004, 0, 0, 0), inner: zero }],
          pieces: null,
        },
      ],
      led: [
        {
          body: 1,
          link: 0,
          solid: { kind: "box", id: "floor", material: "rubber", halfExtents: { x: 1, y: 0.1, z: 1 }, transform: { position: { x: 0, y: -0.1, z: 0 }, rotation: still } },
          material: { id: "rubber", friction: 0.5, restitution: 0, compliance: 1e-4 },
          move: {
            place: { kind: "place", width: 3, times: Float64Array.of(0, 10), coefficients: Float64Array.of(0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0) },
            attitude: { kind: "attitude", width: 4, times: Float64Array.of(0, 10), coefficients: Float64Array.of(0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0) },
          },
        },
      ],
      holds: [],
      contacts: [],
      changes: [],
      laws: [],
      gravity: { x: 0, y: -9.81, z: 0 },
      tolerance: { distance: 0.001, angle: 0.1, time: 0.001 },
      interval: { start: 0, end: 0.1 },
      start: [],
      most: 1e8,
    });
    const state = createState(one, layStart(one, 0), 0, one.rest);
    const span = prepareSpan(one, 0, 0.1, state);
    const system = span.arrange([]);
    const meet = span.meets[0]!;
    return { one, system, meet };
  }

  test("returns null with zero normal push, zero torsional moment with zero patch, and bounds |Mn| <= (2/3)*mu*N*R while storing elastic angle only", (): void => {
    const { system, meet } = makeRollFixture();
    const grips = [{ node: system.rigids[0]!, point: -1, share: 1, arm: [0, -0.1, 0] as readonly [number, number, number] }];
    const frames: [Float64Array, Float64Array][] = [
      [makeFrame(5), makeRotatedFrame(0.01, 5)],
      [makeFrame(0), makeFrame(0)],
    ];

    // 1. No normal push -> null.
    const noPush = writeRoll(system, meet, [], [], grips, frames, 1e-4, undefined, 1 / 480);
    assert.equal(noPush, null);

    // 2. Zero patch width (`wides = [0]`) -> zero torsional moment.
    const N: number = 10;
    const hit = {
      meet,
      depth: 0.001,
      sinks: 0.001,
      first: 0.0005,
      force: [0, -N, 0] as readonly [number, number, number],
      place: [0, 0, 0] as readonly [number, number, number],
      normal: [0, 1, 0] as readonly [number, number, number],
      approach: [0, 0, 0] as readonly [number, number, number],
      strikes: false,
      turns: false,
      spot: { a: meet.a, b: meet.b, id: 1, kind: "touches" as const, slip: [0, 0, 0] as readonly [number, number, number], foot: [0, 0, 0] as readonly [number, number, number], sunk: 0, slides: false },
    };
    const zeroPatch = writeRoll(system, meet, [hit], [0], grips, frames, 1e-4, undefined, 1 / 480);
    assert.ok(zeroPatch !== null);
    assert.equal(zeroPatch.moment[1], 0, "zero patch width produces zero drill moment");

    // 3. Saturated spin -> |Mn| <= (2/3) * mu * N * R.
    const patchRadius: number = 0.03;
    const limit: number = (2 / 3) * meet.rule.friction * N * patchRadius;
    const satRoll = writeRoll(system, meet, [hit], [patchRadius], grips, frames, 1e-4, undefined, 1 / 480);
    assert.ok(satRoll !== null);
    assert.ok(Math.abs(satRoll.moment[1]!) <= limit + 1e-12, `|Mn|=${Math.abs(satRoll.moment[1]!)} exceeds limit=${limit}`);

    // 4. Small damped twist inside stick cone stores elastic angle only (not the damped velocity term).
    const smallAngle: number = 1e-6;
    const smallFrames: [Float64Array, Float64Array][] = [
      [makeFrame(0.01), makeRotatedFrame(smallAngle, 0.01)],
      [makeFrame(0), makeFrame(0)],
    ];
    const stuckRoll = writeRoll(system, meet, [hit], [patchRadius], grips, smallFrames, 1e-3, undefined, 1 / 480);
    assert.ok(stuckRoll !== null);
    assert.ok(Math.abs(stuckRoll.moment[1]!) <= limit + 1e-12);
    // Stored slip along normal matches elastic spin angle (smallAngle), not spin + 4*reach*wy.
    assert.ok(Math.abs(Math.abs(stuckRoll.spot.slip[1]!) - smallAngle) < 1e-9, `stored slip=${stuckRoll.spot.slip[1]} vs elastic=${smallAngle}`);
  });

  test("unforced spinning ball arrest never increases combined kinetic plus elastic energy", (): void => {
    const stillCurve = (kind: "place" | "attitude", values: readonly number[]) => ({
      kind,
      width: values.length as 3 | 4,
      times: Float64Array.of(0, 10),
      coefficients: Float64Array.from(values.flatMap((v) => [v, 0, 0, 0])),
    });
    const ballRig = {
      rig: {
        type: "rig" as const,
        id: "ball",
        links: [{ id: "root", mass: { mass: 1, centre: zero, moments: { x: 0.004, y: 0.004, z: 0.004 }, products: zero }, solids: [{ kind: "sphere" as const, id: "s", material: "rubber", radius: 0.1, transform: { position: zero, rotation: still } }] }],
        materials: [{ id: "rubber", friction: 0.5, restitution: 0, compliance: 1e-4 }],
        loose: [],
      },
      digest: "ball",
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
    const inertia: number = (2 / 5) * 1 * 0.1 * 0.1;
    const w0: number = 4;
    const res = AutoMoviePhysicsLooseSimulation.simulate({
      bodies: [{ body: 0, rig: ballRig, loose: [], shape: [{ second: 0, centre: zero, inertia: Float64Array.of(inertia, inertia, inertia, 0, 0, 0), inner: zero }], pieces: null }],
      led: [{
        body: 1,
        link: 0,
        solid: { kind: "box", id: "floor", material: "rubber", halfExtents: { x: 1, y: 0.1, z: 1 }, transform: { position: { x: 0, y: -0.1, z: 0 }, rotation: still } },
        material: { id: "rubber", friction: 0.5, restitution: 0, compliance: 1e-4 },
        move: { place: stillCurve("place", [0, 0, 0]), attitude: stillCurve("attitude", [0, 0, 0, 1]) },
      }],
      holds: [],
      contacts: [],
      changes: [],
      laws: [],
      gravity: { x: 0, y: -9.81, z: 0 },
      tolerance: { distance: 0.001, angle: 0.1, time: 0.001 },
      interval: { start: 0, end: 0.1 },
      start: [{
        part: { body: 0, link: null, loose: null },
        places: Float64Array.of(0, 0.1, 0, 0, 0, 0, 1),
        speeds: Float64Array.of(0, 0, 0, 0, w0, 0),
        rest: null,
        memory: new Float64Array(0),
      }],
      most: 1e9,
    });
    assert.ok(res.success);
    const initialKE: number = 0.5 * inertia * w0 * w0;
    const endSpeeds = res.value.end[0]!.speeds;
    const finalKE: number =
      0.5 * (endSpeeds[0]! ** 2 + endSpeeds[1]! ** 2 + endSpeeds[2]! ** 2) +
      0.5 * inertia * (endSpeeds[3]! ** 2 + endSpeeds[4]! ** 2 + endSpeeds[5]! ** 2);
    assert.ok(finalKE <= initialKE + 1e-6, `finalKE=${finalKE} exceeded initialKE=${initialKE}`);
    assert.ok(Math.abs(endSpeeds[4]!) < w0, "spin decelerates under patch drill friction");
  });
});
