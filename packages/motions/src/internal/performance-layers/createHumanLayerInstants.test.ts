import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieIntentTiming,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieScheduleCue,
} from "@automovie/interface";
import {
  createHumanLayerInstants,
} from "./createHumanLayerInstants";
import {
  prepareHumanPlacedTiming,
} from "../performance-schedule/prepareHumanPlacedTiming";

/**
 * A 4 s plan with events at a quarter, half, three quarters and end, its
 * contact the `hit` at 3 s.
 */
const PLAN: Pick<
  IAutoMovieMotionHumanPrepared,
  "end" | "decisive" | "events"
> = {
  end: 4,
  decisive: "hit",
  events: [
    { name: "a", time: 1 },
    { name: "b", time: 2 },
    { name: "hit", time: 3 },
    { name: "c", time: 4 },
  ],
};

/** A cue track's names and seconds. */
function listed(cues: readonly IAutoMovieScheduleCue[]): string {
  return cues
    .map((cue: IAutoMovieScheduleCue): string => `${cue.name}@${cue.time}`)
    .join(" ");
}

/**
 * The schedule's readings of a placed action and a layer:
 * `prepareHumanPlacedTiming` gives the part of a plan left after the second it
 * enters at, with its contact and its later events measured from that entry;
 * `readHumanPerformanceInstants` names a layer window's onset, full, offset
 * and end, its fade no more than half the window.
 *
 * Scenarios:
 *
 * 1. Entered half way, the plan's 2 s left hold its contact, the `hit` event, at a
 *    half (1 s), its event at a half at the start and its end's at the end; the
 *    quarter's is gone.
 * 2. Entered past the contact's event, no contact is left; entered at the end, the
 *    end's event falls at the start of nothing.
 * 3. A window from 1 to 3 s fading 0.5 s is full at 1.5 s and leaves at 2.5 s; a 5
 *    s fade is held to half the window; with none asked the overlay's 0.2 s
 *    fade is used.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The placement cases cover partial entry, expired contact, the zero-length endpoint, and ordinary, capped and default layer fades.
 * @evidence contracts/development/testing.md#behavioral-verification Calls the timing owner with a typed resident plan and three entry shares, then calls layer instants for different fade inputs. It checks the returned duration, contact, retained events and exact named instants.
 * @evidence contracts/development/testing.md#independent-expectations Entering a four-second plan halfway leaves two seconds and moves its three-second contact to one second after entry. At full entry share the end event rebases to share zero. A half-second fade yields full at 1.5 s and offset at 2.5 s in a [1, 3] s window.
 */
describe("createHumanLayerInstants", () => {
  test("places a layer's instants by share, event and contact of a placed plan", () => {
    const timing = prepareHumanPlacedTiming(PLAN);
    assert.deepStrictEqual(timing(2), {
        duration: 2,
        contact: "hit",
        events: [
          { name: "b", time: 0 },
          { name: "hit", time: 1 },
          { name: "c", time: 2 },
        ],
      } satisfies IAutoMovieIntentTiming, "entered half way");
    const late: IAutoMovieIntentTiming = timing(3.2);
    const ended: IAutoMovieIntentTiming = timing(4);
    assert.ok(late.contact === undefined &&
        ended.duration === 0 &&
        ended.events!.length === 1 &&
        ended.events![0]!.time === 0, "entered late");
    assert.deepStrictEqual([
        listed(createHumanLayerInstants(1, 3, 0.5)),
        listed(createHumanLayerInstants(1, 3, 5)),
        listed(createHumanLayerInstants(1, 3, undefined)),
      ], [
        "onset@1 full@1.5 offset@2.5 end@3",
        "onset@1 full@2 offset@2 end@3",
        "onset@1 full@1.2 offset@2.8 end@3",
      ], "a layer's instants");
  });
});
