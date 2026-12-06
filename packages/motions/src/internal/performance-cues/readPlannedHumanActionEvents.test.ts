import type { IAutoMovieMotionHumanSegment } from "@automovie/interface";

import { standingPerformanceState } from "../../../../../tooling/test-runner/src/support/motions/standingPerformanceState";
import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { readPlannedHumanActionEvents } from "./readPlannedHumanActionEvents";

test("places each planned event on the film clock at the action's offset", async () => {
  const { state } = await standingPerformanceState();
  const template: IAutoMovieMotionHumanSegment = state.people[0]!.segments[0]!;
  const segment: IAutoMovieMotionHumanSegment = {
    ...template,
    offset: 3,
    motion: {
      ...template.motion,
      events: [
        { name: "lift", time: 0.25 },
        { name: "lift", time: 0.75 },
        { name: "drop", time: 0.5 },
      ],
    },
  };
  assert.deepEqual(readPlannedHumanActionEvents(segment), [
    { name: "lift", time: 3.25 },
    { name: "lift", time: 3.75 },
    { name: "drop", time: 3.5 },
  ]);
});
