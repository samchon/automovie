import assert from "node:assert/strict";
import { test } from "vitest";

import { checkKnee } from "./checkKnee";

test.each([8, 16])("landing acceleration reads each of %i spans once and respects the whole walk's time budget", (count) => {
  const seconds = count === 8 ? 3.5 : 5.5;
  const knots = Float64Array.from({ length: count + 1 }, (_, i) => i / 16);
  const coefficients = new Float64Array(count * 4);
  // The two reported landing peaks, a 2 deg/s² excess within 1 ms even
  // over 5.5 s, and a genuine 8 deg/s² excess at the last right endpoint.
  coefficients[2] = 10800.000000000002 / 2;
  coefficients[6] = -10800.000000000004 / 2;
  coefficients[10] = 5401;
  // A 5 deg/s² excess needs 0.81 ms over 3.5 s but 1.27 ms over 5.5 s.
  coefficients[14] = -5402.5;
  coefficients[15] = 16;
  coefficients[4 * count - 2] = 5401;
  coefficients[4 * count - 1] = 16;
  const inspect = (time: number) => {
    let reads = 0;
    const times = new Proxy(knots, {
      get(target, key) {
        if (key !== "length") ++reads;
        return Reflect.get(target, key, target);
      },
    });
    const excess: checkKnee.IExcess[] = [];
    checkKnee({ kind: "scalar", width: 1, times, coefficients }, 1, checkKnee.limit(seconds, time), excess);
    return { reads, failures: excess.map(({ start }) => start * 16) };
  };
  const strict = inspect(0);
  const timed = inspect(0.001);
  assert.deepEqual(strict.failures, [0, 1, 2, 3, count - 1]);
  assert.deepEqual(timed.failures, seconds === 3.5 ? [count - 1] : [3, count - 1], JSON.stringify({ strict, timed }));
  assert.ok(strict.reads <= count + 1 && timed.reads <= count + 1);
  assert.equal(checkKnee.limit(0, 0.001), 10800);
});
