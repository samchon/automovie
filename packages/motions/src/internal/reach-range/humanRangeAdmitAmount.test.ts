import type { IAutoMovieMotionHumanRange } from "@automovie/interface";

import { assert, describe, test } from "../../../../../test/src/support/unit";

import { humanRangeAdmitAmount } from "./humanRangeAdmitAmount";

describe("humanRangeAdmitAmount", () => {
  test("reads a level name as the level form", () => {
    const level = "comfortable" as const;
    assert.deepEqual(humanRangeAdmitAmount(level), { type: "level", level });
  });

  test("keeps a tagged source as it is", () => {
    const source: IAutoMovieMotionHumanRange.Amount = {
      type: "explicit",
      degrees: 40,
      source: "Ryu 1992",
    };
    assert.equal(humanRangeAdmitAmount(source), source);
  });

  test("tells an untagged scaled amount from an explicit one by its level", () => {
    assert.deepEqual(
      humanRangeAdmitAmount({ level: "maximal", scale: 0.5 }),
      { type: "scaled", level: "maximal", scale: 0.5 },
    );
    assert.deepEqual(
      humanRangeAdmitAmount({ degrees: 25, source: "cited" }),
      { type: "explicit", degrees: 25, source: "cited" },
    );
  });
});
