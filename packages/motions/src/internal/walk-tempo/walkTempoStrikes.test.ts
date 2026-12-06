import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { walkTempoStrikes } from "./walkTempoStrikes";

describe("walkTempoStrikes", () => {
  test("keeps only numbered heel strikes, sided by their name, in time order", () => {
    assert.deepEqual(
      walkTempoStrikes({
        end: 3,
        events: [
          { name: "rightHeelStrike1", time: 1.5 },
          { name: "leftToeOff0", time: 0.9 },
          { name: "leftHeelStrike0", time: 0.5 },
          { name: "leftHeelStrike", time: 0.7 },
          { name: "leftHeelStrike2", time: 2.5 },
        ],
      }),
      [
        { time: 0.5, side: "left" },
        { time: 1.5, side: "right" },
        { time: 2.5, side: "left" },
      ],
    );
  });

  test("finds no strike in a plan that names none", () => {
    assert.deepEqual(walkTempoStrikes({ end: 1, events: [{ name: "arrive", time: 1 }] }), []);
  });
});
