import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { decideRecoveryCurveError } from "./decideRecoveryCurveError";
import type { IRecoveryErrorCell } from "./IRecoveryErrorCell";

describe("decideRecoveryCurveError", (): void => {
  /** The error t (1 - t), at most 1/4, with the bound of its control points. */
  function cell(start: number, end: number, residual: number = 0): IRecoveryErrorCell {
    const at = (t: number): number => t * (1 - t);
    const sample: number = Math.max(at(start), at(end));
    return { start, end, sample, bound: Math.max(sample, (start + end) / 2 - start * end), residual };
  }
  function split(whole: IRecoveryErrorCell, middle: number): [IRecoveryErrorCell, IRecoveryErrorCell] {
    return [cell(whole.start, middle, whole.residual), cell(middle, whole.end, whole.residual)];
  }

  test("accepts just above and rejects just below the largest error", (): void => {
    const above = decideRecoveryCurveError([cell(0, 1)], 0.25 + 1e-9, split);
    assert.equal(above.accepted, true);
    assert.ok(above.bound >= 0.25 && above.bound <= 0.25 + 1e-9);
    assert.equal(decideRecoveryCurveError([cell(0, 1)], 0.25 - 1e-9, split).accepted, false);
  });

  test("asks for a finer source when only that is in doubt", (): void => {
    const doubt = decideRecoveryCurveError([cell(0, 1, 0.01)], 0.255, split);
    assert.equal(doubt.accepted, false);
    assert.ok(doubt.coarse.length > 0);
    assert.equal(decideRecoveryCurveError([cell(0, 1, 0.01)], 0.27, split).accepted, true);
    // Beyond both the error and the doubt the fit is rejected outright.
    assert.deepEqual(decideRecoveryCurveError([cell(0, 1, 0.01)], 0.2, split).coarse, []);
  });

  test("rejects what cannot be halved any more", (): void => {
    const next: number = 1 + Number.EPSILON;
    assert.equal(decideRecoveryCurveError([{ start: 1, end: next, sample: 0, bound: 1, residual: 0 }], 0.5, split).accepted, false);
    assert.equal(decideRecoveryCurveError([cell(0, 1)], 0.3, (): null => null).accepted, false);
  });
});
