import type { IAutoMovieQuaternion, IAutoMovieVector3 } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { preparePrehensionTransport } from "./preparePrehensionTransport";

/** Minimum-jerk share 10u^3 - 15u^4 + 6u^5 (Flash and Hogan 1985). */
function share(u: number): number {
  const s: number = Math.min(1, Math.max(0, u));
  return s * s * s * (10 - 15 * s + 6 * s * s);
}

function near(a: IAutoMovieVector3, b: IAutoMovieVector3, eps: number): boolean {
  return (
    Math.abs(a.x - b.x) <= eps &&
    Math.abs(a.y - b.y) <= eps &&
    Math.abs(a.z - b.z) <= eps
  );
}

describe("preparePrehensionTransport", () => {
  const identity: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };
  // A half turn about y.
  const turned: IAutoMovieQuaternion = { x: 0, y: 1, z: 0, w: 0 };
  const from: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
  const to: IAutoMovieVector3 = { x: 0.4, y: 1, z: 0.2 };
  const approach: IAutoMovieVector3 = { x: 0, y: 0, z: 2 };

  test("carries a direct reach on one minimum-jerk unit, stopping on the grasp", () => {
    const plan = preparePrehensionTransport(from, to, approach, 0, { from: identity, to: turned }, 0.8);
    assert.equal(plan.duration, 0.8);
    assert.ok(near(plan.wrist(0), from, 1e-15));
    assert.ok(near(plan.wrist(0.8), to, 1e-12));
    // Symmetric profile: the midpoint at half the time.
    assert.ok(near(plan.wrist(0.4), { x: 0.2, y: 1, z: 0.1 }, 1e-12));
    // At a quarter of the time the share is 10/64 - 15/256 + 6/1024.
    const q: number = share(0.25);
    assert.ok(near(plan.wrist(0.2), { x: 0.4 * q, y: 1, z: 0.2 * q }, 1e-12));
    // Before and after the transport, its ends.
    assert.ok(near(plan.wrist(-1), from, 1e-15));
    assert.ok(near(plan.wrist(5), to, 1e-12));
  });

  test("superposes the approach unit along the approach axis onto the grasp", () => {
    const setback: number = 0.1;
    const plan = preparePrehensionTransport(from, to, approach, setback, { from: identity, to: turned }, 1);
    // The via point lies the setback behind the grasp along the unit approach.
    const via: IAutoMovieVector3 = { x: 0.4, y: 1, z: 0.1 };
    // First unit over [0, 0.75], second over [0.45, 1] (PREHENSION_APPROACH).
    for (const t of [0.2, 0.5, 0.6, 0.9]) {
      const a: number = share(t / 0.75);
      const b: number = share((t - 0.45) / 0.55);
      const expected: IAutoMovieVector3 = {
        x: from.x + (via.x - from.x) * a + (to.x - via.x) * b,
        y: 1,
        z: from.z + (via.z - from.z) * a + (to.z - via.z) * b,
      };
      assert.ok(near(plan.wrist(t), expected, 1e-12), `t = ${t}`);
    }
    assert.ok(near(plan.wrist(1), to, 1e-12));
    // The wrist comes to rest on the grasp: no motion over the last instant.
    assert.ok(near(plan.wrist(1 - 1e-4), to, 1e-9));
  });

  test("finishes the hand's turn by the approach unit's start", () => {
    const plan = preparePrehensionTransport(from, to, approach, 0.1, { from: identity, to: turned }, 1);
    const start = plan.turn(0);
    assert.ok(Math.abs(Math.abs(start.w) - 1) < 1e-12);
    const done = plan.turn(0.45);
    assert.ok(Math.abs(Math.abs(done.y) - 1) < 1e-12);
    // Halfway through the turn, a quarter turn about y.
    const half = plan.turn(0.225);
    assert.ok(Math.abs(Math.abs(half.y) - Math.SQRT1_2) < 1e-12);
    assert.ok(Math.abs(Math.abs(half.w) - Math.SQRT1_2) < 1e-12);
  });

  test("refuses a transport without positive duration", () => {
    assert.throws(() =>
      preparePrehensionTransport(from, to, approach, 0, { from: identity, to: turned }, 0),
    );
  });
});
