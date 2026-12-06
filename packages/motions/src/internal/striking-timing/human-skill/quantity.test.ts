import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { nclose } from "../../../../../../tooling/test-runner/src/support/numeric/nclose";
import { prepareScatter } from "./prepareScatter";
import { quantity } from "./quantity";
import { resolve } from "./resolve";

/** Binary64 rounding of a cubic and two products at these magnitudes. */
const ROUNDING: number = 64 * Number.EPSILON;

test("eases a quantity from its novice to its elite value by smoothstep", () => {
  // Smoothstep 3x² - 2x³ at a quarter is 5/32, so 10 eases 5/32 of the way
  // toward 2. The ends and the middle are exact.
  for (const [path, expected] of [
    [0, 10],
    [0.25, 10 - 8 * (5 / 32)],
    [0.5, 6],
    [1, 2],
  ] as const)
    assert.ok(
      nclose(
        quantity(resolve({ type: "continuous", p: 0.5, axes: { path } }, "take"), "path", 10, 2),
        expected,
        ROUNDING,
      ),
      `path ${path}`,
    );
});

test("scatters by the path axis's impulse per second over the distance", () => {
  // The impulse eases from 12 to 4 mm by the same 5/32; 3 m over half a
  // second scales it by 6.
  const scatter = prepareScatter(
    resolve({ type: "continuous", p: 0.5, axes: { path: 0.25 } }, "take"),
  );
  const impulse: number = 0.012 - 0.008 * (5 / 32);
  assert.ok(nclose(scatter(3, 0.5), impulse * 6, ROUNDING));
  assert.ok(nclose(scatter(1.5, 0.25), impulse * 6, ROUNDING));
});
