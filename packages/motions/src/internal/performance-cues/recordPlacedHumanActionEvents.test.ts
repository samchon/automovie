import type { IAutoMovieScheduleEntry } from "@automovie/interface";

import { standingPerformanceState } from "../../../../../tooling/test-runner/src/support/motions/standingPerformanceState";
import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import type { IHumanActionEventPlacement } from "./IHumanActionEventPlacement";
import { recordPlacedHumanActionEvents } from "./recordPlacedHumanActionEvents";

test("records the entry with the plan and clock of the segment it placed, by entry index", async () => {
  const { state } = await standingPerformanceState();
  const person = state.people[0]!;
  const segment = person.segments[1]!;
  const entry: IAutoMovieScheduleEntry = {
    index: segment.entry,
    subject: "actor",
    intent: { subject: "actor", capability: "stand" },
    start: segment.entryTime,
    end: segment.end,
  };
  const self: { placements: (IHumanActionEventPlacement | undefined)[] } = { placements: [] };
  recordPlacedHumanActionEvents(self, person, entry);
  assert.deepEqual(self.placements[segment.entry], { entry, motion: segment.motion, start: segment.offset });
  assert.equal(self.placements.filter((record) => record !== undefined).length, 1);
});

test("records nothing for an entry the person never placed", async () => {
  const { state } = await standingPerformanceState();
  const self: { placements: (IHumanActionEventPlacement | undefined)[] } = { placements: [] };
  recordPlacedHumanActionEvents(self, state.people[0]!, {
    index: 99,
    subject: "actor",
    intent: { subject: "actor", capability: "stand" },
    start: 0,
    end: 1,
  });
  assert.equal(self.placements.length, 0);
});
