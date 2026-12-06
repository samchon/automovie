import type { IAutoMovieMotionHumanPerformanceState } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";

import { beginHumanCustodySelection } from "./beginHumanCustodySelection";

const GRIPS: readonly IAutoMovieMotionHumanPerformanceState.IGrip[] = [
  { subject: "cup", side: "left", start: 0, end: 1 },
  { subject: "cup", side: "right", start: 1, end: 2 },
];

describe("beginHumanCustodySelection", () => {
  test("opens with no active or steady grip and the named release", () => {
    assert.deepEqual(beginHumanCustodySelection(GRIPS, 0.5, 1), {
      active: undefined,
      steady: undefined,
      released: GRIPS[1],
      since: 0.5,
      places: { active: -1, steady: -1, released: 1 },
    });
  });

  test("opens with no release before any grip", () => {
    const custody = beginHumanCustodySelection(GRIPS, 0, -1);
    assert.equal(custody.released, undefined);
    assert.equal(custody.places.released, -1);
  });
});
