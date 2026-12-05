import type { IAutoMovieMotionHumanSegment } from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { composeHumanSegment } from "../../../../../packages/motions/src/internal/part-composition/composeHumanSegment";
import {
  prepareReadHumanFrame,
} from "../../../../../packages/motions/src/internal/frame-composition/prepareReadHumanFrame";
import { standingPerformanceState } from "../../internal/fixtures/standingPerformanceState";
import { nclose } from "../../internal/nclose";
import { preparedCurve } from "../../internal/prepared/preparedCurve";
import { preparedMotion } from "../../internal/prepared/preparedMotion";
import type { ISegment as IComposeHumanSegmentSegment } from "../../../../../packages/motions/src/internal/part-composition/compose-human-segment/ISegment";
import type { IPerson as IComposeHumanSegmentPerson } from "../../../../../packages/motions/src/internal/part-composition/compose-human-segment/IPerson";

/**
 * A displayed frame reads the entered action on its local clock and holds
 * the action inside its authored endpoints.
 *
 * The first action enters at 1 s and rises one metre per second from height
 * 10 m. The second enters at 2 s before its local zero at 2.25 s. It starts
 * at height 20 m and rises at the same rate over 0.5 s. Its root track
 * covers the lead-in, and its curve holds the first key before local zero.
 *
 * Scenarios:
 *
 * 1. Before either action enters the reader returns the initial posture.
 * 2. At film second 1.5 the first action has risen by half a metre.
 * 3. At second 2.1 the second action reads its initial height.
 * 4. Past the final action's end it retains its height at action second 0.5.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the standing posture, entered action clock, delayed local zero and retained final pose.
 * @evidence contracts/development/testing.md#behavioral-verification Composes two typed prepared actions and reads their displayed postures at the staged film seconds.
 * @evidence contracts/development/testing.md#independent-expectations Root height is the authored base height plus local time clamped to the motion span: 10.5 at 1.5 s, 20 at 2.1 s and 20.5 after the last end.
 */
export async function test_motions_perform_placed_posture(): Promise<void> {
  const { state } = await standingPerformanceState();
  const person: IAutoMovieMotionHumanSegment.IPerson = state.people[0]!;
  const template: IAutoMovieMotionHumanSegment = person.segments[0]!;
  const segments: readonly IComposeHumanSegmentSegment[] = [
    { offset: 1, entryTime: 1, duration: 1, base: 10 },
    { offset: 2.25, entryTime: 2, duration: 0.5, base: 20 },
  ].map(({ offset, entryTime, duration, base }, index) => ({
    ...template,
    index,
    entry: index,
    offset,
    entryTime,
    end: offset + duration,
    motion: {
      ...preparedMotion.of([
        {
          type: "root",
          start: entryTime - offset,
          end: duration,
          position: preparedCurve.line(
            duration,
            [0, base, 0],
            [0, base + duration, 0],
          ),
          rotation: preparedCurve.yaw(duration, 0),
        },
      ]),
      end: duration,
    },
  }));
  const placed: IComposeHumanSegmentPerson = { ...person, segments };
  const read = prepareReadHumanFrame({
    ...person,
    entered: undefined,
    segments: segments.map((segment) => ({
      ...segment,
      composed: composeHumanSegment(placed, segment),
    })),
  });
  for (const [time, height] of [
    [0.5, person.initial.root.y],
    [1.5, 10.5],
    [2.1, 20],
    [4, 20.5],
  ] as const)
    TestValidator.predicate(
      `the expected root height at ${time} s`,
      nclose(read(time).posture.root.y, height, 1e-9),
    );
}
