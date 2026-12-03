import type {
  AutoMovieMotionHumanChannel,
  IAutoMovieMotionHumanFollow,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanSegment,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { fitHumanSegment } from "../../../../../packages/motions/src/perform/internal/fitHumanSegment";
import { standingPerformanceState } from "../../internal/fixtures/standingPerformanceState";
import { preparedMotion } from "../../internal/prepared/preparedMotion";

/**
 * Limb preparation leaves a live follower's channels to the follower.
 *
 * Scenarios with the left arm following over [1, 2) s and head over [1.5, 3) s:
 *
 * 1. Before and after both windows, the whole posture is read.
 * 2. At 1 s only the left arm is excluded.
 * 3. At 1.5 s both the left arm and head are excluded.
 * 4. At 2 s the left arm returns, and at 3 s the whole posture is read.
 * 5. An action without follow windows reads only the whole posture.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names exclusive interior ends, overlapping windows and the no-follow control.
 * @evidence contracts/development/testing.md#behavioral-verification Prepares a placed action's limb fits with counted full and channel-specific posture readers. Named action events make each boundary observable during preparation.
 * @evidence contracts/development/testing.md#independent-expectations The given two follow intervals determine which of the ordered channels survive at 1, 1.5, 2 and 3 s.
 */
export async function test_motions_perform_unfollowed_channels(): Promise<void> {
  const { state } = await standingPerformanceState();
  const person: IAutoMovieMotionHumanSegment.IPerson = state.people[0]!;
  const segment: IAutoMovieMotionHumanSegment = person.segments[0]!;
  const posture: IAutoMovieMotionHumanPosture = { ...person.initial, limbs: {} };
  const reads: (readonly [number, readonly AutoMovieMotionHumanChannel[] | undefined])[] = [];
  const instants: readonly number[] = [0.5, 1, 1.5, 2, 3, 3.5];

  function fit(follows: readonly IAutoMovieMotionHumanFollow[]): void {
    fitHumanSegment(person, {
      ...segment,
      end: 4,
      motion: {
        ...preparedMotion.of([
          {
            type: "posture",
            name: "follow",
            slot: 0,
            over: false,
            start: 0,
            end: 4,
            channels: ["root", "head", "leftArm"],
            driven: ["root", "head", "leftArm"],
            follows,
            read: (t: number): IAutoMovieMotionHumanPosture => {
              reads.push([t, undefined]);
              return posture;
            },
            prepareRead: (channels) => (t: number): IAutoMovieMotionHumanPosture => {
              reads.push([t, channels]);
              return posture;
            },
          },
          { type: "goals", of: "follow", slot: 0, start: 0, end: 4 },
        ]),
        end: 4,
        events: instants.map((time, index) => ({ name: `read${index}`, time })),
      },
    });
  }

  const withoutBoth: readonly AutoMovieMotionHumanChannel[] = [
    "root", "trunk", "leftLeg", "rightLeg", "leftHand", "rightHand", "rightArm",
  ];
  const withoutArm: readonly AutoMovieMotionHumanChannel[] = [
    "root", "trunk", "head", "leftLeg", "rightLeg", "leftHand", "rightHand", "rightArm",
  ];
  const withoutHead: readonly AutoMovieMotionHumanChannel[] = [
    "root", "trunk", "leftLeg", "rightLeg", "leftHand", "rightHand", "leftArm", "rightArm",
  ];
  fit([
    { channel: "leftArm", start: 1, end: 2 },
    { channel: "head", start: 1.5, end: 3 },
  ]);
  for (const [time, expected] of [
    [0.5, undefined],
    [1, withoutArm],
    [1.5, withoutBoth],
    [2, withoutHead],
    [3, undefined],
    [3.5, undefined],
  ] as const) {
    const there = reads.filter(([t]) => t === time);
    TestValidator.predicate(
      `only unfollowed channels are read at ${time} s`,
      there.length !== 0 &&
        there.every(([, given]) => given?.join() === expected?.join()),
    );
  }

  reads.length = 0;
  fit([]);
  TestValidator.predicate(
    "an action without follows reads the whole posture",
    reads.length !== 0 && reads.every(([, channels]) => channels === undefined),
  );
}
