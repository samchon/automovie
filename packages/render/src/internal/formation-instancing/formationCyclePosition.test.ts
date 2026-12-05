import { assert, test } from "../../../../../test/src/support/unit";
import { formationCyclePosition } from "./formationCyclePosition";

test("formationCyclePosition is the fractional part of a member's phase plus the cadence's advance", (): void => {
  const cadence: { advance: number; turn: number } = {
    advance: 0.25,
    turn: 0.5,
  };
  assert.deepEqual(
    [
      formationCyclePosition(cadence, 0),
      formationCyclePosition(cadence, 0.5, 1),
      formationCyclePosition(cadence, -0.5),
    ],
    [0.25, 0.25, 0.75],
    "positions",
  );
});
