import type { IAutoMovieMotionHumanFoot } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { HumanFootRotation } from "../foot-support/HumanFootRotation";
import { WALK_FOOT_STANCE_RISE } from "../walk-foot-contacts/WALK_FOOT_STANCE_RISE";
import type { IWalkStepFootStep } from "./IWalkStepFootStep";
import { walkStepFootRockers } from "./walkStepFootRockers";

const FLAT: IAutoMovieMotionHumanFoot.IPlacement = {
  ankle: { x: 0.1, y: 0.08, z: 0.3 },
  rotation: HumanFootRotation(0, 0),
};

function step(props: Partial<IWalkStepFootStep>): IWalkStepFootStep {
  return { side: "left", heelStrike: 1, toeOff: 0.7, flat: FLAT, heading: 0, push: -55, ...props };
}

function same(actual: readonly number[], expected: readonly number[]): void {
  assert.equal(actual.length, expected.length, `${actual} vs ${expected}`);
  actual.forEach((v: number, i: number): void =>
    assert.ok(Math.abs(v - expected[i]!) <= 1e-12, `${actual} vs ${expected}`),
  );
}

describe("walkStepFootRockers", () => {
  test("stands a step turn's landing flat and keeps the opening stance's hand-overs", () => {
    // A raised opening stance leaving at 0.7 s on a 0.2 s cruising stance
    // rises onto its ball at RISE and pushes from 0.6 s.
    same(walkStepFootRockers([step({ inPlace: true })], 0.2, 20, false, 0.36), [
      WALK_FOOT_STANCE_RISE,
      0.6,
    ]);
  });

  test("hands nothing over in a turn the whole gait steps in place", () => {
    same(walkStepFootRockers([step({})], 0.2, 20, true, 0.36), []);
  });

  test("adds the eased landing a third of a stance after an inherited strike", () => {
    // Flat walking stances on a 1 s cruising stance: the opening one pushes
    // from 0.5 s before its 0.7 s toe-off; the closing one is flat 0.12 s after
    // its strike at 1 s; the inherited landing eases in a third of 1 s later.
    const inherited: NonNullable<IWalkStepFootStep["inherited"]> = {
      placement: FLAT,
      toes: 0,
      anchor: FLAT.ankle,
      socket: "heel",
    };
    same(walkStepFootRockers([step({ inherited })], 1, 0, false, 1), [0.2, 1.12, 1 + 1 / 3]);
  });
});
