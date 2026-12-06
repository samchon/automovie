import type { IAutoMovieMotionHumanPhases } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "node:test";

import type { IPhaseTimingAxis } from "./IPhaseTimingAxis";
import { fixedPhaseLengths } from "./fixedPhaseLengths";

/** A phase's length on the axis named after its opening. */
function axis(opening: string, length: object | number): IPhaseTimingAxis {
  return {
    opening,
    axis: `phases.${opening}`,
    length: length as IAutoMovieMotionHumanPhases.Length,
  };
}

test("lists the openings of cycle, pinned and action-tempo lengths in order", () => {
  assert.deepEqual(
    fixedPhaseLengths([
      axis("start", 0.4),
      axis("swing", { type: "cycle" }),
      axis("reach", { type: "ranged" }),
      axis("contact", { type: "at" }),
      axis("hold", { type: "action-tempo" }),
      axis("retract", { type: "scaled" }),
    ]),
    ["swing", "contact", "hold"],
  );
  assert.deepEqual(fixedPhaseLengths([]), []);
});
