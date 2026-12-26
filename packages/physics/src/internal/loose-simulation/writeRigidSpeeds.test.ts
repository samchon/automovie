import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { STATE } from "../free-flight/STATE";
import type { ILooseState } from "./ILooseState";
import { writeRigidSpeeds } from "./writeRigidSpeeds";

describe("writeRigidSpeeds BDF and trapezoidal kinematics and quaternion double-cover parity", (): void => {
  function makeFromState(
    pos0: readonly [number, number, number],
    q0: readonly [number, number, number, number],
    v0: readonly [number, number, number],
    w0: readonly [number, number, number],
    posPrev: readonly [number, number, number] = pos0,
    qPrev: readonly [number, number, number, number] = q0,
  ): ILooseState {
    const rigids = Float64Array.of(...pos0, ...q0, ...v0, ...w0);
    const rigidsBefore = Float64Array.of(...posPrev, ...qPrev, ...v0, ...w0);
    return {
      places: new Float64Array(0),
      speeds: new Float64Array(0),
      before: new Float64Array(0),
      past: new Float64Array(0),
      lengths: new Float64Array(0),
      attitudes: new Float64Array(0),
      attitudesBefore: new Float64Array(0),
      pulls: new Float64Array(0),
      marks: new Uint8Array(0),
      anchors: new Float64Array(0),
      sunk: new Float64Array(0),
      laps: [],
      jumped: false,
      step: 0,
      parted: new Uint8Array(0),
      gone: [],
      rigids,
      rigidsBefore,
      turns: new Float64Array(0),
      turnsBefore: new Float64Array(0),
      grips: new Float64Array(0),
      ties: [],
      sides: new Float64Array(0),
      spots: [],
      loosed: new Set(),
      momenta: new Float64Array(3),
      momentaBefore: new Float64Array(3),
      give: 1e-6,
      bonds: new Float64Array(0),
      bases: new Float64Array(0),
      rest: new Float64Array(0),
      rigidsRest: rigids,
      since: 0,
      swept: null,
    };
  }

  test("the same still and translating steps have the same rates in every world origin", (): void => {
    const rows = [];
    const h: number = 1 / 128;
    const zero = [0, 0, 0] as const;
    const q = [0.36, -0.48, 0, 0.8] as const;
    for (const r of [0, 0.5, 1, 2])
      for (const origin of [0, 0.8024038765061041, -0.81, 1024]) {
        // The moving axis advances by exact binary fractions, even at the translated origins.
        const y = origin === 1024 ? origin : 0;
        const step = r === 0 ? h : h * r;
        const before = makeFromState(
          [origin, y, -origin], q, [0, 2, 0], zero, [origin, y - 2 * h, -origin], q,
        );
        const state = before.rigids.slice();
        state[1] += 2 * step;
        const d: number = 1 + 2 * r;
        const reach: number = (step * (1 + r)) / d;
        writeRigidSpeeds(state, before, ((1 + r) * (1 + r)) / d, -(r * r) / d, reach);
        rows.push({ r, origin, linear: [...state.slice(7, 10)], angular: [...state.slice(10)] });
      }
    assert.ok(rows.every(({ linear, angular }) =>
      linear[0] === 0 && linear[2] === 0 && Math.abs(linear[1]! - 2) <= 8 * Number.EPSILON &&
      angular.every((rate) => rate === 0)), JSON.stringify(rows));
  });

  test("reproduces exact v(t) = v0 + g*t for quadratic gravity trajectories under trapezoidal and BDF-2", (): void => {
    const g: number = -9.81;
    const h: number = 0.01;
    const v0: number = 1.5;
    const x0: number = 0.2;
    const x1: number = x0 + v0 * h + 0.5 * g * h * h;
    const v1: number = v0 + g * h;
    const x2: number = x0 + v0 * (2 * h) + 0.5 * g * (2 * h) * (2 * h);
    const v2: number = v0 + g * (2 * h);

    // Stage 1: trapezoidal (reach = h / 2).
    const from0 = makeFromState([0, x0, 0], [0, 0, 0, 1], [0, v0, 0], [0, 0, 0]);
    const states1 = Float64Array.of(0, x1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0);
    writeRigidSpeeds(states1, from0, 1, 0, 0.5 * h, true);
    assert.ok(Math.abs(states1[8]! - v1) < 1e-12, `trapezoidal vy=${states1[8]} vs ${v1}`);

    // Stage 2: BDF-2 equal steps (near = 4/3, far = -1/3, reach = 2h/3).
    const from1 = makeFromState([0, x1, 0], [0, 0, 0, 1], [0, v1, 0], [0, 0, 0], [0, x0, 0], [0, 0, 0, 1]);
    const states2 = Float64Array.of(0, x2, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0);
    writeRigidSpeeds(states2, from1, 4 / 3, -1 / 3, (2 * h) / 3, false);
    assert.ok(Math.abs(states2[8]! - v2) < 1e-12, `BDF-2 vy=${states2[8]} vs ${v2}`);
  });

  test("gives identical angular velocity under quaternion sign flips (q vs -q) in both trapezoidal and BDF-2 modes", (): void => {
    const h: number = 1 / 120;
    const angle0: number = 0.2;
    const angle1: number = 0.25;
    const angle2: number = 0.3;
    const q = (a: number): [number, number, number, number] => [0, 0, Math.sin(a / 2), Math.cos(a / 2)];
    const neg = (v: readonly [number, number, number, number]): [number, number, number, number] => [-v[0], -v[1], -v[2], -v[3]];
    const w0: readonly [number, number, number] = [0, 0, 6];

    // Trapezoidal with q1 vs -q1.
    const fromTrap = makeFromState([0, 0, 0], q(angle0), [0, 0, 0], w0);
    const sPos = Float64Array.of(0, 0, 0, ...q(angle1), 0, 0, 0, 0, 0, 0);
    const sNeg = Float64Array.of(0, 0, 0, ...neg(q(angle1)), 0, 0, 0, 0, 0, 0);
    writeRigidSpeeds(sPos, fromTrap, 1, 0, 0.5 * h, true);
    writeRigidSpeeds(sNeg, fromTrap, 1, 0, 0.5 * h, true);
    for (let k: number = 10; k < STATE; ++k)
      assert.ok(Math.abs(sPos[k]! - sNeg[k]!) < 1e-12, `trapezoidal sign flip mismatch at ${k}`);

    // BDF-2 with qPrev vs -qPrev.
    const fromBdfPos = makeFromState([0, 0, 0], q(angle1), [0, 0, 0], w0, [0, 0, 0], q(angle0));
    const fromBdfNeg = makeFromState([0, 0, 0], q(angle1), [0, 0, 0], w0, [0, 0, 0], neg(q(angle0)));
    const bPos = Float64Array.of(0, 0, 0, ...q(angle2), 0, 0, 0, 0, 0, 0);
    const bNeg = Float64Array.of(0, 0, 0, ...q(angle2), 0, 0, 0, 0, 0, 0);
    writeRigidSpeeds(bPos, fromBdfPos, 4 / 3, -1 / 3, (2 * h) / 3, false);
    writeRigidSpeeds(bNeg, fromBdfNeg, 4 / 3, -1 / 3, (2 * h) / 3, false);
    for (let k: number = 10; k < STATE; ++k)
      assert.ok(Math.abs(bPos[k]! - bNeg[k]!) < 1e-12, `BDF-2 sign flip mismatch at ${k}`);
  });
});
