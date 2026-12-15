import { nclose } from "@automovie/config";
import assert from "node:assert/strict";
import { test } from "vitest";

import { pickUpPeakAbove } from "./pickUpPeakAbove";

test("a certified pickup speed visits each coefficient once and retains interior peaks", (): void => {
  let visits: number = 0;
  const coefficients: number[] = new Proxy([2, -1, 0.25, -0.5], {
    get(target: number[], key: string | symbol, receiver: unknown): unknown {
      if (typeof key === "string" && /^\d+$/.test(key)) ++visits;
      return Reflect.get(target, key, receiver);
    },
  });
  assert.equal(pickUpPeakAbove(coefficients, 3.75), undefined);
  assert.equal(visits, 4);
  // The endpoints vanish but |4u - 4u²| reaches one at u = 1/2.
  for (const sign of [1, -1]) {
    const rate: number[] = [0, sign * 4, -sign * 4];
    assert.ok(nclose(pickUpPeakAbove(rate, 0.99)!, 1, 0));
    assert.ok(nclose(pickUpPeakAbove(rate, 1.01)!, 1, 0));
  }
});
