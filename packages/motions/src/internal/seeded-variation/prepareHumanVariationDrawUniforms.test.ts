import type { IAutoMovieRandom } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareHumanVariationDrawUniforms } from "./prepareHumanVariationDrawUniforms";

/** A random source whose c-th float is fixed. */
function fixed(floats: readonly number[]): IAutoMovieRandom {
  return {
    seed: "fixed",
    block: (): [number, number, number, number] => [0, 0, 0, 0],
    uint32: (): number => 0,
    float: (index: number): number => floats[index]!,
    stream: (): IAutoMovieRandom => fixed(floats),
  };
}

const fraction = (x: number): number => x - Math.floor(x);

describe("prepareHumanVariationDrawUniforms", () => {
  // Roberts' R_d sequence: alpha_c = phi_d^-(c+1), phi_d the real root of
  // x^(d+1) = x + 1 (the golden ratio, the plastic number, ...).
  const phi = (d: number): number => {
    let x: number = 1.5;
    for (let k: number = 0; k < 200; ++k) x = (x + 1) ** (1 / (d + 1));
    return x;
  };

  test("adds the draw index times the R_d generator to each seeded offset, modulo 1", () => {
    for (const count of [1, 2, 3] as const) {
      const offsets: number[] = [0.1, 0.7, 0.35].slice(0, count);
      const uniforms = prepareHumanVariationDrawUniforms(count);
      for (const index of [0, 1, 5, 1000]) {
        const values: number[] = uniforms({ random: fixed(offsets), index });
        assert.equal(values.length, count);
        values.forEach((value: number, c: number): void => {
          const expected: number = fraction(offsets[c]! + index * phi(count) ** -(c + 1));
          assert.ok(Math.abs(value - expected) < 1e-9);
          assert.ok(value >= 0 && value < 1);
        });
      }
    }
  });
});
