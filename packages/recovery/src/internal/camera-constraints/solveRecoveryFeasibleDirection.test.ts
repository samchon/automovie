import { nclose } from "@automovie/config";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieSimplexAtom } from "@automovie/interface";

import { recoveryCancellation } from "../cancellation/recoveryCancellation";
import { solveRecoveryFeasibleDirection } from "./solveRecoveryFeasibleDirection";
import { requireRecoveryValue } from "../test/requireRecoveryValue";

describe("solveRecoveryFeasibleDirection", (): void => {
  test("solves the simplex dual and refuses an objective offset", (): void => {
    // The independent one-dimensional simplex solution gives the known
    // primal direction without reusing the solver.

    const rows: IAutoMovieSimplexAtom[] = [
      { indices: [0], values: [-1], offset: 0 },
      { indices: [0], values: [1], offset: 1 },
    ];
    const direction: NonNullable<ReturnType<typeof solveRecoveryFeasibleDirection>["value"]> =
      requireRecoveryValue(solveRecoveryFeasibleDirection(1, rows, 1e-16, 10000));
    assert.equal(
      direction.step.length === 1 && nclose(direction.step[0], 0.5, 1e-6),
      true,
      "the step",
    );
    assert.equal(
      direction.multipliers.length === 2 &&
        nclose(direction.multipliers[0], 0.75, 1e-6) &&
        nclose(direction.multipliers[1], 0.25, 1e-6),
      true,
      "the multipliers",
    );
    assert.throws(
      (): unknown =>
        solveRecoveryFeasibleDirection(
          1,
          [{ indices: [0], values: [-1], offset: 1 }, rows[1]],
          1e-16,
          10000,
        ),
      "an objective with an offset",
    );
  });

  test("stops at the cancellation and at the iteration limit", (): void => {
    // Two opposed atoms of unequal length need more than one transfer.
    const rows: IAutoMovieSimplexAtom[] = [
      { indices: [0, 1], values: [-1, 0.3], offset: 0 },
      { indices: [0], values: [1], offset: 0.1 },
      { indices: [1], values: [-2], offset: 0.2 },
    ];
    let polls: number = 0;
    const free: ReturnType<typeof solveRecoveryFeasibleDirection> =
      solveRecoveryFeasibleDirection(2, rows, 1e-16, 10000, (): undefined => {
        polls++;
      });
    assert.ok(free.success && free.value.iterations > 1 && polls > free.value.iterations);
    const stopped: ReturnType<typeof recoveryCancellation> = recoveryCancellation("direction");
    for (const last of [1, polls]) {
      let count: number = 0;
      const ended: ReturnType<typeof solveRecoveryFeasibleDirection> =
        solveRecoveryFeasibleDirection(2, rows, 1e-16, 10000, () => (++count === last ? stopped : undefined));
      assert.ok(!ended.success && ended.errors[0] === stopped.errors[0] && count === last);
    }
    const limited: ReturnType<typeof solveRecoveryFeasibleDirection> = solveRecoveryFeasibleDirection(2, rows, 1e-16, 1);
    assert.ok(limited.success && limited.value.iterations === 1 && !limited.value.certified);
  });
});
