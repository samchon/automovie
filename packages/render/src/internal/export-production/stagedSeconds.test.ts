import type { IAutoMovieStagedCurve, IAutoMovieStagedMotion } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { stagedSeconds } from "./stagedSeconds";

function motion(curve: IAutoMovieStagedCurve): IAutoMovieStagedMotion {
  return {
    curves: [curve], instants: [],
    bodies: [{ coordinates: Int32Array.of(0), placements: [], exists: [] }],
  } as unknown as IAutoMovieStagedMotion;
}

test("the third pass reveals a jump that rounds away on the second", () => {
  const source = motion({
    kind: "scalar", width: 1, times: Float64Array.of(0, 1),
    coefficients: Float64Array.of(2, -1 + 1 / 33554432, 0, 0),
    repeats: { count: 3, rise: Float64Array.of(-1) },
  });
  assert.deepEqual(stagedSeconds(source, 0, { start: 0, end: 3 }), {
    keys: [0, 1, 2, 3], breaks: [2],
  });
});

test("a short trim near the end skips earlier passes and earlier pieces", () => {
  for (const length of [512, 1024]) for (const repeated of [true, false]) {
    let reads: number = 0;
    const count: number = repeated ? 1 : length;
    const times = new Proxy(Float64Array.from({ length: count + 1 }, (_, i) => i), {
      get(target, key) {
        if (typeof key === "string" && /^\d+$/u.test(key)) ++reads;
        return Reflect.get(target, key);
      },
    });
    const source = motion({
      kind: "scalar", width: 1, times, coefficients: new Float64Array(count * 4),
      ...(repeated && { repeats: { count: length, rise: Float64Array.of(0) } }),
    });
    const start: number = length - 1.5, end: number = length - 0.5;
    assert.deepEqual(stagedSeconds(source, 0, { start, end }), {
      keys: [start, length - 1, end], breaks: [],
    });
    assert.ok(reads < 100);
  }
});

test("the previous end and the next beginning retain their own rounded seconds", () => {
  const source = motion({
    kind: "scalar", width: 1, times: Float64Array.of(0.1, 0.3),
    coefficients: Float64Array.of(0, 0, 0, 0),
    repeats: { count: 12, rise: Float64Array.of(1) },
  });
  const period: number = 0.3 - 0.1;
  const seconds: Set<number> = new Set([0.41, 2.21]);
  const jumps: number[] = [];
  for (let pass: number = 0; pass < 12; ++pass)
    for (const time of [0.1, 0.3]) {
      const second: number = time + pass * period;
      if (second < 0.41 || second > 2.21) continue;
      seconds.add(second);
      if (time === 0.1) jumps.push(second);
    }
  assert.deepEqual(stagedSeconds(source, 0, { start: 0.41, end: 2.21 }), {
    keys: [...seconds].sort((a, b) => a - b), breaks: jumps,
  });
});
