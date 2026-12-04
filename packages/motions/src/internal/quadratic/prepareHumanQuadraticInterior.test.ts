import {
  assert,
  describe,
  test,
} from "../../../../../tooling/test-runner/src/support/unit";
import { prepareHumanQuadraticInterior } from "./prepareHumanQuadraticInterior";

describe("prepareHumanQuadraticInterior", () => {
  test("projects the free minimum to a coupled hard upper bound", () => {
    const { state } = prepareHumanQuadraticInterior({
      n: 2,
      band: 1,
      p: [Float64Array.of(1, 0), Float64Array.of(1)],
      q: Float64Array.of(-2, -2),
      rows: [{ index: [0, 1], coef: [1, 1], l: -Infinity, u: 2 }],
    })();
    assert.ok(state);
    assert.ok(Math.abs(state.x[0]! - 1) <= TOLERANCE);
    assert.ok(Math.abs(state.x[1]! - 1) <= TOLERANCE);
  });

  test("leaves a fixed variable exact and reports the multiplier that cancels its gradient", () => {
    const { state } = prepareHumanQuadraticInterior({
      n: 2,
      band: 0,
      p: [Float64Array.of(1), Float64Array.of(1)],
      q: Float64Array.of(-2, -2),
      rows: [
        { index: [0], coef: [1], l: 0, u: 0 },
        { index: [1], coef: [1], l: -Infinity, u: 1, weight: 10 },
      ],
    })();
    assert.ok(state);
    assert.equal(state.x[0], 0);
    assert.ok(Math.abs(state.x[1]! - 1) <= TOLERANCE);
    assert.ok(Math.abs(state.y[0]! - 2) <= TOLERANCE);
  });

  test("meets a very steep soft bound while its coupled variable stays fixed", () => {
    const { state } = prepareHumanQuadraticInterior({
      n: 2,
      band: 1,
      p: [Float64Array.of(1, 0), Float64Array.of(1)],
      q: Float64Array.of(0, 0),
      rows: [
        { index: [1], coef: [1], l: 0, u: 0 },
        { index: [0, 1], coef: [1, 1], l: 1, u: Infinity, weight: 1e12 },
      ],
    })();
    assert.ok(state);
    assert.ok(Math.abs(state.x[0]! - 1) <= TOLERANCE);
    assert.equal(state.x[1], 0);
  });

  test("meets a very steep soft bound without a fixed variable", () => {
    const { state } = prepareHumanQuadraticInterior({
      n: 1,
      band: 0,
      p: [Float64Array.of(1)],
      q: Float64Array.of(0),
      rows: [{ index: [0], coef: [1], l: 1, u: Infinity, weight: 1e12 }],
    })();
    assert.ok(state);
    assert.ok(Math.abs(state.x[0]! - 1) <= TOLERANCE);
  });
});

const TOLERANCE: number = 1e-6;
