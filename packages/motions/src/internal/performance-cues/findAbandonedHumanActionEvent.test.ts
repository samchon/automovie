import type { IAutoMovieMotionHumanSegment } from "@automovie/interface";

import { standingPerformanceState } from "../../../../../tooling/test-runner/src/support/motions/standingPerformanceState";
import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { findAbandonedHumanActionEvent } from "./findAbandonedHumanActionEvent";

async function segment(): Promise<IAutoMovieMotionHumanSegment> {
  const { state } = await standingPerformanceState();
  const template: IAutoMovieMotionHumanSegment = state.people[0]!.segments[0]!;
  return {
    ...template,
    offset: 0,
    entryTime: 0,
    motion: {
      ...template.motion,
      events: [
        { name: "step", time: 0.5 },
        { name: "step", time: 1.5 },
        { name: "step", time: 2.5 },
        { name: "turn", time: 2 },
      ],
    },
  };
}

test("names nothing for an occurrence the cut interval still plays", async () => {
  assert.equal(findAbandonedHumanActionEvent(await segment(), 1.75, "step", 1), undefined);
});

test("names the planned occurrences the cut left out, counted past the played ones", async () => {
  const cut = await segment();
  assert.deepEqual(findAbandonedHumanActionEvent(cut, 1, "step", 1), { name: "step", time: 1.5 });
  assert.deepEqual(findAbandonedHumanActionEvent(cut, 1, "step", 2), { name: "step", time: 2.5 });
  assert.equal(findAbandonedHumanActionEvent(cut, 1, "step", 3), undefined);
  assert.equal(findAbandonedHumanActionEvent(cut, 1, "wave", 0), undefined);
});

test("reads recorded events in place of the plan", async () => {
  assert.deepEqual(
    findAbandonedHumanActionEvent(await segment(), 1, "turn", 0, [{ name: "turn", time: 1.25 }]),
    { name: "turn", time: 1.25 },
  );
});
