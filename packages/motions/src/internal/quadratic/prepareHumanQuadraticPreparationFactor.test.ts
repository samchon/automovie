import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IHumanQuadraticBandScaled } from "./IHumanQuadraticBandScaled";
import type { IHumanQuadraticWorkspaceFactor } from "./IHumanQuadraticWorkspaceFactor";
import { prepareHumanQuadraticPreparationFactor } from "./prepareHumanQuadraticPreparationFactor";

const FACTORED: IHumanQuadraticWorkspaceFactor = {
  n: 1,
  band: 0,
  system: [new Float64Array([1])],
  forward: new Float64Array(0),
  forwardStart: new Float64Array([0, 0]),
};

/** Two constraint rows: the step sizes must be two positive values. */
const SCALED: Pick<IHumanQuadraticBandScaled, "m"> = { m: 2 };

function prepare(sigma: number): (rho: Float64Array) => IHumanQuadraticWorkspaceFactor {
  return prepareHumanQuadraticPreparationFactor(
    SCALED,
    sigma,
    (): IHumanQuadraticWorkspaceFactor => FACTORED,
  );
}

test("factors positive step sizes, one per row", () => {
  assert.equal(prepare(1e-6)(new Float64Array([0.1, 2])), FACTORED);
});

test("refuses a non-positive sigma, step size or a step count off the rows", () => {
  for (const [sigma, rho] of [
    [0, [0.1, 2]],
    [1e-6, [0.1, 0]],
    [1e-6, [0.1, -1]],
    [1e-6, [0.1]],
  ] as const)
    assert.throws(() => prepare(sigma)(new Float64Array(rho)), RangeError);
});
