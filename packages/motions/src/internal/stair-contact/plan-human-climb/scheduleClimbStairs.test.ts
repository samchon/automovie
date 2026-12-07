import { assert, describe, test } from "../../../../../../test/src/support/unit";
import { scheduleClimbStairs } from "./scheduleClimbStairs";

describe("scheduleClimbStairs", () => {
  test("partitions arrival proportionally to step weights, computes toeOff from swing share, and clamps moves to duration", () => {
    // Weights [1, 3] over arrival = 4 s => periods 1 s and 3 s; swing = 0.4 => toeOff1 = 0.6, toeOff2 = 2.8.
    const { moves, instants } = scheduleClimbStairs(
      [
        { side: "left", level: 1 },
        { side: "right", level: 2 },
      ],
      { durations: [1, 3], swing: 0.4 },
      4,
      3.5,
    );
    assert.equal(moves.length, 2);
    assert.ok(Math.abs(moves[0]!.start - 0.6) < 1e-12);
    assert.ok(Math.abs(moves[0]!.end - 1.0) < 1e-12);
    assert.ok(Math.abs(moves[1]!.start - 2.8) < 1e-12);
    // Clamped to duration = 3.5 even though arrival = 4.
    assert.ok(Math.abs(moves[1]!.end - 3.5) < 1e-12);

    assert.deepEqual(
      instants.map(({ name }) => name),
      ["toeOff1", "treadContact1", "toeOff2", "treadContact2"],
    );
    assert.ok(Math.abs(instants[0]!.time - 0.6) < 1e-12);
    assert.ok(Math.abs(instants[1]!.time - 1.0) < 1e-12);
    assert.ok(Math.abs(instants[2]!.time - 2.8) < 1e-12);
    assert.ok(Math.abs(instants[3]!.time - 4.0) < 1e-12);
  });
});
