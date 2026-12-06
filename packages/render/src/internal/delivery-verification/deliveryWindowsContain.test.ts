import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { deliveryWindowsContain } from "./deliveryWindowsContain";
import type { IDeliveryInterval } from "./IDeliveryInterval";

describe("deliveryWindowsContain", (): void => {
  const WINDOWS: IDeliveryInterval[] = [
    { start: { ticks: 1, timeBase: [1, 1] }, end: { ticks: 2, timeBase: [1, 1] } },
    { start: { ticks: 4, timeBase: [1, 1] }, end: { ticks: 5, timeBase: [1, 1] } },
  ];

  test("contains a window's start and interior but not its end", (): void => {
    assert.equal(deliveryWindowsContain(WINDOWS, { ticks: 1, timeBase: [1, 1] }), true);
    assert.equal(deliveryWindowsContain(WINDOWS, { ticks: 3, timeBase: [1, 2] }), true);
    assert.equal(deliveryWindowsContain(WINDOWS, { ticks: 2, timeBase: [1, 1] }), false);
  });

  test("misses instants between and outside the windows", (): void => {
    assert.equal(deliveryWindowsContain(WINDOWS, { ticks: 3, timeBase: [1, 1] }), false);
    assert.equal(deliveryWindowsContain(WINDOWS, { ticks: 0, timeBase: [1, 1] }), false);
    assert.equal(deliveryWindowsContain([], { ticks: 1, timeBase: [1, 1] }), false);
  });
});
