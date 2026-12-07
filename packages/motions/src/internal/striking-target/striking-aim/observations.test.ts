import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { observations } from "./observations";

describe("striking-aim/observations", () => {
  test("emits ascending observation times from launch by step up to impact - delay - shortest", () => {
    // launch = 1.0, impact = 2.0, delay = 0.2, shortest = 0.3 => last = 1.5; step = 0.2 => [1.0, 1.2, 1.4].
    const times = observations({
      launch: 1.0,
      impact: 2.0,
      delay: 0.2,
      shortest: 0.3,
      step: 0.2,
    });
    assert.equal(times.length, 3);
    for (const [i, expected] of [1.0, 1.2, 1.4].entries())
      assert.ok(Math.abs(times[i]! - expected) < 1e-12);

    // Always includes launch even when impact - delay - shortest < launch.
    assert.deepEqual(
      observations({ launch: 1.0, impact: 1.2, delay: 0.2, shortest: 0.2, step: 0.1 }),
      [1.0],
    );
  });

  test("throws when impact is not strictly after launch", () => {
    assert.throws(
      () => observations({ launch: 1.0, impact: 1.0, delay: 0.1, shortest: 0.1, step: 0.1 }),
      /after its launch/,
    );
    assert.throws(
      () => observations({ launch: 1.0, impact: 0.9, delay: 0.1, shortest: 0.1, step: 0.1 }),
      /after its launch/,
    );
  });
});
