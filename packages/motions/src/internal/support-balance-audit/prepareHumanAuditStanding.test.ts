import type {
  IAutoMovieMotionHumanAuditMotion,
  IAutoMovieMotionHumanContactWindow,
} from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareHumanAuditStanding } from "./prepareHumanAuditStanding";

describe("prepareHumanAuditStanding", () => {
  const motion: IAutoMovieMotionHumanAuditMotion = {
    end: 3,
    bones: () => () => [],
    segments: () => [],
  };
  const standing = (
    windows: IAutoMovieMotionHumanAuditMotion.IWindow[],
    time: number,
    until?: number,
  ): boolean => prepareHumanAuditStanding(motion, windows)(time, until);
  const feet: IAutoMovieMotionHumanAuditMotion.IWindow[] = [
    window("leftFoot", "plant", 0, 2),
    window("rightFoot", "plant", 0, 2),
  ];

  test("stands on both planted feet and holds only while both stay", () => {
    assert.deepEqual(
      [standing(feet, 1), standing(feet, 1, 2), standing(feet, 1, 2.5)],
      [true, true, false],
    );
  });

  test("holds through a plant handed on without a gap", () => {
    const handed = [
      window("leftFoot", "plant", 0, 1),
      window("leftFoot", "plant", 1, 3),
      window("rightFoot", "plant", 0, 3),
    ];
    assert.equal(standing(handed, 0.5, 2), true);
    // A gap between the handed plants breaks the hold.
    handed[1] = window("leftFoot", "plant", 1.2, 3);
    assert.equal(standing(handed, 0.5, 2), false);
  });

  test("does not stand on one foot or with another support open", () => {
    assert.deepEqual(
      [standing([feet[0]!], 1), standing([...feet, window("rightHand", "grip", 0, 2)], 1)],
      [false, false],
    );
  });

  test("stands until another support arrives within the hold", () => {
    const seated = [...feet, window("seat", "seat", 1.5, 2)];
    assert.deepEqual([standing(seated, 1), standing(seated, 1, 2)], [true, false]);
  });

  test("stands with a knee borne on the ground but not on a prop", () => {
    assert.deepEqual(
      [
        standing([...feet, window("leftLowerLeg", "bear", 0, 2)], 1),
        standing([...feet, window("leftLowerLeg", "bear", 0, 2, { kind: "prop", subject: "mat" })], 1),
      ],
      [true, false],
    );
  });
});

/** A window of the stand action over film seconds. */
function window(
  part: IAutoMovieMotionHumanContactWindow["part"],
  kind: IAutoMovieMotionHumanContactWindow["kind"],
  from: number,
  to: number,
  support: IAutoMovieMotionHumanContactWindow.ISupport = { kind: "ground" },
): IAutoMovieMotionHumanAuditMotion.IWindow {
  return {
    action: "stand",
    contact: { part, kind, start: 0, end: 1, support },
    start: from,
    end: to,
  };
}
