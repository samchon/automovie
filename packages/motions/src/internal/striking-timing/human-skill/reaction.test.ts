import { AutoMovieEngineRandom } from "@automovie/engine";
import type { IAutoMovieRandom } from "@automovie/interface";

import { nclose } from "../../../../../../test/src/support/numeric/nclose";
import { assert, describe, test } from "../../../../../../test/src/support/unit";
import { reaction } from "./reaction";

const ROUNDING: number = 64 * Number.EPSILON;
const BASE: IAutoMovieRandom = AutoMovieEngineRandom.createRandom("0000000000000000");

function indexed(samples: readonly number[]): IAutoMovieRandom {
  return {
    ...BASE,
    float: (i: number): number => {
      const value: number | undefined = samples[i];
      if (value === undefined) throw new Error(`Unexpected draw index ${i}`);
      return value;
    },
  };
}

describe("reaction", () => {
  test("sums Hohle (1965) ex-Gaussian normal and exponential components from the requested index", () => {
    // At u0 = 0.5, u1 = 0.5: Box-Muller cosine gives Z = -sqrt(ln 4).
    // At u2 = 0.5: exponential -tau * ln(1 - 0.5) = tau * ln 2.
    const z: number = -Math.sqrt(Math.log(4));
    const actual: number = reaction(
      { mu: 0.3, sigma: 0.125, tau: 0.25 },
      indexed([0.75, 0.5, 0.5, 0.5]),
      1,
    );
    assert.ok(
      nclose(actual, 0.3 + 0.125 * z + 0.25 * Math.log(2), ROUNDING),
    );
  });

  test("bounds the exponential tail when the third draw reaches 1", () => {
    // At u0 = 0.5, u1 = 0.25: cos(pi/2) = 0 so normal component is 0;
    // 1 - u2 clamped at 1e-12 gives -tau * ln(1e-12) = 12 * tau * ln(10).
    const actual: number = reaction(
      { mu: 0.2, sigma: 0.1, tau: 0.05 },
      indexed([0.5, 0.25, 1]),
    );
    assert.ok(nclose(actual, 0.2 + 0.05 * 12 * Math.log(10), 1e-12));
  });
});
