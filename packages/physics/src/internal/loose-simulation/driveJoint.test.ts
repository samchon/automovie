import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IJointDrive } from "./IJointDrive";
import { driveJoint } from "./driveJoint";

describe("The drive of a joint", (): void => {
  const near = (actual: number, expected: number): void =>
    assert.ok(Math.abs(actual - expected) <= 1e-9 * Math.max(1, Math.abs(expected)), `${actual} is not ${expected}`);

  /** Turn an arm with an inertia under a constant load for a second, and give its value at the end. */
  function play(drive: Omit<IJointDrive, "wanted" | "rate">, load: number, steps: number): { value: number; side: number; rounds: number } {
    const inertia: number = 0.4;
    const step: number = 1 / steps;
    let [value, speed, most]: [number, number, number] = [0, 0, 0];
    let side: Parameters<typeof driveJoint>[5] = 0;
    for (let at: number = 1; at <= steps; ++at) {
      const wanted: number = 0.5 * at * step;
      const from: number = value;
      const own: number = speed;
      for (let round: number = 0; ; ++round) {
        const pulled = driveJoint({ ...drive, wanted, rate: 0.5 }, value, (value - from) / step, 1 / step, 1e-9, side, round > 0);
        most = Math.max(most, round);
        // The drive is straight in pieces, so the step is exact once the side stays.
        if (round > 0 && pulled.side === side) break;
        side = pulled.side;
        const miss: number = inertia * ((value - from) / step - own) / step + load + pulled.pull;
        value -= miss / (inertia / (step * step) + pulled.slope);
        assert.ok(round < 8, "the sides do not settle");
      }
      speed = (value - from) / step;
    }
    return { value, side, rounds: most };
  }

  test("a drive within its strength follows the played motion under any load that it can bear", (): void => {
    for (const load of [-30, 0, 30]) {
      const { value, side, rounds } = play({ raising: 100, lowering: 100, yields: null }, load, 100);
      assert.ok(Math.abs(value - 0.5) < 1e-6);
      assert.equal(side, 0);
      assert.ok(rounds <= 3);
    }
  });

  test("a load beyond the strength moves the joint by what is left over, on the side of that load alone", (): void => {
    const heavy = play({ raising: 20, lowering: 100, yields: null }, 30, 100);
    assert.equal(heavy.side, -1);
    // 10 newton metres are left over against an inertia of 0.4: the arm sinks by about half of 25 radians.
    assert.ok(Math.abs(heavy.value + 12.5) < 0.2);
    const lifted = play({ raising: 20, lowering: 100, yields: null }, -30, 100);
    assert.ok(Math.abs(lifted.value - 0.5) < 1e-6);
  });

  test("a stated stiffness yields by the load over it, for a long step as for a short one", (): void => {
    const yields: IJointDrive.IYield = { stiffness: 400, damping: 400 };
    for (const steps of [10, 1000]) {
      const drive: IJointDrive = { wanted: 1, rate: 0, raising: 1000, lowering: 1000, yields };
      // Where the pull carries a load of 40, the joint stands 0.1 below the motion.
      near(driveJoint(drive, 0.9, 0, steps, 1e-9, 0, true).pull, -40);
      near(driveJoint(drive, 0.9, 0, steps, 1e-9, 0, true).slope, 400 + 400 * steps);
    }
  });

  test("without any strength it does nothing, and with an infinite one it never gives up", (): void => {
    const drive: IJointDrive = { wanted: 1, rate: 0, raising: 0, lowering: 0, yields: null };
    assert.equal(Math.abs(driveJoint(drive, 0, 0, 100, 1e-6, 0, true).pull), 0);
    assert.equal(driveJoint({ ...drive, raising: Infinity }, 0, 0, 100, 1e-6, 0, true).side, 0);
  });
});
