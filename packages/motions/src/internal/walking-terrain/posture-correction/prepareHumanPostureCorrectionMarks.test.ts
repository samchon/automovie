import type { IAutoMovieMotionHumanBalanceWindow } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "node:test";

import { prepareHumanPostureCorrectionMarks } from "./prepareHumanPostureCorrectionMarks";

/** A window from 1 to 3 s with half-second ramps. */
const WINDOW: IAutoMovieMotionHumanBalanceWindow = {
  by: "hips",
  weight: 1,
  start: 1,
  end: 3,
  ramp: { in: 0.5, out: 0.5 },
};

describe("prepareHumanPostureCorrectionMarks", () => {
  test("forces the ramp ends, the support phase and inner events, ascending", () => {
    assert.deepEqual(
      prepareHumanPostureCorrectionMarks(
        { ...WINDOW, phase: { start: 1.75, end: 2.25 } },
        [2.125, 1.625],
      ),
      [1.5, 1.625, 1.75, 2.125, 2.25, 2.5],
    );
  });

  test("drops marks on or beyond the window's ends", () => {
    assert.deepEqual(prepareHumanPostureCorrectionMarks(WINDOW, [1, 3, 0.5, 3.25]), [1.5, 2.5]);
    // Ramps of no length end on the window's own ends.
    assert.deepEqual(
      prepareHumanPostureCorrectionMarks({ ...WINDOW, ramp: { in: 0, out: 0 } }, []),
      [],
    );
  });

  test("keeps one mark where several coincide", () => {
    assert.deepEqual(
      prepareHumanPostureCorrectionMarks(
        { ...WINDOW, ramp: { in: 1, out: 1 }, phase: { start: 2, end: 2.5 } },
        [2.5, 2],
      ),
      [2, 2.5],
    );
  });
});
