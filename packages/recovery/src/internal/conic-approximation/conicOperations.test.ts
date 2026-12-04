import type { IAutoMovieRegisteredConicArc } from "@automovie/interface";

import { assert, describe, test } from "../../../../../test/src/support/unit";
import { crossRecoveryConicDirections } from "./crossRecoveryConicDirections";
import { evaluateRecoveryConic } from "./evaluateRecoveryConic";
import { findRecoveryCubicCriticalParameters } from "./findRecoveryCubicCriticalParameters";
import { measureRecoveryConicDistance } from "./measureRecoveryConicDistance";

describe("planar conic calculations", (): void => {
  test("weights only the middle projective control and keeps original endpoints", (): void => {
    const arc: IAutoMovieRegisteredConicArc = {
      domain: [10, 20], controls: [[0, 0], [3, 6], [6, 0]], weight: 2, maximumSampleErrorMm: 0,
    };
    // At the midpoint the weighted Bernstein coefficients are 1/4, 1, 1/4.
    assert.deepEqual(evaluateRecoveryConic(arc, 0.5), [3, 4]);
    assert.deepEqual(evaluateRecoveryConic(arc, 0), [0, 0]);
    assert.deepEqual(evaluateRecoveryConic(arc, 1), [6, 0]);
  });

  test("preserves determinant orientation and Euclidean millimetre distance", (): void => {
    assert.equal(crossRecoveryConicDirections([1, 2], [-3, 4]), 10);
    assert.equal(crossRecoveryConicDirections([-3, 4], [1, 2]), -10);
    assert.equal(crossRecoveryConicDirections([2, 4], [1, 2]), 0);
    assert.equal(measureRecoveryConicDistance([2, -3], [-1, 1]), 5);
  });

  test("finds the isolated common velocity root even when curvature is identically zero", (): void => {
    // The x-coordinate is 3u(1-u), so dx/du vanishes at u = 1/2.
    const result = findRecoveryCubicCriticalParameters([[0, 0], [1, 0], [1, 0], [0, 0]]);
    assert.equal(result.collinear, true);
    assert.deepEqual(result.breaks, [0.5]);
    assert.deepEqual(result.stationary, [0.5]);
    assert.deepEqual(result.zeroCurvature, []);
    const constant = findRecoveryCubicCriticalParameters([[2, 3], [2, 3], [2, 3], [2, 3]]);
    assert.deepEqual(constant.stationary, []);
    assert.match(constant.diagnostics[0]!, /every parameter is stationary/u);
  });
});
