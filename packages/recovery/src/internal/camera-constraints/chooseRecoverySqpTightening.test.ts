import type { IAutoMovieSimplexAtom } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { chooseRecoverySqpTightening } from "./chooseRecoverySqpTightening";

describe("chooseRecoverySqpTightening", (): void => {
  const rows: IAutoMovieSimplexAtom[] = [
    { indices: [0], values: [-1], offset: 0 },
    { indices: [0], values: [3], offset: 1 },
  ];
  // The mixed step's power law caps the margin at 0.5^2.5.
  const ceiling: number = 0.5 ** 2.5;

  test("bounds the inward margin by blend size and multiplier price", (): void => {
    // A safe tightening is bounded by both the mixed step's power law and
    // the descent available to pay the multipliers.
    const capped = chooseRecoverySqpTightening(rows, [1], [2], [0.5], 0.25, 0.5);
    assert.equal(capped.reason, "objective-cap", "the reason");
    assert.ok(capped.value !== null && Math.abs(capped.value - 1 / 24) <= 1e-15, "the capped value");
    assert.equal(capped.multiplierPrice, 6, "the price");
    assert.ok(capped.ceiling !== null && Math.abs(capped.ceiling - ceiling) <= 1e-15, "the ceiling");
  });

  test("takes the ceiling when the multipliers cost nothing", (): void => {
    const free = chooseRecoverySqpTightening(rows, [1], [0], [0.5], 0.25, 0.5);
    assert.equal(free.reason, "zero-multiplier-price", "a free margin");
    assert.ok(free.value !== null && Math.abs(free.value - ceiling) <= 1e-15, "the ceiling is the value");
  });

  test("refuses an SQP norm of one", (): void => {
    assert.throws(() => chooseRecoverySqpTightening(rows, [1], [2], [0.5], 1, 0.5));
  });
});
