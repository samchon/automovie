import type { IAutoMovieMotionHumanTether } from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";

import { prepareHumanTetherLength } from "./prepareHumanTetherLength";

const ENDS = { from: "reel", to: { prop: "lure", point: "eye" } };

describe("prepareHumanTetherLength", () => {
  test("keeps a free line at its length whatever the driver travels", () => {
    const length = prepareHumanTetherLength({ ...ENDS, id: "line", length: { kind: "free", metres: 2.5 } });
    for (const paid of [0, 1, 40]) assert.equal(length(paid), 2.5, `paid ${paid}`);
  });

  test("reels a driven line in by its rate per unit of travel, down to none", () => {
    const tether: IAutoMovieMotionHumanTether = {
      ...ENDS,
      id: "line",
      length: { kind: "driven", metres: 3, articulation: { prop: "reel", point: "crank" }, per: 0.5 },
    };
    const length = prepareHumanTetherLength(tether);
    for (const [paid, metres] of [[0, 3], [2, 2], [6, 0], [10, 0]] as const)
      assert.equal(length(paid), metres, `paid ${paid}`);
  });

  test("refuses a line with no line out in preparation, before any read", () => {
    for (const metres of [0, -1])
      assert.throws(
        () => prepareHumanTetherLength({ ...ENDS, id: "line", length: { kind: "free", metres } }),
        (error: unknown): boolean =>
          error instanceof AutoMovieMotionHumanRefusal && error.axis === "tether" && error.value === metres,
      );
  });
});
