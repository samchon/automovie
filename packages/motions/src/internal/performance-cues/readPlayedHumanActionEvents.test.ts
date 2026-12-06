import type { IAutoMovieMotionHumanSegment } from "@automovie/interface";

import { standingPerformanceState } from "../../../../../tooling/test-runner/src/support/motions/standingPerformanceState";
import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { readPlayedHumanActionEvents } from "./readPlayedHumanActionEvents";

async function segment(): Promise<IAutoMovieMotionHumanSegment> {
  const { state } = await standingPerformanceState();
  const template: IAutoMovieMotionHumanSegment = state.people[0]!.segments[0]!;
  return {
    ...template,
    offset: 0,
    entryTime: 1,
    motion: {
      ...template.motion,
      events: [
        { name: "early", time: 0.5 },
        { name: "entry", time: 1 },
        { name: "middle", time: 1.5 },
        { name: "cut", time: 2 },
        { name: "late", time: 2.5 },
      ],
    },
  };
}

test("plays the planned events from the entry through the end, both included", async () => {
  assert.deepEqual(readPlayedHumanActionEvents(await segment(), 2), [
    { name: "entry", time: 1 },
    { name: "middle", time: 1.5 },
    { name: "cut", time: 2 },
  ]);
});

test("reads recorded events in place of the plan", async () => {
  assert.deepEqual(
    readPlayedHumanActionEvents(await segment(), 3, [
      { name: "x", time: 0 },
      { name: "y", time: 2.75 },
    ]),
    [{ name: "y", time: 2.75 }],
  );
});
