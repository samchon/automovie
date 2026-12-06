import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { formationCyclePosition } from "./formationCyclePosition";

describe("formationCyclePosition", (): void => {
  // Dyadic inputs keep every sum exact, so positions compare with `equal`.
  const cadence: { advance: number; turn: number } = {
    advance: 0.25,
    turn: 0.5,
  };

  test("adds the advance and the radius-scaled turn to the phase and wraps into [0, 1)", (): void => {
    const cases: readonly (readonly [string, number, number | undefined, number])[] = [
      // 0 + 0.25, with the turn unused at the default zero radius.
      ["centre member", 0, undefined, 0.25],
      // 0.125 + 0.25 + 1.5 * 0.5 = 1.125.
      ["outer member", 0.125, 1.5, 0.125],
      // -0.75 + 0.25 = -0.5 wraps upward.
      ["negative phase", -0.75, 0, 0.5],
      // 0.75 + 0.25 lands exactly on the next cycle.
      ["whole cycle", 0.75, 0, 0],
    ];
    for (const [name, phase, radius, expected] of cases)
      assert.equal(formationCyclePosition(cadence, phase, radius), expected, name);
  });
});
