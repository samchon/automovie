import type { IAutoMovieMotionHumanSegment } from "@automovie/interface";

import { standingPerformanceState } from "../../../../../../test/src/support/motions/standingPerformanceState";
import { assert, describe, test } from "../../../../../../test/src/support/unit";
import { falls } from "./falls";

describe("bake-human-simulation-window/falls", async () => {
  const { state } = await standingPerformanceState();
  const baseSegment: IAutoMovieMotionHumanSegment = state.people[0]!.segments[0]!;

  test("detects a lying contact opening inside the shown segment and [start, end) window", () => {
    // Segment spans offset=0, entryTime=0, end=1, motion.end=1.
    // Lying contact starts at share 0.5 => opens at 0.5 s.
    const lying: IAutoMovieMotionHumanSegment = {
      ...baseSegment,
      motion: {
        ...baseSegment.motion,
        contacts: [
          {
            part: "back",
            kind: "lie",
            start: 0.5,
            end: 1,
            support: { kind: "ground" },
          },
        ],
      },
    };
    assert.equal(falls([lying], 0, 1), true);
    assert.equal(falls([lying], 0.5, 1), true);
    // Half-open [start, end): opens == end is excluded.
    assert.equal(falls([lying], 0, 0.5), false);
    assert.equal(falls([lying], 0.6, 1), false);
    // Non-lying contacts do not count as a fall.
    assert.equal(falls([baseSegment], 0, 1), false);
  });
});
