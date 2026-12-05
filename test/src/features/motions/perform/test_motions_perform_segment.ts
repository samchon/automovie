import type { IAutoMovieMotionHumanSegment } from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";
import {
  humanMotionDrives,
} from "../../../../../packages/motions/src/internal/held-stroke/humanMotionDrives";
import { prepareHumanCarry } from "../../../../../packages/motions/src/internal/human-contact-windows/prepareHumanCarry";
import { prepareReadHumanTime } from "../../../../../packages/motions/src/internal/frame-composition/prepareReadHumanTime";
import { standingPerformanceState } from "../../internal/fixtures/standingPerformanceState";
import { preparedMotion } from "../../internal/prepared/preparedMotion";
import { throwsError } from "../../internal/throwsError";
import { FADE as HUMAN_SEGMENT_CLOCK_FADE } from "../../../../../packages/motions/src/internal/action-placement/human-segment-clock/FADE";

/**
 * Segment preparation identifies the hands a motion drives, resolves local
 * seconds and selects held props a later motion carries through handover.
 *
 * Scenarios:
 *
 * 1. A contact drives the left hand and a posture track drives the right.
 * 2. A quarter share of 2 s resolves to 0.5 s. The named impact stays at the
 *    authored 0.8 s, and an unknown event refuses.
 * 3. An action's own hold never rides it. A prior hold rides when retained,
 *    including the fade after a takeover by an overlay.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names contact and track ownership, local-time resolution and retained hold selection.
 * @evidence contracts/development/testing.md#behavioral-verification Binds the current prepared readers to typed contacts, tracks, local events and holds with placed source identities.
 * @evidence contracts/development/testing.md#independent-expectations A quarter of 2 s is 0.5 s. Only the declared impact resolves to 0.8 s. A hold ending half a fade before entry still rides, while one ending two fades before it has expired.
 */
export async function test_motions_perform_segment(): Promise<void> {
  const { state } = await standingPerformanceState();
  const person: IAutoMovieMotionHumanSegment.IPerson = state.people[0]!;
  const part = preparedMotion.part({
    contacts: [
      {
        part: "leftHand",
        kind: "grip",
        start: 0,
        end: 1,
        support: { kind: "ground" },
      },
    ],
    tracks: [
      {
        type: "posture",
        name: "hand",
        slot: 0,
        over: false,
        start: 0,
        end: 1,
        channels: ["rightHand"],
        driven: ["rightHand"],
        read: () => person.initial,
      },
    ],
  });
  const idle = preparedMotion.of([]);
  TestValidator.predicate(
    "a contact or a track can drive its hand",
    humanMotionDrives(part, "left") &&
      humanMotionDrives(part, "right") &&
      !humanMotionDrives({ ...part, tracks: [] }, "right") &&
      !humanMotionDrives({ ...part, contacts: [] }, "left") &&
      !humanMotionDrives(idle, "left") &&
      !humanMotionDrives(idle, "right"),
  );

  const time = prepareReadHumanTime({
    end: 2,
    events: [{ name: "impact", time: 0.8 }],
  });
  TestValidator.predicate(
    "a normalized share and an authored event resolve on the action clock",
    time(0.25) === 0.5 &&
      time("impact") === 0.8 &&
      throwsError(() => time("release")),
  );

  const before: IAutoMovieMotionHumanSegment = person.segments[0]!;
  const action: IAutoMovieMotionHumanSegment = {
    ...person.segments[1]!,
    entryTime: 2,
    offset: 2,
    end: 3,
    motion: idle,
  };
  const hold: IAutoMovieMotionHumanSegment.IHeld = {
    side: "left",
    prop: "parcel",
    fingers: {},
    source: before,
    start: 1,
    end: 2.5,
  };
  const fading: IAutoMovieMotionHumanSegment.IHeld = {
    ...hold,
    riding: true,
    end: 2 - HUMAN_SEGMENT_CLOCK_FADE / 2,
  };
  const expired: IAutoMovieMotionHumanSegment.IHeld = {
    ...fading,
    end: 2 - 2 * HUMAN_SEGMENT_CLOCK_FADE,
  };
  TestValidator.predicate(
    "only an earlier hold still alive on the hand is carried",
    prepareHumanCarry([], action)(2).length === 0 &&
      prepareHumanCarry([{ ...hold, source: action }], action)(2).length === 0 &&
      prepareHumanCarry([hold], action)(2)[0] === hold &&
      prepareHumanCarry([fading], action)(2)[0] === fading &&
      prepareHumanCarry([expired], action)(2).length === 0,
  );
}
