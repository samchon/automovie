import type {
  IAutoMovieMotionHumanLayer,
  IAutoMovieMotionHumanSegment,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { composeHumanSegment } from "../../../../../packages/motions/src/internal/part-composition/composeHumanSegment";
import {
  prepareFindSettledHumanSegment,
} from "../../../../../packages/motions/src/internal/action-placement/prepareFindSettledHumanSegment";
import { standingPerformanceState } from "../../internal/fixtures/standingPerformanceState";
import { preparedMotion } from "../../internal/prepared/preparedMotion";
import type { ISegment as IComposeHumanSegmentSegment } from "../../../../../packages/motions/src/internal/part-composition/compose-human-segment/ISegment";
import type { IPerson as IComposeHumanSegmentPerson } from "../../../../../packages/motions/src/internal/part-composition/compose-human-segment/IPerson";

/**
 * A composed segment can reuse an earlier second while its pose holds still.
 *
 * The first action enters at 1 s, lasts 2 s and holds its posture from
 * 0.5 to 1.5 action seconds. The second enters at 4 s.
 *
 * Scenarios:
 *
 * 1. No action is active before 1 s. Each action becomes active at its entry.
 * 2. Inside the still window the reader uses film second 1.5. Before the window
 *    it uses the query second.
 * 3. The first action holds its end at film second 3 until the next entry.
 * 4. The possibility of an additive layer disables the stillness substitution.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the exact action entries, a declared still window, the held end and a layer that prevents substitution.
 * @evidence contracts/development/testing.md#behavioral-verification Binds the settled segment selector and reads the composed segments' representative film seconds with and without a layer.
 * @evidence contracts/development/testing.md#independent-expectations Adding the first action's offset of 1 s gives the opening of its still window at 1.5 s and its end at 3 s. The second action enters at 4 s, so no earlier representative can cross its entry.
 */
export async function test_motions_perform_segment_still(): Promise<void> {
  const { state } = await standingPerformanceState();
  const person: IAutoMovieMotionHumanSegment.IPerson = state.people[0]!;
  const template: IAutoMovieMotionHumanSegment = person.segments[0]!;
  const first: IComposeHumanSegmentSegment = {
    ...template,
    offset: 1,
    entryTime: 1,
    end: 3,
    motion: {
      ...preparedMotion.of([
        {
          type: "posture",
          name: "still",
          slot: 0,
          over: false,
          start: 0,
          end: 2,
          channels: ["root"],
          driven: ["root"],
          read: () => person.initial,
          still: { start: 0.5, end: 1.5 },
        },
      ]),
      end: 2,
    },
  };
  const second: IComposeHumanSegmentSegment = {
    ...template,
    index: 1,
    entry: 1,
    offset: 4,
    entryTime: 4,
    end: 6,
    motion: { ...template.motion, end: 2 },
  };
  const placed: IComposeHumanSegmentPerson = {
    ...person,
    segments: [first, second],
  };
  const entered = prepareFindSettledHumanSegment(placed.segments);
  TestValidator.predicate(
    "each action enters at its film second",
    entered(0.5) === undefined && entered(1) === first && entered(4) === second,
  );

  const read = composeHumanSegment(placed, first).representative;
  const next = composeHumanSegment(placed, second).representative;
  TestValidator.equals(
    "a still window and then a held endpoint",
    [1.2, 1.6, 2.2, 2.4, 3.1, 3.5, 3.9].map(read),
    [1.2, 1.5, 1.5, 1.5, 3, 3, 3],
  );
  TestValidator.equals("the next action uses its own clock", next(4.5), 4.5);

  const part = preparedMotion.part();
  const layer: IAutoMovieMotionHumanLayer = {
    name: "sway",
    prepare: () => part,
  };
  const layered = composeHumanSegment(
    {
      ...placed,
      layers: [{ layer, start: -Infinity, end: Infinity, fade: 0, part }],
    },
    first,
  ).representative;
  TestValidator.equals(
    "the layer keeps each requested second",
    [1.6, 2.4].map(layered),
    [1.6, 2.4],
  );
}
