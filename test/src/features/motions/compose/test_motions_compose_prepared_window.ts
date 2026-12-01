import type {
  IAutoMovieMotionHumanPreparedJoint,
  IAutoMovieMotionHumanPreparedPart,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { prepareHumanJointTrack } from "../../../../../packages/motions/src/compose/prepared/prepareHumanJointTrack";
import { prepareHumanPart } from "../../../../../packages/motions/src/compose/prepared/prepareHumanPart";
import { windowHumanPart } from "../../../../../packages/motions/src/compose/prepared/windowHumanPart";

/**
 * `windowHumanPart` keeps a part to a window of action seconds.
 *
 * Scenarios, a 4-second motion windowed to seconds 1 to 2:
 *
 * 1. A track over 0 to 3 is clipped to 1 to 2; one over 3 to 4 is dropped.
 * 2. Events at seconds 1.6 and 3.2 keep the first; a cue at 0.5 is dropped.
 * 3. A hold from 0.5 is kept, one from 2.5 dropped.
 *
 * @evidence contracts/development/testing.md#behavioral-verification Windows a typed part and reads each kept list.
 * @evidence contracts/development/testing.md#independent-expectations Kept and clipped seconds are literal.
 */
export function test_motions_compose_prepared_window(): void {
  function track(from: number, to: number): IAutoMovieMotionHumanPreparedJoint {
    return prepareHumanJointTrack({
      from,
      to,
      bone: "head",
      blend: "add",
      angles: [{ type: "stop", time: from, value: { x: 10, y: 0, z: 0 } }],
    });
  }
  const part: IAutoMovieMotionHumanPreparedPart = windowHumanPart(
    prepareHumanPart({
      tracks: [track(0, 3), track(3, 4)],
      events: [
        { name: "a", share: 0.4 },
        { name: "b", share: 0.8 },
      ],
      cues: [{ entity: "bob", name: "flinch", seconds: 0.5 }],
      holds: [
        { side: "left", prop: "cup", from: 0.5 },
        { side: "right", prop: "pen", from: 2.5 },
      ],
    }),
    { from: 1, to: 2, duration: 4 },
  );

  // 1. Tracks.
  TestValidator.equals(
    "tracks",
    part.tracks.map((t: { from: number; to: number }): number[] => [t.from, t.to]),
    [[1, 2]],
  );

  // 2. Instants.
  TestValidator.equals(
    "instants",
    [part.events.map((e: { name: string }): string => e.name), part.cues.length],
    [["a"], 0],
  );

  // 3. Holds.
  TestValidator.equals(
    "holds",
    part.holds.map((h: { prop: string }): string => h.prop),
    ["cup"],
  );
}
