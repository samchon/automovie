import type { IAutoMovieMotionHumanSegment, IAutoMovieScheduleEntry } from "@automovie/interface";

import { standingPerformanceState } from "../../../../../tooling/test-runner/src/support/motions/standingPerformanceState";
import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import type { IHumanActionEventPlacement } from "./IHumanActionEventPlacement";
import { readHumanLayerAction } from "./readHumanLayerAction";

async function placed(): Promise<{
  segment: IAutoMovieMotionHumanSegment;
  placements: IHumanActionEventPlacement[];
}> {
  const { state } = await standingPerformanceState();
  const template: IAutoMovieMotionHumanSegment = state.people[0]!.segments[0]!;
  const segment: IAutoMovieMotionHumanSegment = {
    ...template,
    offset: 0,
    entryTime: 0,
    end: 2,
    motion: { ...template.motion, events: [{ name: "lift", time: 0.5 }, { name: "drop", time: 1.5 }] },
  };
  const entry: IAutoMovieScheduleEntry = {
    index: segment.entry,
    subject: segment.context.subject,
    intent: { subject: segment.context.subject, capability: "stand" },
    start: 0,
    end: 1,
    events: [{ name: "lift", time: 0.75 }],
  };
  const placements: IHumanActionEventPlacement[] = [];
  placements[segment.entry] = { entry, motion: segment.motion, start: segment.offset };
  return { segment, placements };
}

test("reads the recorded entry's cut and event seconds", async () => {
  const { segment, placements } = await placed();
  const action = readHumanLayerAction(segment, placements);
  assert.equal(action.start, 0);
  assert.equal(action.end, 1);
  assert.deepEqual(action.events, [{ name: "lift", time: 0.75 }]);
  assert.equal(action.contacts, segment.motion.contacts);
});

test("reads the plan over the segment's own interval without a record", async () => {
  const { segment } = await placed();
  const action = readHumanLayerAction(segment, []);
  assert.equal(action.end, 2);
  assert.deepEqual(action.events, [
    { name: "lift", time: 0.5 },
    { name: "drop", time: 1.5 },
  ]);
});

test("ignores a record whose plan or clock the segment no longer keeps", async () => {
  const { segment, placements } = await placed();
  const replanned = { ...segment, motion: { ...segment.motion } };
  assert.equal(readHumanLayerAction(replanned, placements).end, 2);
  const moved = { ...segment, offset: 0.25 };
  assert.equal(readHumanLayerAction(moved, placements).end, 2);
});

test("keeps a later cut of the live segment shorter than the recorded entry", async () => {
  const { segment, placements } = await placed();
  assert.equal(readHumanLayerAction({ ...segment, end: 0.6 }, placements).end, 0.6);
});
